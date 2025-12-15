import { openapi } from "@elysiajs/openapi";
import { Elysia } from "elysia";
import { toJSONSchema } from "zod";
import {
	likesApiEndpoints,
	mediaApiEndpoints,
	progressApiEndpoints,
} from "./v1";

const v1 = new Elysia({ prefix: "/v1" })
	.use(likesApiEndpoints)
	.use(progressApiEndpoints)
	.use(mediaApiEndpoints);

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
	.use(v1);

export const GET = app.fetch;
export const POST = app.fetch;
export const PUT = app.fetch;
export const PATCH = app.fetch;
export const DELETE = app.fetch;

export type app = typeof app;
