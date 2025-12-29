-- Add not_interested table for filtering recommendations
CREATE TABLE IF NOT EXISTS "not_interested" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"imdb_id" text NOT NULL,
	"media_type" "media_type" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "not_interested_user_id_imdb_id_unique" UNIQUE("user_id","imdb_id")
);

