import { env } from "@/env";
import { neon } from "@neondatabase/serverless";

export const db = neon(env.DATABASE_URL)
