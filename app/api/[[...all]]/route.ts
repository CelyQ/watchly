import { openapi } from "@elysiajs/openapi";
import { Elysia } from "elysia";
import { toJSONSchema } from "zod";
import { auth } from "@/lib/auth";
import { checkSubscription } from "@/lib/billing";
import {
	billingEndpoints,
	likesApiEndpoints,
	mediaApiEndpoints,
	progressApiEndpoints,
} from "./v1";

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

// Billing routes - use billingEndpoints from v1/billing.ts
const billingV1 = new Elysia({ prefix: "/v1" }).use(billingEndpoints);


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
	// Webhook endpoints are handled by dedicated Next.js route at /api/webhook/stripe
	// Next.js routes more specific paths first, so /api/webhook/stripe won't hit this catch-all

export const GET = app.fetch;
export const POST = app.fetch;
export const PUT = app.fetch;
export const PATCH = app.fetch;
export const DELETE = app.fetch;

export type app = typeof app;
