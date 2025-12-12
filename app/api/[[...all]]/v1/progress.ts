import { and, eq } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { auth } from "@/lib/auth";
import { db } from "@/server/db";
import { episodeProgress, movieProgress } from "@/server/db/schema";

// Helper function to get user ID from request headers
async function getUserId(headers: Headers): Promise<string | null> {
	try {
		const session = await auth.api.getSession({
			headers,
		});
		return session?.user?.id || null;
	} catch {
		return null;
	}
}

export const progressApiEndpoints = new Elysia({ prefix: "/progress" })
	// Get movie progress
	.get(
		"/movie",
		async ({ query, request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				return { progress: null };
			}

			const { imdbId } = query;

			const progress = await db
				.select()
				.from(movieProgress)
				.where(
					and(
						eq(movieProgress.userId, userId),
						eq(movieProgress.imdbId, imdbId),
					),
				)
				.limit(1);

			return { progress: progress[0] || null };
		},
		{
			query: t.Object({
				imdbId: t.String(),
			}),
			response: t.Object({
				progress: t.Union([
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						isWatched: t.Boolean(),
						updatedAt: t.Date(),
					}),
					t.Null(),
				]),
			}),
		},
	)
	// Update movie progress
	.post(
		"/movie",
		async ({ body, request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				throw new Error("Unauthorized");
			}

			const { imdbId, isWatched } = body;

			const existing = await db
				.select()
				.from(movieProgress)
				.where(
					and(
						eq(movieProgress.userId, userId),
						eq(movieProgress.imdbId, imdbId),
					),
				)
				.limit(1);

			if (existing.length > 0) {
				const [updated] = await db
					.update(movieProgress)
					.set({
						isWatched: isWatched ?? existing[0].isWatched,
						updatedAt: new Date(),
					})
					.where(eq(movieProgress.id, existing[0].id))
					.returning();

				return { progress: updated };
			} else {
				const [created] = await db
					.insert(movieProgress)
					.values({
						userId,
						imdbId,
						isWatched: isWatched ?? false,
					})
					.returning();

				return { progress: created };
			}
		},
		{
			body: t.Object({
				imdbId: t.String(),
				isWatched: t.Optional(t.Boolean()),
			}),
			response: t.Object({
				progress: t.Union([
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						isWatched: t.Boolean(),
						updatedAt: t.Date(),
					}),
					t.Null(),
				]),
			}),
		},
	)
	// Get all movie progress for user
	.get(
		"/movies",
		async ({ request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				return { progress: [] };
			}

			const progress = await db
				.select()
				.from(movieProgress)
				.where(eq(movieProgress.userId, userId))
				.orderBy(movieProgress.updatedAt);

			return { progress };
		},
		{
			response: t.Object({
				progress: t.Array(
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						isWatched: t.Boolean(),
						updatedAt: t.Date(),
					}),
				),
			}),
		},
	)
	// Get episode progress
	.get(
		"/episode",
		async ({ query, request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				return { progress: null };
			}

			const { imdbId, seasonNumber, episodeNumber } = query;

			const progress = await db
				.select()
				.from(episodeProgress)
				.where(
					and(
						eq(episodeProgress.userId, userId),
						eq(episodeProgress.imdbId, imdbId),
						eq(episodeProgress.seasonNumber, seasonNumber),
						eq(episodeProgress.episodeNumber, episodeNumber),
					),
				)
				.limit(1);

			return { progress: progress[0] || null };
		},
		{
			query: t.Object({
				imdbId: t.String(),
				seasonNumber: t.Number(),
				episodeNumber: t.Number(),
			}),
			response: t.Object({
				progress: t.Union([
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						seasonNumber: t.Number(),
						episodeNumber: t.Number(),
						isWatched: t.Boolean(),
						updatedAt: t.Date(),
					}),
					t.Null(),
				]),
			}),
		},
	)
	// Update episode progress
	.post(
		"/episode",
		async ({ body, request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				throw new Error("Unauthorized");
			}

			const { imdbId, seasonNumber, episodeNumber, isWatched } = body;

			const existing = await db
				.select()
				.from(episodeProgress)
				.where(
					and(
						eq(episodeProgress.userId, userId),
						eq(episodeProgress.imdbId, imdbId),
						eq(episodeProgress.seasonNumber, seasonNumber),
						eq(episodeProgress.episodeNumber, episodeNumber),
					),
				)
				.limit(1);

			if (existing.length > 0) {
				const [updated] = await db
					.update(episodeProgress)
					.set({
						isWatched: isWatched ?? existing[0].isWatched,
						updatedAt: new Date(),
					})
					.where(eq(episodeProgress.id, existing[0].id))
					.returning();

				return { progress: updated };
			} else {
				const [created] = await db
					.insert(episodeProgress)
					.values({
						userId,
						imdbId,
						seasonNumber,
						episodeNumber,
						isWatched: isWatched ?? false,
					})
					.returning();

				return { progress: created };
			}
		},
		{
			body: t.Object({
				imdbId: t.String(),
				seasonNumber: t.Number(),
				episodeNumber: t.Number(),
				isWatched: t.Optional(t.Boolean()),
			}),
			response: t.Object({
				progress: t.Union([
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						seasonNumber: t.Number(),
						episodeNumber: t.Number(),
						isWatched: t.Boolean(),
						updatedAt: t.Date(),
					}),
					t.Null(),
				]),
			}),
		},
	)
	// Get all TV show progress (episodes)
	.get(
		"/tv",
		async ({ query, request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				return { episodes: [] };
			}

			const { imdbId } = query;

			const episodes = await db
				.select()
				.from(episodeProgress)
				.where(
					and(
						eq(episodeProgress.userId, userId),
						eq(episodeProgress.imdbId, imdbId),
					),
				)
				.orderBy(episodeProgress.seasonNumber, episodeProgress.episodeNumber);

			return { episodes };
		},
		{
			query: t.Object({
				imdbId: t.String(),
			}),
			response: t.Object({
				episodes: t.Array(
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						seasonNumber: t.Number(),
						episodeNumber: t.Number(),
						isWatched: t.Boolean(),
						updatedAt: t.Date(),
					}),
				),
			}),
		},
	)
	// Get all progress for user (movies and TV shows)
	.get(
		"/all",
		async ({ request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				return {
					movies: [],
					episodes: [],
				};
			}

			const movies = await db
				.select()
				.from(movieProgress)
				.where(eq(movieProgress.userId, userId))
				.orderBy(movieProgress.updatedAt);

			const episodes = await db
				.select()
				.from(episodeProgress)
				.where(eq(episodeProgress.userId, userId))
				.orderBy(episodeProgress.updatedAt);

			return {
				movies,
				episodes,
			};
		},
		{
			response: t.Object({
				movies: t.Array(
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						isWatched: t.Boolean(),
						updatedAt: t.Date(),
					}),
				),
				episodes: t.Array(
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						seasonNumber: t.Number(),
						episodeNumber: t.Number(),
						isWatched: t.Boolean(),
						updatedAt: t.Date(),
					}),
				),
			}),
		},
	)
	// Mark all episodes for a TV show as watched/unwatched
	.post(
		"/mark-all-tv",
		async ({ body, request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				throw new Error("Unauthorized");
			}

			const { imdbId, episodes: episodesList, isWatched } = body;

			if (!episodesList || episodesList.length === 0) {
				throw new Error("No episodes provided");
			}

			// Mark all episodes in the list
			const results = await Promise.all(
				episodesList.map(async ({ seasonNumber, episodeNumber }) => {
					try {
						const existing = await db
							.select()
							.from(episodeProgress)
							.where(
								and(
									eq(episodeProgress.userId, userId),
									eq(episodeProgress.imdbId, imdbId),
									eq(episodeProgress.seasonNumber, seasonNumber),
									eq(episodeProgress.episodeNumber, episodeNumber),
								),
							)
							.limit(1);

						if (existing.length > 0) {
							const [updated] = await db
								.update(episodeProgress)
								.set({
									isWatched,
									updatedAt: new Date(),
								})
								.where(eq(episodeProgress.id, existing[0].id))
								.returning();

							return updated;
						} else {
							const [created] = await db
								.insert(episodeProgress)
								.values({
									userId,
									imdbId,
									seasonNumber,
									episodeNumber,
									isWatched,
								})
								.returning();

							return created;
						}
					} catch (error) {
						console.error(
							`Error updating episode S${seasonNumber}E${episodeNumber}:`,
							error,
						);
						throw error;
					}
				}),
			);

			return { progress: results };
		},
		{
			body: t.Object({
				imdbId: t.String(),
				episodes: t.Array(
					t.Object({
						seasonNumber: t.Number(),
						episodeNumber: t.Number(),
					}),
				),
				isWatched: t.Boolean(),
			}),
			response: t.Object({
				progress: t.Array(
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						seasonNumber: t.Number(),
						episodeNumber: t.Number(),
						isWatched: t.Boolean(),
						updatedAt: t.Date(),
					}),
				),
			}),
		},
	);
