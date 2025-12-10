import { openapi } from '@elysiajs/openapi';
import { Elysia } from "elysia";

import { imdbApiEndpoints } from "./imdb";
import { tmdbApiEndpoints } from "./tmdb";
import { likesApiEndpoints } from "./v1/likes";
import { progressApiEndpoints } from "./v1/progress";

const v1 = new Elysia({ prefix: "/v1" })
	.use(likesApiEndpoints)
	.use(progressApiEndpoints)

const app = new Elysia({ prefix: "/api" })
	.use(openapi())
	.use(v1)
	.use(imdbApiEndpoints)
	.use(tmdbApiEndpoints)
	.get("/", "Elysia is awesome");

export const GET = app.fetch;
export const POST = app.fetch;

export type app = typeof app;
