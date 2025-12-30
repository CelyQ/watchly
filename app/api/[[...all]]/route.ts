import { openapi } from "@elysiajs/openapi";
import { Elysia, t } from "elysia";
import Stripe from "stripe";
import { toJSONSchema } from "zod";
import { env } from "@/env";
import { auth } from "@/lib/auth";
import { checkSubscription, getStripeCustomer } from "@/lib/billing";
import {
	likesApiEndpoints,
	mediaApiEndpoints,
	progressApiEndpoints,
} from "./v1";

// Using API version that supports Customer Sessions
const stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
	apiVersion: "2025-12-15.clover",
});

// Billing routes - require auth but NOT subscription (users need to upgrade)
// Use derive to add userId to context, then guard to check it
const billingV1 = new Elysia({ prefix: "/v1" })
	.derive(async ({ request }) => {
		console.log("[BILLING] Derive called");
		const headers = new Headers();
		request.headers.forEach((value, key) => {
			headers.set(key, value);
		});

		console.log("[BILLING] Derive - checking authentication...");
		const session = await auth.api.getSession({ headers });
		console.log("[BILLING] Derive - session result:", {
			hasSession: !!session,
			hasUser: !!session?.user,
			userId: session?.user?.id,
		});

		if (!session?.user?.id) {
			console.error("[BILLING] Derive - No session/userId");
			throw new Error("Unauthorized");
		}

		console.log(
			"[BILLING] Derive - Authentication successful, userId:",
			session.user.id,
		);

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

							const { amount, currency = "usd" } = body as {
								amount: number;
								currency?: string;
							};

							if (!amount || amount <= 0) {
								throw new Error("Invalid amount");
							}

							// Get or create Stripe customer
							const customerId = await getStripeCustomer(userId);

							// Create PaymentIntent
							const paymentIntent = await stripeClient.paymentIntents.create({
								amount: Math.round(amount),
								currency: currency.toLowerCase(),
								customer: customerId,
								automatic_payment_methods: {
									enabled: true,
								},
							});

							// Create Ephemeral Key
							const ephemeralKey = await stripeClient.ephemeralKeys.create(
								{ customer: customerId },
								{ apiVersion: "2025-12-15.clover" },
							);

							// Get publishable key
							const publishableKey =
								process.env.STRIPE_PUBLISHABLE_KEY ||
								env.STRIPE_SECRET_KEY.replace(/^sk_(test_|live_)?/, "pk_$1");

							// Return Payment Sheet parameters
							return {
								paymentIntent: paymentIntent.client_secret,
								customerSessionClientSecret: ephemeralKey.secret,
								customer: customerId,
								publishableKey,
							};
						},
						{
							body: t.Object({
								planId: t.Optional(t.String()),
								amount: t.Number(),
								currency: t.Optional(t.String()),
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
	.use(billingV1) // Billing endpoints (auth required, subscription not required)
	.use(protectedV1); // Protected endpoints (subscription required)

export const GET = app.fetch;
export const POST = app.fetch;
export const PUT = app.fetch;
export const PATCH = app.fetch;
export const DELETE = app.fetch;

export type app = typeof app;
