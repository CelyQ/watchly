CREATE TABLE "tv_show_progress" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"imdb_id" text NOT NULL,
	"total_seasons" integer NOT NULL,
	"episodes_per_season" jsonb NOT NULL,
	"last_watched_season" integer,
	"last_watched_episode" integer,
	"is_fully_watched" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tv_show_progress_user_id_imdb_id_unique" UNIQUE("user_id","imdb_id")
);
