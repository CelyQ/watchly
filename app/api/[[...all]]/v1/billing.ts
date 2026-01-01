import { Elysia, t } from "elysia";
import Stripe from "stripe";
import { env } from "@/env";
import { auth } from "@/lib/auth";
import { getStripeCustomer } from "@/lib/billing";

// Map Better Auth plan names to Stripe price IDs
const PLAN_PRICE_MAP: Record<string, { monthly: string; annual?: string }> = {
	Base: {
		monthly: "price_1Sk2gRDZjW7EHF5cgnpeJtQf",
		annual: "price_1Sk2gRDZjW7EHF5cPmFcY0Se",
	},
};

// Initialize Stripe client with the API version that supports Customer Sessions
const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
	apiVersion: "2025-12-15.clover",
});

export const billingEndpoints = new Elysia({ prefix: "/billing" })
	.derive(async ({ request }) => {
		// Get user session for authentication
		const headers = new Headers();
		request.headers.forEach((value, key) => {
			headers.set(key, value);
		});

		const session = await auth.api.getSession({ headers });
		if (!session?.user?.id) {
			throw new Error("Unauthorized");
		}

		return {
			userId: session.user.id,
		};
	})
	.post(
		"/payment-sheet",
		async (context) => {
			const { body, userId } = context;

			if (!userId) {
				throw new Error("Unauthorized");
			}

			// Extract parameters from request body
			const {
				amount,
				currency = "eur",
				connectedAccountId,
				priceId,
				plan,
				annual: annualParam = false,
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

			// Determine price ID and plan name for subscription creation (optional metadata)
			let finalPriceId: string | undefined;
			let planName: string | undefined;
			let annual = annualParam;

			if (priceId) {
				finalPriceId = priceId;
				planName =
					Object.entries(PLAN_PRICE_MAP).find(
						([, prices]) =>
							prices.monthly === priceId || prices.annual === priceId,
					)?.[0] || "Base";
			} else if (plan) {
				// Check if plan is a billing period (monthly/annual) or a plan name (Base)
				if (plan === "monthly" || plan === "annual") {
					// Treat as billing period, default to Base plan
					planName = "Base";
					annual = plan === "annual";
					const planPrices = PLAN_PRICE_MAP[planName];
					if (planPrices) {
						finalPriceId = annual && planPrices.annual
							? planPrices.annual
							: planPrices.monthly;
					}
				} else {
					// Treat as plan name
					planName = plan;
					const planPrices = PLAN_PRICE_MAP[plan];
					if (!planPrices) {
						throw new Error(`Unknown plan: ${plan}`);
					}
					finalPriceId = annual && planPrices.annual
						? planPrices.annual
						: planPrices.monthly;
				}
			}

			// Create customer session for mobile payment element
			const customerSession = await stripe.customerSessions.create(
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
			const paymentIntent = await stripe.paymentIntents.create(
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

			const response = {
				paymentIntent: paymentIntent.client_secret,
				customerSessionClientSecret: customerSession.client_secret,
				customer: customerId,
				publishableKey,
			};

			// Log response for debugging (remove sensitive data in production)
			console.log("[PAYMENT_SHEET] Response fields:", {
				hasPaymentIntent: !!response.paymentIntent,
				hasCustomerSessionClientSecret: !!response.customerSessionClientSecret,
				hasCustomer: !!response.customer,
				hasPublishableKey: !!response.publishableKey,
			});

			return response;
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
	