// schema.ts
import { pgTable, serial, text, integer, boolean, date, timestamp, numeric, pgEnum, unique } from "drizzle-orm/pg-core";

// ---------- ENUMS ----------

export const mediaTypeEnum = pgEnum("media_type", ["movie", "tv"]);
export const ratingSourceEnum = pgEnum("rating_source", ["user", "critics"]);

// ---------- BASE MEDIA (both movies & tv) ----------

export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  type: mediaTypeEnum("type").notNull(), // "movie" | "tv"
  title: text("title").notNull(),
  overview: text("overview"),
  originalTitle: text("original_title"),
  releaseDate: date("release_date"),
  runtimeMinutes: integer("runtime_minutes"), // for movies or avg episode length
  posterUrl: text("poster_url"),
  backdropUrl: text("backdrop_url"),

  // aggregates
  averageRating: numeric("average_rating", { precision: 3, scale: 1 }), // e.g. 8.4
  ratingCount: integer("rating_count").default(0).notNull(),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------- MOVIES (one-to-one with media) ----------

export const movies = pgTable("movies", {
  id: integer("id")
    .primaryKey()
    .references(() => media.id, { onDelete: "cascade" }),
  // movie-specific fields if needed
});

// ---------- TV SHOWS (one-to-one with media) ----------

export const tvShows = pgTable("tv_shows", {
  id: integer("id")
    .primaryKey()
    .references(() => media.id, { onDelete: "cascade" }),
  totalSeasons: integer("total_seasons"),
  status: text("status"), // e.g. "Ended", "Returning Series"
});

// ---------- SEASONS ----------

export const seasons = pgTable("seasons", {
  id: serial("id").primaryKey(),
  tvShowId: integer("tv_show_id")
    .notNull()
    .references(() => tvShows.id, { onDelete: "cascade" }),
  seasonNumber: integer("season_number").notNull(), // 1, 2, 3...
  title: text("title"),
  overview: text("overview"),
  airDate: date("air_date"),
});

// ---------- EPISODES ----------

export const episodes = pgTable("episodes", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id")
    .notNull()
    .references(() => seasons.id, { onDelete: "cascade" }),
  episodeNumber: integer("episode_number").notNull(), // 1, 2, 3...
  title: text("title").notNull(),
  overview: text("overview"),
  airDate: date("air_date"),
  runtimeMinutes: integer("runtime_minutes"),
});

// ---------- PROGRESS ----------
// Movies: simple yes/no per user
// TV: progress per season + per episode

export const movieProgress = pgTable("movie_progress", {
  id: serial("id").primaryKey(),
  // Better Auth user id: text
  userId: text("user_id").notNull(), // references users.id from Better Auth
  movieId: integer("movie_id")
    .notNull()
    .references(() => movies.id, { onDelete: "cascade" }),

  // simple yes/no
  isWatched: boolean("is_watched").notNull().default(false),

  // optional last position in seconds if you want resume
  lastPositionSeconds: integer("last_position_seconds"),

  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Progress aggregated per season (e.g. last episode watched)
export const seasonProgress = pgTable("season_progress", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(), // Better Auth user id
  seasonId: integer("season_id")
    .notNull()
    .references(() => seasons.id, { onDelete: "cascade" }),

  // optional: track up to which episode user watched
  lastEpisodeNumber: integer("last_episode_number"),
  episodesWatchedCount: integer("episodes_watched_count").default(0).notNull(),

  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Fine-grained progress per episode
export const episodeProgress = pgTable("episode_progress", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(), // Better Auth user id
  episodeId: integer("episode_id")
    .notNull()
    .references(() => episodes.id, { onDelete: "cascade" }),

  isWatched: boolean("is_watched").notNull().default(false),
  lastPositionSeconds: integer("last_position_seconds"),

  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------- CAST / PEOPLE ----------

export const people = pgTable("people", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  profileImageUrl: text("profile_image_url"),
  biography: text("biography"),
  birthDate: date("birth_date"),
});

// attach cast to media item (works for movies & tv shows)
export const mediaCast = pgTable("media_cast", {
  id: serial("id").primaryKey(),
  mediaId: integer("media_id")
    .notNull()
    .references(() => media.id, { onDelete: "cascade" }),
  personId: integer("person_id")
    .notNull()
    .references(() => people.id, { onDelete: "cascade" }),

  characterName: text("character_name"),
  order: integer("order"), // billing order
  isGuest: boolean("is_guest").default(false),
});

// ---------- RATINGS ----------
// Per-user ratings for any media (movie or tv show)

export const ratings = pgTable("ratings", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(), // Better Auth user id
  mediaId: integer("media_id")
    .notNull()
    .references(() => media.id, { onDelete: "cascade" }),

  score: integer("score").notNull(), // e.g. 1–10
  source: ratingSourceEnum("source").default("user").notNull(),
  review: text("review"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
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

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  table => [unique("likes_user_id_imdb_id_unique").on(table.userId, table.imdbId)],
);
