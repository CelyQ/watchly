import { Elysia } from "elysia";
import { imdbApi } from "./imdb";

export const dynamic = "force-dynamic";

const app = new Elysia({ prefix: "/api" }).use(imdbApi).get("/", "Elysia is awesome");

export const GET = app.fetch;
export const POST = app.fetch;

export type app = typeof app;
export default app;
