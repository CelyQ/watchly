import { expo } from "@better-auth/expo";
import { stripe } from "@better-auth/stripe";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
// import { nextCookies } from "better-auth/next-js"; // Temporarily disabled for React Native compatibility
import Stripe from "stripe";
import { env } from "@/env";
import { db } from "@/server/db";

// Initialize Stripe client
const stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
	apiVersion: "2025-12-15.clover",
});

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
				// Check if customer already exists in Stripe with this email
				// This prevents duplicate customer creation
				try {
					const existingCustomers = await stripeClient.customers.list({
						email: user.email,
						limit: 1,
					});

					if (existingCustomers.data.length > 0) {
						// Customer exists, return existing customer ID
						const existingCustomerId = existingCustomers.data[0].id;
						return {
							id: existingCustomerId,
						} as Partial<Stripe.CustomerCreateParams>;
					}
				} catch {
					// If listing fails, continue with customer creation
					// This handles cases where Stripe API might be temporarily unavailable
				}

				// Customer does not exist, create new customer with user info
				return {
					email: user.email,
					name: user.name,
					metadata: {
						userId: user.id,
					},
				};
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
