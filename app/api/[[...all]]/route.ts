import { openapi } from "@elysiajs/openapi";
import { eq } from "drizzle-orm";
import { Elysia } from "elysia";
import { toJSONSchema } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/server/db";
import { subscription } from "@/server/db/auth-schema";
import {
	billingEndpoints,
	likesApiEndpoints,
	mediaApiEndpoints,
	progressApiEndpoints,
} from "./v1";

// Protected routes - require active subscription plan
const protectedV1 = new Elysia({ prefix: "/v1" })
	.derive(async ({ request }) => {
		const headers = new Headers();
		request.headers.forEach((value, key) => {
			headers.set(key, value);
		});

		const session = await auth.api.getSession({ headers });
		if (!session?.user?.id) {
			throw new Error("Unauthorized");
		}

		// Check subscription directly from database
		const userSubscriptions = await db
			.select()
			.from(subscription)
			.where(eq(subscription.referenceId, session.user.id));

		if (userSubscriptions.length === 0) {
			throw new Error("No active subscription");
		}

		const now = new Date();

		// Find active or trialing subscription
		const activeSubscription = userSubscriptions.find(
			(sub) =>
				(sub.status === "active" || sub.status === "trialing") &&
				(!sub.periodEnd || new Date(sub.periodEnd) >= now),
		);

		if (!activeSubscription) {
			throw new Error("No active subscription");
		}

		return {
			userId: session.user.id,
			headers,
			subscription: activeSubscription,
		};
	})
	.onError(({ error, set }) => {
		const errorMessage = error instanceof Error ? error.message : String(error);
		if (errorMessage === "Unauthorized") {
			set.status = 401;
			return { error: "Unauthorized", message: errorMessage };
		}
		if (
			errorMessage === "No active subscription" ||
			errorMessage === "Subscription not active" ||
			errorMessage === "Subscription expired"
		) {
			set.status = 403;
			return { error: "Forbidden", message: errorMessage };
		}
		set.status = 500;
		return { error: "Internal Server Error", message: errorMessage };
	})
	.use(likesApiEndpoints)
	.use(progressApiEndpoints)
	.use(mediaApiEndpoints);

// Billing routes - use billingEndpoints from v1/billing.ts
const billingV1 = new Elysia({ prefix: "/v1" }).use(billingEndpoints);

const app = new Elysia({ prefix: "/api" })
	.onError(({ error, code, set }) => {
		const errorMessage = error instanceof Error ? error.message : String(error);

		// Handle authentication errors
		if (errorMessage === "Unauthorized") {
			set.status = 401;
			return { error: "Unauthorized", message: errorMessage };
		}

		// Handle subscription errors
		if (
			errorMessage === "No active subscription" ||
			errorMessage === "Subscription not active" ||
			errorMessage === "Subscription expired"
		) {
			set.status = 403;
			return { error: "Forbidden", message: errorMessage };
		}

		// Handle validation errors
		if (code === "VALIDATION") {
			set.status = 400;
			return { error: "Validation Error", message: errorMessage };
		}

		// Handle not found errors
		if (code === "NOT_FOUND") {
			set.status = 404;
			return { error: "Not Found", message: errorMessage };
		}

		// Default to 500 for other errors
		set.status = 500;
		return { error: "Internal Server Error", message: errorMessage };
	})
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
// Webhook endpoints are handled by dedicated Next.js route at /api/webhook/stripe
// Next.js routes more specific paths first, so /api/webhook/stripe won't hit this catch-all

export const GET = app.fetch;
export const POST = app.fetch;
export const PUT = app.fetch;
export const PATCH = app.fetch;
export const DELETE = app.fetch;

export type app = typeof app;
