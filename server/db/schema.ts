// schema.ts
import {
	boolean,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	serial,
	text,
	timestamp,
	unique,
} from "drizzle-orm/pg-core";

// ---------- ENUMS ----------

export const mediaTypeEnum = pgEnum("media_type", ["movie", "tv"]);

// ---------- MEDIA ----------
// Normalized media metadata table
// Stores title and poster URL once per IMDB ID (shared across all users)
// Upserted when progress is saved, used to avoid redundant API calls

export const media = pgTable("media", {
	imdbId: text("imdb_id").primaryKey(),
	title: text("title").notNull(),
	posterUrl: text("poster_url").notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.defaultNow()
		.notNull(),
});

// ---------- LIKES ----------
// Per-user likes for any media (movie or tv show)
// Uses IMDB IDs since media is identified by IMDB ID in the app

export const likes = pgTable(
	"likes",
	{
		id: serial("id").primaryKey(),
		userId: text("user_id").notNull(), // Better Auth user id
		imdbId: text("imdb_id").notNull(), // IMDB ID (e.g. "tt1234567")
		mediaType: mediaTypeEnum("media_type").notNull(), // "movie" | "tv"

		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("likes_user_id_imdb_id_unique").on(table.userId, table.imdbId),
	],
);

// ---------- PROGRESS ----------
// Movies: simple yes/no per user
// TV: progress per episode
// Uses IMDB IDs since media is identified by IMDB ID in the app

export const movieProgress = pgTable(
	"movie_progress",
	{
		id: serial("id").primaryKey(),
		userId: text("user_id").notNull(), // Better Auth user id
		imdbId: text("imdb_id").notNull(), // IMDB ID (e.g. "tt1234567")

		// simple yes/no
		isWatched: boolean("is_watched").notNull().default(false),

		updatedAt: timestamp("updated_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("movie_progress_user_id_imdb_id_unique").on(
			table.userId,
			table.imdbId,
		),
	],
);

// Progress per episode
export const episodeProgress = pgTable(
	"episode_progress",
	{
		id: serial("id").primaryKey(),
		userId: text("user_id").notNull(), // Better Auth user id
		imdbId: text("imdb_id").notNull(), // IMDB ID for the TV show
		seasonNumber: integer("season_number").notNull(), // 1, 2, 3...
		episodeNumber: integer("episode_number").notNull(), // 1, 2, 3...

		isWatched: boolean("is_watched").notNull().default(false),

		updatedAt: timestamp("updated_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("episode_progress_user_id_imdb_id_season_episode_unique").on(
			table.userId,
			table.imdbId,
			table.seasonNumber,
			table.episodeNumber,
		),
	],
);

// TV Show progress summary
// Stores metadata about the show structure and user's progress
// Allows quick checks for fully watched status and last watched position
export const tvShowProgress = pgTable(
	"tv_show_progress",
	{
		id: serial("id").primaryKey(),
		userId: text("user_id").notNull(), // Better Auth user id
		imdbId: text("imdb_id").notNull(), // IMDB ID for the TV show

		// Show structure
		totalSeasons: integer("total_seasons").notNull(), // Total number of seasons
		episodesPerSeason: jsonb("episodes_per_season").notNull(), // Array of episode counts per season, e.g. [10, 12, 8] means season 1 has 10 episodes, season 2 has 12, etc.

		// Last watched position
		lastWatchedSeason: integer("last_watched_season"), // Last season the user watched (nullable)
		lastWatchedEpisode: integer("last_watched_episode"), // Last episode number the user watched (nullable)

		// Quick check for fully watched status
		isFullyWatched: boolean("is_fully_watched").notNull().default(false),

		updatedAt: timestamp("updated_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("tv_show_progress_user_id_imdb_id_unique").on(
			table.userId,
			table.imdbId,
		),
	],
);

// ---------- NOT INTERESTED ----------
// Tracks titles the user marked as "not interested"
// Used to filter out recommendations and improve the taste profile

export const notInterested = pgTable(
	"not_interested",
	{
		id: serial("id").primaryKey(),
		userId: text("user_id").notNull(), // Better Auth user id
		imdbId: text("imdb_id").notNull(), // IMDB ID (e.g. "tt1234567")
		mediaType: mediaTypeEnum("media_type").notNull(), // "movie" | "tv"

		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("not_interested_user_id_imdb_id_unique").on(
			table.userId,
			table.imdbId,
		),
	],
);
