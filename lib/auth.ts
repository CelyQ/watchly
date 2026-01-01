import { expo } from "@better-auth/expo";
import { stripe } from "@better-auth/stripe";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
// import { nextCookies } from "better-auth/next-js"; // Temporarily disabled for React Native compatibility
import Stripe from "stripe";
import { env } from "@/env";
import { db } from "@/server/db";

// Initialize Stripe client
// Using the API version that matches the Stripe SDK type definitions
console.log("[STRIPE] Initializing Stripe client...");
console.log("[STRIPE] API Version: 2025-12-15.clover");
console.log(
	"[STRIPE] Secret Key:",
	env.STRIPE_SECRET_KEY
		? `${env.STRIPE_SECRET_KEY.substring(0, 7)}...`
		: "MISSING",
);

const stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
	apiVersion: "2025-12-15.clover",
});

console.log("[STRIPE] Stripe client initialized");

// Validate Stripe configuration on startup (non-blocking)
if (process.env.NODE_ENV !== "production") {
	// In development, test Stripe connection
	console.log("[STRIPE] Testing Stripe connection...");
	stripeClient.customers
		.list({ limit: 1 })
		.then(() => {
			console.log("[STRIPE] ✅ Stripe connection validated");
		})
		.catch((error) => {
			console.error(
				"[STRIPE] ⚠️ Stripe configuration issue - customer creation may fail:",
				error.message,
			);
			console.error(
				"[STRIPE]    Please verify your STRIPE_SECRET_KEY is correct and has proper permissions",
			);
			if (error instanceof Error && error.stack) {
				console.error("[STRIPE] Stack trace:", error.stack);
			}
		});
}

export const auth = betterAuth({
	baseURL: env.BETTER_AUTH_URL,
	secret: env.BETTER_AUTH_SECRET,
	database: drizzleAdapter(db, {
		provider: "pg",
	}),
	// Enable email/password authentication only in development
	emailAndPassword:
		process.env.NODE_ENV === "development"
			? {
					enabled: true,
					requireEmailVerification: false, // Disable email verification in dev for easier testing
				}
			: undefined,
	socialProviders: {
		google: {
			clientId: env.GOOGLE_CLIENT_ID,
			clientSecret: env.GOOGLE_CLIENT_SECRET,
			accessType: "offline" as const,
			prompt: "select_account consent" as const,
		},
		apple: {
			clientId: env.APPLE_CLIENT_ID,
			clientSecret: env.APPLE_CLIENT_SECRET,
		},
	},
	trustedOrigins: [
		"watchly-rn://",
		"https://appleid.apple.com",
		...(process.env.NODE_ENV === "development"
			? [
					"exp://*/*", // Trust all Expo development URLs
					"exp://10.0.0.*:*/*", // Trust 10.0.0.x IP range
					"exp://192.168.*.*:*/*", // Trust 192.168.x.x IP range
					"exp://172.*.*.*:*/*", // Trust 172.x.x.x IP range
					"exp://localhost:*/*", // Trust localhost
				]
			: []),
	],
	plugins: [
		// Expo plugin handles React Native state storage via AsyncStorage
		// For React Native, state is stored in AsyncStorage and passed in requests
		expo(),
		// nextCookies() is commented out to avoid conflicts with Expo plugin on React Native
		// If you need web cookie support, you may need to conditionally apply this
		// nextCookies(),
		stripe({
			stripeClient,
			stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
			createCustomerOnSignUp: true,
			getCustomerCreateParams: async (user) => {
				console.log("[STRIPE] getCustomerCreateParams called for user:", {
					userId: user.id,
					email: user.email,
					name: user.name,
				});

				// Check if customer already exists in Stripe with this email
				// This prevents duplicate customer creation
				try {
					console.log(
						"[STRIPE] Checking for existing customer with email:",
						user.email,
					);
					const existingCustomers = await stripeClient.customers.list({
						email: user.email,
						limit: 1,
					});

					console.log(
						"[STRIPE] Existing customers found:",
						existingCustomers.data.length,
					);

					if (existingCustomers.data.length > 0) {
						// Customer exists, return existing customer ID
						const existingCustomerId = existingCustomers.data[0].id;
						console.log(
							"[STRIPE] Using existing customer:",
							existingCustomerId,
						);
						// Return the customer ID - Better Auth will use this existing customer
						return {
							id: existingCustomerId,
						} as Partial<Stripe.CustomerCreateParams>;
					}
				} catch (listError) {
					// If listing fails, log but continue with customer creation
					// This handles cases where Stripe API might be temporarily unavailable
					console.error(
						"[STRIPE] Error checking for existing Stripe customer:",
						listError instanceof Error ? listError.message : String(listError),
					);
					if (listError instanceof Error && listError.stack) {
						console.error("[STRIPE] Stack trace:", listError.stack);
					}
					// Continue to create new customer below
				}

				// Customer does not exist, create new customer with user info
				console.log("[STRIPE] Creating new customer with params:", {
					email: user.email,
					name: user.name,
					metadata: { userId: user.id },
				});

				try {
					const customerParams = {
						email: user.email,
						name: user.name,
						metadata: {
							userId: user.id,
						},
					};
					console.log("[STRIPE] Customer params:", customerParams);
					return customerParams;
				} catch (createError) {
					console.error(
						"[STRIPE] Error preparing customer params:",
						createError instanceof Error
							? createError.message
							: String(createError),
					);
					throw createError;
				}
			},
			subscription: {
				enabled: true,
				plans: [
					{
						name: "Base",
						priceId: "price_1Sk2gRDZjW7EHF5cgnpeJtQf", // monthly
						annualDiscountPriceId: "price_1Sk2gRDZjW7EHF5cPmFcY0Se",
						freeTrial: {
							days: 14,
						},
					},
				],
			},
		}),
	],
});
