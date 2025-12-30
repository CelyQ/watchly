import { eq } from "drizzle-orm";
import { Elysia, t } from "elysia";
import Stripe from "stripe";
import { env } from "@/env";
import { auth } from "@/lib/auth";
import { db } from "@/server/db";
import { subscription, user } from "@/server/db/auth-schema";

// Export Stripe client for use in endpoints
const stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
	apiVersion: "2025-12-15.clover",
});

/**
 * Helper function to get user ID from request headers
 */
async function getUserId(headers: Headers): Promise<string | null> {
	try {
		console.log("[BILLING] getUserId called, checking session...");
		const session = await auth.api.getSession({
			headers,
		});
		console.log("[BILLING] Session result:", {
			hasSession: !!session,
			hasUser: !!session?.user,
			userId: session?.user?.id,
		});
		return session?.user?.id || null;
	} catch (error) {
		console.error("[BILLING] Error getting user ID:", error);
		return null;
	}
}

/**
 * Elysia plugin to require authentication
 * Returns 401 if user is not authenticated
 * Adds userId to the context
 */
export const requireAuth = new Elysia()
	.onError(({ error, code, set }) => {
		const errorMessage = error instanceof Error ? error.message : String(error);
		console.error("[BILLING] requireAuth error:", {
			message: errorMessage,
			code,
			error: error instanceof Error ? error.stack : String(error),
		});

		if (code === "VALIDATION" || errorMessage === "Unauthorized") {
			set.status = 401;
			return {
				error: "Unauthorized",
				message: "Authentication required",
			};
		}

		set.status = 500;
		return {
			error: "Internal Server Error",
			message: errorMessage,
		};
	})
	.derive(async ({ request }) => {
		console.log("[BILLING] requireAuth derive called");
		const headers = new Headers();
		request.headers.forEach((value, key) => {
			headers.set(key, value);
		});

		console.log("[BILLING] requireAuth - checking authentication...");
		const userId = await getUserId(headers);
		console.log("[BILLING] requireAuth - getUserId result:", userId);

		if (!userId) {
			console.error(
				"[BILLING] requireAuth - No userId found, throwing Unauthorized",
			);
			throw new Error("Unauthorized");
		}

		console.log(
			"[BILLING] requireAuth - Authentication successful, userId:",
			userId,
		);
		return {
			userId,
			headers,
		};
	});

/**
 * Check if user has an active subscription
 * Used as a guard for protected routes
 */
export async function checkSubscription({
	userId,
	headers,
}: {
	userId: string;
	headers: Headers;
}) {
	// Get user's subscription from database
	const userSubscriptions = await db
		.select()
		.from(subscription)
		.where(eq(subscription.referenceId, userId))
		.limit(1);

	if (userSubscriptions.length === 0) {
		throw new Error("No active subscription");
	}

	const userSubscription = userSubscriptions[0];

	// Check if subscription is active
	const now = new Date();
	const isActive =
		userSubscription.status === "active" ||
		userSubscription.status === "trialing";

	if (!isActive) {
		throw new Error("Subscription not active");
	}

	// Check if subscription period is valid
	if (
		userSubscription.periodEnd &&
		new Date(userSubscription.periodEnd) < now
	) {
		throw new Error("Subscription expired");
	}

	return { userId, headers, subscription: userSubscription };
}

/**
 * Get or create Stripe customer for user
 */
export async function getStripeCustomer(userId: string): Promise<string> {
	// Get user from database
	const users = await db
		.select()
		.from(user)
		.where(eq(user.id, userId))
		.limit(1);

	if (users.length === 0) {
		throw new Error("User not found");
	}

	const userRecord = users[0];

	// If user already has a Stripe customer ID, return it
	if (userRecord.stripeCustomerId) {
		return userRecord.stripeCustomerId;
	}

	// Create new Stripe customer
	const customer = await stripeClient.customers.create({
		email: userRecord.email,
		name: userRecord.name,
		metadata: {
			userId: userRecord.id,
		},
	});

	// Update user with Stripe customer ID
	await db
		.update(user)
		.set({ stripeCustomerId: customer.id })
		.where(eq(user.id, userId));

	return customer.id;
}

/**
 * Billing API endpoints
 * Note: These endpoints should be used with requireAuth plugin
 */
export const billingEndpoints = new Elysia({ prefix: "/billing" })
	// Get payment sheet parameters for Stripe Payment Sheet
	.post(
		"/payment-sheet",
		async (context) => {
			const { body } = context;
			const userId = (context as { userId?: string }).userId;
			if (!userId) throw new Error("Unauthorized");
			const { amount, currency = "usd" } = body as {
				amount: number;
				currency?: string;
			};

			if (!amount || amount <= 0) {
				throw new Error("Invalid amount");
			}

			// Get or create Stripe customer
			const customerId = await getStripeCustomer(userId);

			// Create payment intent
			const paymentIntent = await stripeClient.paymentIntents.create({
				amount: Math.round(amount * 100), // Convert to cents
				currency: currency.toLowerCase(),
				customer: customerId,
				automatic_payment_methods: {
					enabled: true,
				},
			});

			// Get ephemeral key for the customer
			const ephemeralKey = await stripeClient.ephemeralKeys.create(
				{ customer: customerId },
				{ apiVersion: "2025-12-15.clover" },
			);

			// Get publishable key from environment or derive from secret key
			// Stripe publishable keys start with pk_ and can be derived from secret key
			const publishableKey =
				process.env.STRIPE_PUBLISHABLE_KEY ||
				env.STRIPE_SECRET_KEY.replace(/^sk_(test_|live_)?/, "pk_$1");

			return {
				paymentIntent: paymentIntent.client_secret,
				ephemeralKey: ephemeralKey.secret,
				customer: customerId,
				publishableKey,
			};
		},
		{
			body: t.Object({
				amount: t.Number(),
				currency: t.Optional(t.String()),
			}),
		},
	)
	// Get customer information
	.get("/customer", async (context) => {
		const userId = (context as { userId?: string }).userId;
		if (!userId) throw new Error("Unauthorized");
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
	});
