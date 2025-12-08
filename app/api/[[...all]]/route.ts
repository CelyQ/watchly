import { Elysia } from "elysia";

import { imdbApiEndpoints } from "./imdb";
import { tmdbApiEndpoints } from "./tmdb";
import { likesApiEndpoints } from "./likes";
import { progressApiEndpoints } from "./progress";

const app = new Elysia({ prefix: "/api" })
	.use(imdbApiEndpoints)
	.use(tmdbApiEndpoints)
	.use(likesApiEndpoints)
	.use(progressApiEndpoints)
	.get("/", "Elysia is awesome");

export const GET = app.fetch;
export const POST = app.fetch;

export type app = typeof app;
