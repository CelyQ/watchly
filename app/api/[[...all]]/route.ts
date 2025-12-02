import { Elysia } from "elysia";

import { imdbApiEndpoints } from "./imdb";

const app = new Elysia({ prefix: "/api" }).use(imdbApiEndpoints).get("/", "Elysia is awesome");

export const GET = app.fetch;
export const POST = app.fetch;

export type app = typeof app;
