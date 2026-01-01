import { type NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { env } from "@/env";
import { db } from "@/server/db";
import { subscription as subscriptionTable } from "@/server/db/auth-schema";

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

// Disable body parsing for this route - we need the raw body for signature verification
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
	// Get the raw body as text - this is critical for webhook signature verification
	const body = await req.text();
	const signature = req.headers.get("stripe-signature");

	if (!signature) {
		return NextResponse.json(
			{ error: "Missing stripe-signature header" },
			{ status: 400 },
		);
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
		return NextResponse.json(
			{ error: `Webhook signature verification failed: ${error.message}` },
			{ status: 400 },
		);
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

	return NextResponse.json({ received: true });
}

