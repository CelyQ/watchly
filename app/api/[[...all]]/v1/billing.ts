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
			const { plan, priceId, annual = false, connectedAccountId } = body as {
				plan?: string;
				priceId?: string;
				annual?: boolean;
				connectedAccountId?: string;
			};

			// Determine the price ID
			let finalPriceId: string;
			let planName: string;

			if (priceId) {
				// If priceId is provided directly, use it
				finalPriceId = priceId;
				// Try to find the plan name from the price ID
				planName =
					Object.entries(PLAN_PRICE_MAP).find(
						([, prices]) =>
							prices.monthly === priceId || prices.annual === priceId,
					)?.[0] || "Base";
			} else if (plan) {
				// If plan name is provided, map it to price ID
				planName = plan;
				const planPrices = PLAN_PRICE_MAP[plan];
				if (!planPrices) {
					throw new Error(`Unknown plan: ${plan}`);
				}
				finalPriceId = annual && planPrices.annual
					? planPrices.annual
					: planPrices.monthly;
			} else {
				throw new Error("Either 'plan' or 'priceId' is required");
			}

			// Get or create Stripe customer
			const customerId = await getStripeCustomer(userId);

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

			// Create subscription with metadata for Better Auth webhook sync
			const subscription = await stripe.subscriptions.create(
				{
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
					},
					expand: ["latest_invoice.payment_intent"],
				},
				connectedAccountId
					? {
							stripeAccount: connectedAccountId,
						}
					: undefined,
			);

			// Get the client secret from the payment intent
			const invoice = subscription.latest_invoice;
			if (!invoice || typeof invoice === "string") {
				throw new Error("Failed to retrieve invoice for subscription");
			}

			// Access payment_intent from expanded invoice
			const paymentIntent = (invoice as Stripe.Invoice & {
				payment_intent?: Stripe.PaymentIntent | string | null;
			}).payment_intent;

			if (
				!paymentIntent ||
				typeof paymentIntent === "string" ||
				!paymentIntent.client_secret
			) {
				throw new Error("Failed to create payment intent for subscription");
			}

			const clientSecret = paymentIntent.client_secret;

			// Get publishable key from environment or derive from secret key
			const publishableKey =
				process.env.STRIPE_PUBLISHABLE_KEY ||
				env.STRIPE_SECRET_KEY.replace(/^sk_(test_|live_)?/, "pk_$1");

			return {
				subscriptionId: subscription.id,
				paymentIntentClientSecret: clientSecret,
				customerSessionClientSecret: customerSession.client_secret,
				customerId: customerId,
				publishableKey,
			};
		},
		{
			body: t.Object({
				plan: t.Optional(t.String()),
				priceId: t.Optional(t.String()),
				annual: t.Optional(t.Boolean()),
				connectedAccountId: t.Optional(t.String()),
			}),
		},
	)
	// Create Checkout Session for Stripe-hosted payment page
	// Documentation: https://docs.stripe.com/get-started/use-cases/saas-subscriptions
	.post(
		"/checkout-session",
		async (context) => {
			const { body, userId } = context;

			if (!userId) {
				throw new Error("Unauthorized");
			}

			// Extract parameters from request body
			const {
				plan,
				priceId,
				annual = false,
				trialPeriodDays,
				trialEnd,
				billingCycleAnchor,
				successUrl,
				cancelUrl,
			} = body as {
				plan?: string;
				priceId?: string;
				annual?: boolean;
				trialPeriodDays?: number;
				trialEnd?: number;
				billingCycleAnchor?: number;
				successUrl?: string;
				cancelUrl?: string;
			};

			// Determine the price ID
			let finalPriceId: string;
			let planName: string;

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
			} else {
				throw new Error("Either 'plan' or 'priceId' is required");
			}

			// Get or create Stripe customer
			const customerId = await getStripeCustomer(userId);

			// Build subscription data with optional trial and billing cycle anchor
			const subscriptionData: Stripe.Checkout.SessionCreateParams.SubscriptionData =
				{
					metadata: {
						plan: planName,
						referenceId: userId,
						annual: annual.toString(),
					},
				};

			if (trialPeriodDays !== undefined) {
				subscriptionData.trial_period_days = trialPeriodDays;
			}

			if (trialEnd !== undefined) {
				subscriptionData.trial_end = trialEnd;
			}

			if (billingCycleAnchor !== undefined) {
				subscriptionData.billing_cycle_anchor = billingCycleAnchor;
			}

			// Get base URL from environment or use default
			const baseUrl = env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

			// Create Checkout Session
			const session = await stripe.checkout.sessions.create({
				customer: customerId,
				mode: "subscription",
				line_items: [
					{
						price: finalPriceId,
						quantity: 1,
					},
				],
				subscription_data: subscriptionData,
				success_url:
					successUrl ||
					`${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
				cancel_url: cancelUrl || `${baseUrl}/cancel`,
			});

			return {
				sessionId: session.id,
				url: session.url,
			};
		},
		{
			body: t.Object({
				plan: t.Optional(t.String()),
				priceId: t.Optional(t.String()),
				annual: t.Optional(t.Boolean()),
				trialPeriodDays: t.Optional(t.Number()),
				trialEnd: t.Optional(t.Number()),
				billingCycleAnchor: t.Optional(t.Number()),
				successUrl: t.Optional(t.String()),
				cancelUrl: t.Optional(t.String()),
			}),
		},
	)
	// Create Customer Portal session for subscription management
	.post(
		"/customer-portal",
		async (context) => {
			const { body, userId } = context;

			if (!userId) {
				throw new Error("Unauthorized");
			}

			const { returnUrl } = body as { returnUrl?: string };

			// Get or create Stripe customer
			const customerId = await getStripeCustomer(userId);

			// Get base URL from environment or use default
			const baseUrl = env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

			// Create Customer Portal session
			const session = await stripe.billingPortal.sessions.create({
				customer: customerId,
				return_url: returnUrl || `${baseUrl}/account`,
			});

			return {
				url: session.url,
			};
		},
		{
			body: t.Object({
				returnUrl: t.Optional(t.String()),
			}),
		},
	);