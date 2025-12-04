CREATE TABLE "likes" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"imdb_id" text NOT NULL,
	"media_type" "media_type" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
