import { and, desc, eq, inArray } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { env } from "@/env";
import { auth } from "@/lib/auth";
import { ImdbClient } from "@/server/client/imdb";
import { db } from "@/server/db";
import {
	episodeProgress,
	media,
	movieProgress,
	tvShowProgress,
} from "@/server/db/schema";

// Helper function to upsert media metadata
async function upsertMedia(
	imdbId: string,
	title: string,
	posterUrl: string,
): Promise<void> {
	try {
		// Use ON CONFLICT DO UPDATE for upsert
		await db
			.insert(media)
			.values({
				imdbId,
				title,
				posterUrl,
				updatedAt: new Date(),
			})
			.onConflictDoUpdate({
				target: media.imdbId,
				set: {
					title,
					posterUrl,
					updatedAt: new Date(),
				},
			});
	} catch (error) {
		console.error("Error upserting media:", error);
		// Don't throw - allow operation to continue even if media upsert fails
	}
}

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

const imdbClient = new ImdbClient(env.IMDB_API_KEY, env.IMDB_API_HOST);

// Helper function to fetch TV show structure from IMDB
async function fetchTVShowStructure(
	imdbId: string,
): Promise<{ totalSeasons: number; episodesPerSeason: number[] } | null> {
	try {
		const seasonsData = await imdbClient.getTitleSeasons({ tt: imdbId });

		if (
			!seasonsData?.title?.episodes?.displayableSeasons?.edges ||
			seasonsData.title.episodes.displayableSeasons.edges.length === 0
		) {
			return null;
		}

		const seasons = seasonsData.title.episodes.displayableSeasons.edges;
		const totalSeasons = seasons.length;
		const episodesPerSeason: number[] = [];

		// Fetch episode count for each season
		for (const seasonEdge of seasons) {
			const seasonNumber = seasonEdge.node?.season
				? parseInt(seasonEdge.node.season, 10)
				: 1;

			try {
				const episodesData = await imdbClient.getTitleEpisodes({
					tt: imdbId,
					seasonNumber,
				});

				const episodeCount =
					episodesData?.title?.episodes?.episodes?.edges?.length || 0;
				episodesPerSeason.push(episodeCount);
			} catch (error) {
				console.error(
					`Error fetching episodes for season ${seasonNumber}:`,
					error,
				);
				episodesPerSeason.push(0);
			}
		}

		return { totalSeasons, episodesPerSeason };
	} catch (error) {
		console.error("Error fetching TV show structure:", error);
		return null;
	}
}

// Helper function to get last watched episode
// Orders by season and episode number (descending) to ensure deterministic results
// when multiple episodes are updated in parallel with the same timestamp
async function getLastWatchedEpisode(
	userId: string,
	imdbId: string,
): Promise<{ season: number; episode: number } | null> {
	const sortedEpisodes = await db
		.select()
		.from(episodeProgress)
		.where(
			and(
				eq(episodeProgress.userId, userId),
				eq(episodeProgress.imdbId, imdbId),
				eq(episodeProgress.isWatched, true),
			),
		)
		.orderBy(
			desc(episodeProgress.seasonNumber),
			desc(episodeProgress.episodeNumber),
		)
		.limit(1);

	if (sortedEpisodes.length === 0) {
		return null;
	}

	return {
		season: sortedEpisodes[0].seasonNumber,
		episode: sortedEpisodes[0].episodeNumber,
	};
}

// Helper function to calculate if TV show is fully watched
async function calculateIsFullyWatched(
	userId: string,
	imdbId: string,
	totalSeasons: number,
	episodesPerSeason: number[],
): Promise<boolean> {
	// Get all watched episodes
	const watchedEpisodes = await db
		.select()
		.from(episodeProgress)
		.where(
			and(
				eq(episodeProgress.userId, userId),
				eq(episodeProgress.imdbId, imdbId),
				eq(episodeProgress.isWatched, true),
			),
		);

	// Count watched episodes per season
	const watchedCounts = new Map<string, number>();
	for (const ep of watchedEpisodes) {
		const key = `${ep.seasonNumber}-${ep.episodeNumber}`;
		watchedCounts.set(key, (watchedCounts.get(key) || 0) + 1);
	}

	// Check if all episodes are watched
	for (let season = 1; season <= totalSeasons; season++) {
		const expectedEpisodes = episodesPerSeason[season - 1] || 0;
		let watchedInSeason = 0;

		for (let episode = 1; episode <= expectedEpisodes; episode++) {
			const key = `${season}-${episode}`;
			if (watchedCounts.has(key)) {
				watchedInSeason++;
			}
		}

		if (watchedInSeason !== expectedEpisodes) {
			return false;
		}
	}

	return true;
}

// Sync TV show progress
async function syncTVShowProgress(
	userId: string,
	imdbId: string,
): Promise<void> {
	try {
		// Fetch show structure
		const structure = await fetchTVShowStructure(imdbId);
		if (!structure) {
			return;
		}

		// Get last watched episode
		const lastWatched = await getLastWatchedEpisode(userId, imdbId);

		// Calculate if fully watched
		const isFullyWatched = await calculateIsFullyWatched(
			userId,
			imdbId,
			structure.totalSeasons,
			structure.episodesPerSeason,
		);

		// Check if tvShowProgress exists
		const existing = await db
			.select()
			.from(tvShowProgress)
			.where(
				and(
					eq(tvShowProgress.userId, userId),
					eq(tvShowProgress.imdbId, imdbId),
				),
			)
			.limit(1);

		if (existing.length > 0) {
			// Update existing
			await db
				.update(tvShowProgress)
				.set({
					totalSeasons: structure.totalSeasons,
					episodesPerSeason: structure.episodesPerSeason,
					lastWatchedSeason: lastWatched?.season || null,
					lastWatchedEpisode: lastWatched?.episode || null,
					isFullyWatched,
					updatedAt: new Date(),
				})
				.where(eq(tvShowProgress.id, existing[0].id));
		} else {
			// Create new
			await db.insert(tvShowProgress).values({
				userId,
				imdbId,
				totalSeasons: structure.totalSeasons,
				episodesPerSeason: structure.episodesPerSeason,
				lastWatchedSeason: lastWatched?.season || null,
				lastWatchedEpisode: lastWatched?.episode || null,
				isFullyWatched,
			});
		}
	} catch (error) {
		console.error("Error syncing TV show progress:", error);
		// Don't throw - allow operation to continue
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
	// Update movie progress (upsert)
	.put(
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

			const { imdbId, isWatched, title, posterUrl } = body;

			// Upsert media metadata if provided
			if (title && posterUrl) {
				await upsertMedia(imdbId, title, posterUrl);
			}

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
				title: t.Optional(t.String()),
				posterUrl: t.Optional(t.String()),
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
	// Update episode progress (upsert)
	.put(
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

			const { imdbId, seasonNumber, episodeNumber, isWatched, title, posterUrl } = body;

			// Upsert media metadata if provided
			if (title && posterUrl) {
				await upsertMedia(imdbId, title, posterUrl);
			}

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

			let result: {
				id: number;
				userId: string;
				imdbId: string;
				seasonNumber: number;
				episodeNumber: number;
				isWatched: boolean;
				updatedAt: Date;
			} | null = null;

			if (existing.length > 0) {
				const [updated] = await db
					.update(episodeProgress)
					.set({
						isWatched: isWatched ?? existing[0].isWatched,
						updatedAt: new Date(),
					})
					.where(eq(episodeProgress.id, existing[0].id))
					.returning();

				result = updated;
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

				result = created;
			}

			// Sync TV show progress after updating episode
			await syncTVShowProgress(userId, imdbId);

			return { progress: result };
		},
		{
			body: t.Object({
				imdbId: t.String(),
				seasonNumber: t.Number(),
				episodeNumber: t.Number(),
				isWatched: t.Optional(t.Boolean()),
				title: t.Optional(t.String()),
				posterUrl: t.Optional(t.String()),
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
	// Get all TV show progress (episodes + summary)
	.get(
		"/tv",
		async ({ query, request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				return { episodes: [], tvShowProgress: null };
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

			// Get TV show progress summary
			const tvShowProgressData = await db
				.select()
				.from(tvShowProgress)
				.where(
					and(
						eq(tvShowProgress.userId, userId),
						eq(tvShowProgress.imdbId, imdbId),
					),
				)
				.limit(1);

			let tvShowProgressResult = null;
			if (tvShowProgressData.length > 0) {
				tvShowProgressResult = {
					...tvShowProgressData[0],
					episodesPerSeason: tvShowProgressData[0]
						.episodesPerSeason as number[],
				};
			} else if (episodes.length > 0) {
				// Sync if we have episodes but no summary
				await syncTVShowProgress(userId, imdbId);
				const synced = await db
					.select()
					.from(tvShowProgress)
					.where(
						and(
							eq(tvShowProgress.userId, userId),
							eq(tvShowProgress.imdbId, imdbId),
						),
					)
					.limit(1);
				if (synced.length > 0) {
					tvShowProgressResult = {
						...synced[0],
						episodesPerSeason: synced[0].episodesPerSeason as number[],
					};
				}
			}

			return { episodes, tvShowProgress: tvShowProgressResult };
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
				tvShowProgress: t.Union([
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						totalSeasons: t.Number(),
						episodesPerSeason: t.Array(t.Number()),
						lastWatchedSeason: t.Union([t.Number(), t.Null()]),
						lastWatchedEpisode: t.Union([t.Number(), t.Null()]),
						isFullyWatched: t.Boolean(),
						updatedAt: t.Date(),
					}),
					t.Null(),
				]),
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
					tvShows: [],
				};
			}

			// Fetch movies with media metadata using LEFT JOIN
			const moviesWithMedia = await db
				.select({
					id: movieProgress.id,
					userId: movieProgress.userId,
					imdbId: movieProgress.imdbId,
					isWatched: movieProgress.isWatched,
					updatedAt: movieProgress.updatedAt,
					title: media.title,
					posterUrl: media.posterUrl,
				})
				.from(movieProgress)
				.leftJoin(media, eq(movieProgress.imdbId, media.imdbId))
				.where(eq(movieProgress.userId, userId))
				.orderBy(desc(movieProgress.updatedAt));

			const episodesProgress = await db
				.select()
				.from(episodeProgress)
				.where(eq(episodeProgress.userId, userId))
				.orderBy(desc(episodeProgress.updatedAt));

			// Get TV show progress summaries
			const tvShowsProgress = await db
				.select()
				.from(tvShowProgress)
				.where(eq(tvShowProgress.userId, userId))
				.orderBy(desc(tvShowProgress.updatedAt));

			// Get unique TV show IMDB IDs and fetch their media metadata
			const tvShowImdbIds = [
				...new Set(episodesProgress.map((ep) => ep.imdbId)),
			];

			// Fetch media metadata for all TV shows in one query using inArray
			const tvShowMediaRecords =
				tvShowImdbIds.length > 0
					? await db
							.select()
							.from(media)
							.where(inArray(media.imdbId, tvShowImdbIds))
					: [];

			// Create a map of imdbId -> media for quick lookup
			const mediaMap = new Map<string, { title: string; posterUrl: string }>();
			for (const m of tvShowMediaRecords) {
				mediaMap.set(m.imdbId, { title: m.title, posterUrl: m.posterUrl });
			}

			// Build TV shows with details from media table
			const tvShowsWithDetails = tvShowImdbIds.map((imdbId) => {
				const showProgress = tvShowsProgress.find((p) => p.imdbId === imdbId);
				const episodes = episodesProgress.filter((ep) => ep.imdbId === imdbId);
				const mediaRecord = mediaMap.get(imdbId);

				// Calculate watched/total episodes
				const watchedEpisodes = episodes.filter((ep) => ep.isWatched).length;
				const totalEpisodes = showProgress?.episodesPerSeason
					? (showProgress.episodesPerSeason as number[]).reduce(
							(sum, count) => sum + count,
							0,
						)
					: episodes.length;

				return {
					imdbId,
					title: mediaRecord?.title || null,
					posterUrl: mediaRecord?.posterUrl || null,
					watchedEpisodes,
					totalEpisodes,
					totalSeasons: showProgress?.totalSeasons || null,
					lastWatchedSeason: showProgress?.lastWatchedSeason || null,
					lastWatchedEpisode: showProgress?.lastWatchedEpisode || null,
					isFullyWatched: showProgress?.isFullyWatched || false,
					updatedAt: showProgress?.updatedAt || episodes[0]?.updatedAt,
				};
			});

			return {
				movies: moviesWithMedia,
				tvShows: tvShowsWithDetails,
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
						title: t.Union([t.String(), t.Null()]),
						posterUrl: t.Union([t.String(), t.Null()]),
					}),
				),
				tvShows: t.Array(
					t.Object({
						imdbId: t.String(),
						title: t.Union([t.String(), t.Null()]),
						posterUrl: t.Union([t.String(), t.Null()]),
						watchedEpisodes: t.Number(),
						totalEpisodes: t.Number(),
						totalSeasons: t.Union([t.Number(), t.Null()]),
						lastWatchedSeason: t.Union([t.Number(), t.Null()]),
						lastWatchedEpisode: t.Union([t.Number(), t.Null()]),
						isFullyWatched: t.Boolean(),
						updatedAt: t.Optional(t.Date()),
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

			const { imdbId, episodes: episodesList, isWatched, title, posterUrl } = body;

			if (!episodesList || episodesList.length === 0) {
				throw new Error("No episodes provided");
			}

			// Upsert media metadata if provided
			if (title && posterUrl) {
				await upsertMedia(imdbId, title, posterUrl);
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

			// Sync TV show progress after marking all episodes
			await syncTVShowProgress(userId, imdbId);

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
				title: t.Optional(t.String()),
				posterUrl: t.Optional(t.String()),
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
