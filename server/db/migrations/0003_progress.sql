ALTER TABLE "episodes" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "media" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "media_cast" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "movies" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "people" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "ratings" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "season_progress" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "seasons" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "tv_shows" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "episodes" CASCADE;--> statement-breakpoint
DROP TABLE "media" CASCADE;--> statement-breakpoint
DROP TABLE "media_cast" CASCADE;--> statement-breakpoint
DROP TABLE "movies" CASCADE;--> statement-breakpoint
DROP TABLE "people" CASCADE;--> statement-breakpoint
DROP TABLE "ratings" CASCADE;--> statement-breakpoint
DROP TABLE "season_progress" CASCADE;--> statement-breakpoint
DROP TABLE "seasons" CASCADE;--> statement-breakpoint
DROP TABLE "tv_shows" CASCADE;--> statement-breakpoint
ALTER TABLE "episode_progress" ADD COLUMN "imdb_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "episode_progress" ADD COLUMN "season_number" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "episode_progress" ADD COLUMN "episode_number" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "movie_progress" ADD COLUMN "imdb_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "episode_progress" DROP COLUMN "episode_id";--> statement-breakpoint
ALTER TABLE "episode_progress" DROP COLUMN "last_position_seconds";--> statement-breakpoint
ALTER TABLE "movie_progress" DROP COLUMN "movie_id";--> statement-breakpoint
ALTER TABLE "movie_progress" DROP COLUMN "last_position_seconds";--> statement-breakpoint
ALTER TABLE "episode_progress" ADD CONSTRAINT "episode_progress_user_id_imdb_id_season_episode_unique" UNIQUE("user_id","imdb_id","season_number","episode_number");--> statement-breakpoint
ALTER TABLE "likes" ADD CONSTRAINT "likes_user_id_imdb_id_unique" UNIQUE("user_id","imdb_id");--> statement-breakpoint
ALTER TABLE "movie_progress" ADD CONSTRAINT "movie_progress_user_id_imdb_id_unique" UNIQUE("user_id","imdb_id");--> statement-breakpoint
DROP TYPE "public"."rating_source";