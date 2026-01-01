import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { env } from "@/env";

// Using API version that supports Customer Sessions
const stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
	apiVersion: "2025-12-15.clover",
});

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
	let event: Stripe.Event;

	try {
		const stripeSignature = (await headers()).get("stripe-signature");

		if (!stripeSignature) {
			console.error("[WEBHOOK] Missing stripe-signature header");
			return NextResponse.json(
				{ error: "Missing stripe-signature header" },
				{ status: 400 },
			);
		}

		// Get the raw body as text - this is what Stripe's working example uses
		// req.text() returns the raw body string in UTF-8 encoding
		const body = await req.text();
		
		// Debug: log body length and first 200 chars to verify we're getting the raw body
		console.log("[WEBHOOK] Body length:", body.length);
		console.log("[WEBHOOK] Body preview:", body.substring(0, 200));
		console.log("[WEBHOOK] Signature:", stripeSignature.substring(0, 50) + "...");
		console.log("[WEBHOOK] Webhook secret present:", !!env.STRIPE_WEBHOOK_PAYMENT_SECRET);
		console.log("[WEBHOOK] Webhook secret prefix:", env.STRIPE_WEBHOOK_PAYMENT_SECRET?.substring(0, 5));

		event = stripeClient.webhooks.constructEvent(
			body,
			stripeSignature,
			env.STRIPE_WEBHOOK_PAYMENT_SECRET,
		);
		
		console.log("[WEBHOOK] ✅ Signature verification successful, event ID:", event.id);
	} catch (err) {
		const error = err as Error;
		console.error("[WEBHOOK] Signature verification failed:", error.message);
		console.error("[WEBHOOK] Error details:", {
			message: error.message,
			stack: error.stack,
		});
		return NextResponse.json(
			{ error: `Webhook signature verification failed: ${error.message}` },
			{ status: 400 },
		);
	}

	// Handle the event
	switch (event.type) {
		case "payment_intent.succeeded": {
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

