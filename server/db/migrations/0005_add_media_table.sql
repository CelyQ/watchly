CREATE TABLE "media" (
	"imdb_id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"poster_url" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
