import { Elysia } from "elysia";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const app = new Elysia({ prefix: "/api" }).get("/", "Elysia is awesome");

export const GET = app.fetch;
export const POST = app.fetch;

export type app = typeof app;
export default app;
