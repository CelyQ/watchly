import { openapi } from "@elysiajs/openapi";
import { Elysia } from "elysia";

import { tmdbApiEndpoints } from "./tmdb";
import { likesApiEndpoints } from "./v1/likes";
import { mediaApiEndpoints } from "./v1/media";
import { progressApiEndpoints } from "./v1/progress";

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
		}),
	)
	.use(v1)
	.use(tmdbApiEndpoints)
	.get("/", "Elysia is awesome");

export const GET = app.fetch;
export const POST = app.fetch;

export type app = typeof app;
