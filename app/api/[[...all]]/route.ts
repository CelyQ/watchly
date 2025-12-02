import { Elysia } from "elysia";

import { imdbApiEndpoints } from "./imdb";
import { tmdbApiEndpoints } from "./tmdb";

const app = new Elysia({ prefix: "/api" }).use(imdbApiEndpoints).use(tmdbApiEndpoints).get("/", "Elysia is awesome");

export const GET = app.fetch;
export const POST = app.fetch;

export type app = typeof app;
