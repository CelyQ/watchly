import { openapi } from "@elysiajs/openapi";
import { Elysia, t } from "elysia";
import Stripe from "stripe";
import { toJSONSchema } from "zod";
import { env } from "@/env";
import { auth } from "@/lib/auth";
import { checkSubscription, getStripeCustomer } from "@/lib/billing";
import { db } from "@/server/db";
import { subscription as subscriptionTable } from "@/server/db/auth-schema";
import {
	likesApiEndpoints,
	mediaApiEndpoints,
	progressApiEndpoints,
} from "./v1";

// Using API version that supports Customer Sessions
const stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
	apiVersion: "2025-12-15.clover",
});

// Map Better Auth plan names to Stripe price IDs
const PLAN_PRICE_MAP: Record<string, { monthly: string; annual?: string }> = {
	Base: {
		monthly: "price_1Sk2gRDZjW7EHF5cgnpeJtQf",
		annual: "price_1Sk2gRDZjW7EHF5cPmFcY0Se",
	},
};

// Type helper for Stripe Subscription with period properties
type SubscriptionWithPeriods = Stripe.Subscription & {
	current_period_start: number | null;
	current_period_end: number | null;
	trial_start: number | null;
	trial_end: number | null;
	cancel_at_period_end: boolean;
};

// Billing routes - require auth but NOT subscription (users need to upgrade)
// Use derive to add userId to context, then guard to check it
const billingV1 = new Elysia({ prefix: "/v1" })
	.derive(async ({ request }) => {
		const headers = new Headers();
		request.headers.forEach((value, key) => {
			headers.set(key, value);
		});

		const session = await auth.api.getSession({ headers });
		if (!session?.user?.id) throw new Error("Unauthorized");

		return {
			userId: session.user.id,
		};
	})
	.guard(
		{
			beforeHandle: (context) => {
				const userId = (context as { userId?: string }).userId;
				if (!userId) {
					context.set.status = 401;
					return {
						error: "Unauthorized",
						message: "Authentication required",
					};
				}
			},
		},
		(app) =>
			app.group("/billing", (app) =>
				app
					// Payment Sheet endpoint for Stripe React Native
					// Documentation: https://docs.stripe.com/payments/accept-a-payment?platform=react-native&ui=payment-sheet
					.post(
						"/payment-sheet",
						async (context) => {
							const { body, userId } = context;

							if (!userId) {
								throw new Error("Unauthorized");
							}

							const {
								amount,
								currency = "eur",
								connectedAccountId,
								priceId,
								plan,
								annual = false,
							} = body as {
								amount: number;
								currency?: string;
								connectedAccountId?: string;
								priceId?: string;
								plan?: string;
								annual?: boolean;
							};

							if (!amount || amount <= 0) {
								throw new Error("Invalid amount");
							}

							// Use an existing Customer ID if this is a returning customer.
							// Otherwise create a new customer
							const customerId = await getStripeCustomer(userId);

							// Determine price ID and plan name for subscription creation
							let finalPriceId: string | undefined;
							let planName: string | undefined;

							if (priceId) {
								finalPriceId = priceId;
								planName =
									Object.entries(PLAN_PRICE_MAP).find(
										([, prices]) =>
											prices.monthly === priceId || prices.annual === priceId,
									)?.[0] || "Base";
							} else if (plan) {
								planName = plan;
								const planPrices = PLAN_PRICE_MAP[plan];
								if (!planPrices) {
									throw new Error(`Unknown plan: ${plan}`);
								}
								finalPriceId = annual && planPrices.annual
									? planPrices.annual
									: planPrices.monthly;
							}

							// Create customer session for mobile payment element
							const customerSession = await stripeClient.customerSessions.create(
								{
									customer: customerId,
									components: {
										mobile_payment_element: {
											enabled: true,
											features: {
												payment_method_save: "enabled",
												payment_method_redisplay: "enabled",
												payment_method_remove: "enabled",
											},
										},
									},
								},
								connectedAccountId
									? {
											stripeAccount: connectedAccountId,
										}
									: undefined,
							);

							// Create PaymentIntent with metadata for subscription creation
							const paymentIntent = await stripeClient.paymentIntents.create(
								{
									amount: Math.round(amount),
									currency: currency.toLowerCase(),
									customer: customerId,
									// In the latest version of the API, specifying the `automatic_payment_methods` parameter
									// is optional because Stripe enables its functionality by default.
									automatic_payment_methods: {
										enabled: true,
									},
									metadata: {
										userId,
										...(finalPriceId && { priceId: finalPriceId }),
										...(planName && { plan: planName }),
										...(planName && { annual: annual.toString() }),
									},
								},
								connectedAccountId
									? {
											stripeAccount: connectedAccountId,
										}
									: undefined,
							);

							// Get publishable key
							const publishableKey =
								process.env.STRIPE_PUBLISHABLE_KEY ||
								env.STRIPE_SECRET_KEY.replace(/^sk_(test_|live_)?/, "pk_$1");

							return {
								paymentIntent: paymentIntent.client_secret,
								customerSessionClientSecret: customerSession.client_secret,
								customer: customerId,
								publishableKey,
							};
						},
						{
							body: t.Object({
								amount: t.Number(),
								currency: t.Optional(t.String()),
								connectedAccountId: t.Optional(t.String()),
								priceId: t.Optional(t.String()),
								plan: t.Optional(t.String()),
								annual: t.Optional(t.Boolean()),
							}),
						},
					)
					// Get customer information
					.get("/customer", async (context) => {
						const userId = (context as unknown as { userId: string }).userId;
						const customerId = await getStripeCustomer(userId);

						const customer = await stripeClient.customers.retrieve(customerId);

						if (customer.deleted) {
							throw new Error("Customer not found");
						}

						return {
							id: customer.id,
							email: customer.email,
							name: customer.name,
						};
					}),
			),
	);

// Webhook endpoint for Stripe payment intent events (no auth required, uses signature verification)
// Documentation: https://docs.stripe.com/payments/accept-a-payment?platform=react-native&ui=payment-sheet#handle-post-payment-events
const webhookEndpoint = new Elysia({ prefix: "/webhook" })
	.post("/stripe", async ({ request }) => {
		const body = await request.text();
		const signature = request.headers.get("stripe-signature");

		if (!signature) {
			throw new Error("Missing stripe-signature header");
		}

		let event: Stripe.Event;

		try {
			event = stripeClient.webhooks.constructEvent(
				body,
				signature,
				env.STRIPE_WEBHOOK_SECRET,
			);
		} catch (err) {
			const error = err as Error;
			console.error("[WEBHOOK] Signature verification failed:", error.message);
			throw new Error(`Webhook signature verification failed: ${error.message}`);
		}

		// Handle the event
		switch (event.type) {
			case "payment_intent.succeeded": {
				const paymentIntent = event.data.object as Stripe.PaymentIntent;
				console.log(
					"[WEBHOOK] Payment succeeded:",
					paymentIntent.id,
					"Amount:",
					paymentIntent.amount,
					paymentIntent.currency,
				);

				// Get customer ID
				if (!paymentIntent.customer) {
					console.error("[WEBHOOK] Payment intent has no customer");
					break;
				}

				const customerId =
					typeof paymentIntent.customer === "string"
						? paymentIntent.customer
						: paymentIntent.customer.id;

				// Get user ID from metadata or customer metadata
				let userId: string | undefined = paymentIntent.metadata?.userId;

				if (!userId) {
					// Try to get from customer metadata
					const customer = await stripeClient.customers.retrieve(customerId);
					if (!customer.deleted && customer.metadata?.userId) {
						userId = customer.metadata.userId;
					}
				}

				if (!userId) {
					console.error("[WEBHOOK] Could not determine user ID from payment intent");
					break;
				}

				// Check if subscription should be created (requires priceId or plan in metadata)
				const priceId = paymentIntent.metadata?.priceId;
				const planName = paymentIntent.metadata?.plan || "Base";
				const annual = paymentIntent.metadata?.annual === "true";

				if (priceId || planName) {
					// Determine final price ID
					let finalPriceId: string;
					if (priceId) {
						finalPriceId = priceId;
					} else {
						const planPrices = PLAN_PRICE_MAP[planName];
						if (!planPrices) {
							console.error(`[WEBHOOK] Unknown plan: ${planName}`);
							break;
						}
						finalPriceId = annual && planPrices.annual
							? planPrices.annual
							: planPrices.monthly;
					}

					try {
						// Create subscription
						const subscription = (await stripeClient.subscriptions.create({
							customer: customerId,
							items: [
								{
									price: finalPriceId,
								},
							],
							payment_behavior: "default_incomplete",
							payment_settings: {
								save_default_payment_method: "on_subscription",
							},
							metadata: {
								plan: planName,
								referenceId: userId,
								annual: annual.toString(),
								paymentIntentId: paymentIntent.id,
							},
							expand: ["latest_invoice.payment_intent"],
						})) as unknown as SubscriptionWithPeriods;

						// Save subscription to database
						await db
							.insert(subscriptionTable)
							.values({
								id: subscription.id,
								plan: planName,
								referenceId: userId,
								stripeCustomerId: customerId,
								stripeSubscriptionId: subscription.id,
								status: subscription.status,
								periodStart: subscription.current_period_start
									? new Date(subscription.current_period_start * 1000)
									: null,
								periodEnd: subscription.current_period_end
									? new Date(subscription.current_period_end * 1000)
									: null,
								trialStart: subscription.trial_start
									? new Date(subscription.trial_start * 1000)
									: null,
								trialEnd: subscription.trial_end
									? new Date(subscription.trial_end * 1000)
									: null,
								cancelAtPeriodEnd: subscription.cancel_at_period_end ?? false,
							})
							.onConflictDoUpdate({
								target: subscriptionTable.id,
								set: {
									status: subscription.status,
									periodStart: subscription.current_period_start
										? new Date(subscription.current_period_start * 1000)
										: null,
									periodEnd: subscription.current_period_end
										? new Date(subscription.current_period_end * 1000)
										: null,
									trialStart: subscription.trial_start
										? new Date(subscription.trial_start * 1000)
										: null,
									trialEnd: subscription.trial_end
										? new Date(subscription.trial_end * 1000)
										: null,
									cancelAtPeriodEnd: subscription.cancel_at_period_end ?? false,
								},
							});

						console.log(
							"[WEBHOOK] Subscription created:",
							subscription.id,
							"for user:",
							userId,
						);
					} catch (subscriptionError) {
						console.error(
							"[WEBHOOK] Failed to create subscription:",
							subscriptionError instanceof Error
								? subscriptionError.message
								: String(subscriptionError),
						);
					}
				}

				// TODO: Send the customer an order confirmation email
				// TODO: Fulfill their order (e.g., grant access, ship product, etc.)
				// TODO: Log the sale in your database

				break;
			}

			case "payment_intent.processing": {
				const paymentIntent = event.data.object as Stripe.PaymentIntent;
				console.log(
					"[WEBHOOK] Payment processing:",
					paymentIntent.id,
					"Amount:",
					paymentIntent.amount,
					paymentIntent.currency,
				);

				// TODO: Send the customer an order confirmation that indicates their payment is pending
				// For digital goods, you might want to fulfill the order before waiting for payment to complete

				if (paymentIntent.customer) {
					const customerId =
						typeof paymentIntent.customer === "string"
							? paymentIntent.customer
							: paymentIntent.customer.id;

					console.log("[WEBHOOK] Customer ID (processing):", customerId);
					// TODO: Send pending confirmation email
				}

				break;
			}

			case "payment_intent.payment_failed": {
				const paymentIntent = event.data.object as Stripe.PaymentIntent;
				console.log(
					"[WEBHOOK] Payment failed:",
					paymentIntent.id,
					"Amount:",
					paymentIntent.amount,
					paymentIntent.currency,
				);

				// TODO: If a payment transitions from processing to payment_failed, offer the customer another attempt to pay
				// TODO: Log the failure for analytics
				// TODO: Notify the customer about the failure

				if (paymentIntent.last_payment_error) {
					console.error(
						"[WEBHOOK] Payment error:",
						paymentIntent.last_payment_error.message,
					);
				}

				if (paymentIntent.customer) {
					const customerId =
						typeof paymentIntent.customer === "string"
							? paymentIntent.customer
							: paymentIntent.customer.id;

					console.log("[WEBHOOK] Customer ID (failed):", customerId);
					// TODO: Send failure notification and offer retry
				}

				break;
			}

			default:
				console.log(`[WEBHOOK] Unhandled event type: ${event.type}`);
		}

		return { received: true };
	});

// Protected routes - require active subscription plan
const protectedV1 = new Elysia({ prefix: "/v1" }).guard(
	{
		beforeHandle: async ({ request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});

			const session = await auth.api.getSession({ headers });
			if (!session?.user?.id) {
				throw new Error("Unauthorized");
			}

			return checkSubscription({
				userId: session.user.id,
				headers,
			});
		},
	},
	(app) =>
		app.use(likesApiEndpoints).use(progressApiEndpoints).use(mediaApiEndpoints),
);

const app = new Elysia({ prefix: "/api" })
	.use(
		openapi({
			documentation: {
				info: {
					title: "Watchly API",
					version: "1.0.0",
					description: "API documentation for Watchly mobile app",
				},
			},
			mapJsonSchema: {
				zod: toJSONSchema,
			},
		}),
	)
	.use(webhookEndpoint) // Webhook endpoints (no auth, signature verification)
	.use(billingV1) // Billing endpoints (auth required, subscription not required)
	.use(protectedV1); // Protected endpoints (subscription required)

export const GET = app.fetch;
export const POST = app.fetch;
export const PUT = app.fetch;
export const PATCH = app.fetch;
export const DELETE = app.fetch;

export type app = typeof app;
