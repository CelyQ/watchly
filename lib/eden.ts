import { treaty } from "@elysiajs/eden";
import type { app } from "@/app/api/[[...all]]/route";
import { env } from "@/env";

const baseUrl = env.NEXT_PUBLIC_APP_URL;
// this require .api to enter /api prefix
export const api = treaty<app>(baseUrl).api;
