import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
	server: {
		DATABASE_URL: z.url(),
		BETTER_AUTH_URL: z.string(),
		BETTER_AUTH_SECRET: z.string(),
		GOOGLE_CLIENT_ID: z.string(),
		GOOGLE_CLIENT_SECRET: z.string(),
		APPLE_CLIENT_ID: z.string(),
		APPLE_CLIENT_SECRET: z.string(),
		IMDB_API_KEY: z.string(),
		IMDB_API_HOST: z.string(),
		TMDB_API_KEY: z.string(),
		STRIPE_SECRET_KEY: z.string(),
		STRIPE_PUBLISHABLE_KEY: z.string(),
		STRIPE_WEBHOOK_SECRET: z.string(),
		STRIPE_WEBHOOK_PAYMENT_SECRET: z.string(),
	},
	client: {
		NEXT_PUBLIC_APP_URL: z.string(),
	},
	experimental__runtimeEnv: {
		NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
	},
});
