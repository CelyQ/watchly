import { and, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { env } from "@/env";
import { auth } from "@/lib/auth";
import { ImdbClient } from "@/server/client/imdb";
import { db } from "@/server/db";
import {
	episodeProgress,
	movieProgress,
	tvShowProgress,
} from "@/server/db/schema";

export interface MovieProgress {
	id: number;
	userId: string;
	imdbId: string;
	isWatched: boolean;
	updatedAt: Date | string;
}

export interface EpisodeProgress {
	id: number;
	userId: string;
	imdbId: string;
	seasonNumber: number;
	episodeNumber: number;
	isWatched: boolean;
	updatedAt: Date | string;
}

export interface TVShowProgress {
	id: number;
	userId: string;
	imdbId: string;
	totalSeasons: number;
	episodesPerSeason: number[];
	lastWatchedSeason: number | null;
	lastWatchedEpisode: number | null;
	isFullyWatched: boolean;
	updatedAt: Date | string;
}

export async function getAllMovieProgress(): Promise<MovieProgress[]> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		return [];
	}

	const progress = await db
		.select()
		.from(movieProgress)
		.where(eq(movieProgress.userId, session.user.id))
		.orderBy(movieProgress.updatedAt);

	return progress;
}

export async function getMovieProgress(
	imdbId: string,
): Promise<MovieProgress | null> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		return null;
	}

	const progress = await db
		.select()
		.from(movieProgress)
		.where(
			and(
				eq(movieProgress.userId, session.user.id),
				eq(movieProgress.imdbId, imdbId),
			),
		)
		.limit(1);

	return progress[0] || null;
}

export async function updateMovieProgress(
	imdbId: string,
	data: {
		isWatched?: boolean;
	},
): Promise<MovieProgress> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		throw new Error("Unauthorized");
	}

	const existing = await db
		.select()
		.from(movieProgress)
		.where(
			and(
				eq(movieProgress.userId, session.user.id),
				eq(movieProgress.imdbId, imdbId),
			),
		)
		.limit(1);

	if (existing.length > 0) {
		const [updated] = await db
			.update(movieProgress)
			.set({
				...data,
				updatedAt: new Date(),
			})
			.where(eq(movieProgress.id, existing[0].id))
			.returning();

		return updated;
	} else {
		const [created] = await db
			.insert(movieProgress)
			.values({
				userId: session.user.id,
				imdbId,
				isWatched: data.isWatched ?? false,
			})
			.returning();

		return created;
	}
}

export async function getAllEpisodeProgress(): Promise<EpisodeProgress[]> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		return [];
	}

	const progress = await db
		.select()
		.from(episodeProgress)
		.where(eq(episodeProgress.userId, session.user.id))
		.orderBy(episodeProgress.updatedAt);

	return progress;
}

export async function getEpisodeProgress(
	imdbId: string,
	seasonNumber: number,
	episodeNumber: number,
): Promise<EpisodeProgress | null> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		return null;
	}

	const progress = await db
		.select()
		.from(episodeProgress)
		.where(
			and(
				eq(episodeProgress.userId, session.user.id),
				eq(episodeProgress.imdbId, imdbId),
				eq(episodeProgress.seasonNumber, seasonNumber),
				eq(episodeProgress.episodeNumber, episodeNumber),
			),
		)
		.limit(1);

	return progress[0] || null;
}

export async function updateEpisodeProgress(
	imdbId: string,
	seasonNumber: number,
	episodeNumber: number,
	data: {
		isWatched?: boolean;
	},
): Promise<EpisodeProgress> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		throw new Error("Unauthorized");
	}

	const existing = await db
		.select()
		.from(episodeProgress)
		.where(
			and(
				eq(episodeProgress.userId, session.user.id),
				eq(episodeProgress.imdbId, imdbId),
				eq(episodeProgress.seasonNumber, seasonNumber),
				eq(episodeProgress.episodeNumber, episodeNumber),
			),
		)
		.limit(1);

	let result: EpisodeProgress;
	if (existing.length > 0) {
		const [updated] = await db
			.update(episodeProgress)
			.set({
				...data,
				updatedAt: new Date(),
			})
			.where(eq(episodeProgress.id, existing[0].id))
			.returning();

		result = updated;
	} else {
		const [created] = await db
			.insert(episodeProgress)
			.values({
				userId: session.user.id,
				imdbId,
				seasonNumber,
				episodeNumber,
				isWatched: data.isWatched ?? false,
			})
			.returning();

		result = created;
	}

	// Sync TV show progress after updating episode
	await syncTVShowProgress(session.user.id, imdbId).catch((error) => {
		console.error("Error syncing TV show progress:", error);
		// Don't throw - episode update succeeded, sync can fail silently
	});

	return result;
}

// Helper function to fetch TV show structure from IMDB
async function fetchTVShowStructure(
	imdbId: string,
): Promise<{ totalSeasons: number; episodesPerSeason: number[] } | null> {
	try {
		const imdbClient = new ImdbClient(env.IMDB_API_KEY, env.IMDB_API_HOST);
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

// Helper function to get last watched episode (most recently updated)
async function getLastWatchedEpisode(
	userId: string,
	imdbId: string,
): Promise<{ season: number; episode: number } | null> {
	const sortedByDate = await db
		.select()
		.from(episodeProgress)
		.where(
			and(
				eq(episodeProgress.userId, userId),
				eq(episodeProgress.imdbId, imdbId),
				eq(episodeProgress.isWatched, true),
			),
		)
		.orderBy(desc(episodeProgress.updatedAt))
		.limit(1);

	if (sortedByDate.length === 0) {
		return null;
	}

	return {
		season: sortedByDate[0].seasonNumber,
		episode: sortedByDate[0].episodeNumber,
	};
}

// Initialize or update TV show progress
async function syncTVShowProgress(
	userId: string,
	imdbId: string,
): Promise<TVShowProgress | null> {
	// Check if tvShowProgress exists
	const existing = await db
		.select()
		.from(tvShowProgress)
		.where(
			and(eq(tvShowProgress.userId, userId), eq(tvShowProgress.imdbId, imdbId)),
		)
		.limit(1);

	// Fetch show structure (try to get fresh data, but use existing if fetch fails)
	const structure = await fetchTVShowStructure(imdbId).catch((error) => {
		console.error("Error fetching TV show structure:", error);
		return null;
	});

	// If we can't fetch structure and don't have existing data, we can't proceed
	if (!structure && existing.length === 0) {
		return null;
	}

	// Get last watched episode
	const lastWatched = await getLastWatchedEpisode(userId, imdbId);

	// Calculate if fully watched (only if we have structure)
	const isFullyWatched = structure
		? await calculateIsFullyWatched(
				userId,
				imdbId,
				structure.totalSeasons,
				structure.episodesPerSeason,
			)
		: existing[0]?.isFullyWatched || false;

	if (existing.length > 0) {
		// Update existing
		const [updated] = await db
			.update(tvShowProgress)
			.set({
				totalSeasons: structure?.totalSeasons ?? existing[0].totalSeasons,
				episodesPerSeason:
					structure?.episodesPerSeason ??
					(existing[0].episodesPerSeason as number[]),
				lastWatchedSeason: lastWatched?.season || null,
				lastWatchedEpisode: lastWatched?.episode || null,
				isFullyWatched,
				updatedAt: new Date(),
			})
			.where(eq(tvShowProgress.id, existing[0].id))
			.returning();

		return {
			...updated,
			episodesPerSeason: updated.episodesPerSeason as number[],
		};
	} else {
		// Create new (only if we have structure)
		if (!structure) {
			return null;
		}

		const [created] = await db
			.insert(tvShowProgress)
			.values({
				userId,
				imdbId,
				totalSeasons: structure.totalSeasons,
				episodesPerSeason: structure.episodesPerSeason,
				lastWatchedSeason: lastWatched?.season || null,
				lastWatchedEpisode: lastWatched?.episode || null,
				isFullyWatched,
			})
			.returning();

		return {
			...created,
			episodesPerSeason: created.episodesPerSeason as number[],
		};
	}
}

// Get all progress for a TV show (all episodes + summary)
export async function getTVShowProgress(imdbId: string): Promise<{
	episodes: EpisodeProgress[];
	tvShowProgress: TVShowProgress | null;
}> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		return { episodes: [], tvShowProgress: null };
	}

	const episodes = await db
		.select()
		.from(episodeProgress)
		.where(
			and(
				eq(episodeProgress.userId, session.user.id),
				eq(episodeProgress.imdbId, imdbId),
			),
		)
		.orderBy(episodeProgress.seasonNumber, episodeProgress.episodeNumber);

	// Get or sync TV show progress
	const tvShowProgressData = await db
		.select()
		.from(tvShowProgress)
		.where(
			and(
				eq(tvShowProgress.userId, session.user.id),
				eq(tvShowProgress.imdbId, imdbId),
			),
		)
		.limit(1);

	let tvShowProgressResult: TVShowProgress | null = null;
	if (tvShowProgressData.length > 0) {
		tvShowProgressResult = {
			...tvShowProgressData[0],
			episodesPerSeason: tvShowProgressData[0].episodesPerSeason as number[],
		};
	} else if (episodes.length > 0) {
		// Sync if we have episodes but no summary
		tvShowProgressResult = await syncTVShowProgress(session.user.id, imdbId);
	}

	return { episodes, tvShowProgress: tvShowProgressResult };
}

// Helper types and functions for fetching title details
export interface TitleDetails {
	titleText?: { text?: string };
	primaryImage?: { url?: string };
	releaseYear?: { year?: number } | number;
	year?: number;
}

async function fetchIMDB(url: string) {
	const { env } = await import("@/env");
	const response = await fetch(url, {
		method: "GET",
		headers: {
			"x-rapidapi-key": env.IMDB_API_KEY,
			"x-rapidapi-host": env.IMDB_API_HOST,
		},
	});

	if (!response.ok) {
		throw new Error(
			`IMDB API error: ${response.status} ${response.statusText}`,
		);
	}

	return response.json();
}

async function getTitleDetails(titleId: string): Promise<TitleDetails | null> {
	try {
		const { env } = await import("@/env");
		const url = new URL(`https://${env.IMDB_API_HOST}/api/title/get-details`);
		url.searchParams.set("tt", titleId);

		const responseData = await fetchIMDB(url.toString());

		// Handle nested structures
		let data: TitleDetails | undefined;

		if (responseData && typeof responseData === "object") {
			if (
				"data" in responseData &&
				responseData.data &&
				typeof responseData.data === "object" &&
				"title" in responseData.data
			) {
				data = responseData.data.title as TitleDetails;
			} else if (
				"title" in responseData &&
				responseData.title &&
				typeof responseData.title === "object"
			) {
				data = responseData.title as TitleDetails;
			} else if (
				"titleText" in responseData ||
				"primaryImage" in responseData
			) {
				data = responseData as TitleDetails;
			}
		}

		return data || null;
	} catch (error) {
		console.error("Error fetching title details:", error);
		return null;
	}
}

export interface ProgressMediaWithDetails {
	imdbId: string;
	mediaType: "movie" | "tv";
	isWatched: boolean;
	episodesWatchedCount?: number;
	updatedAt: string;
	title?: string;
	imageUrl?: string;
	year?: number;
}

// Get all progress with media details for display
export async function getProgressWithDetails(): Promise<
	ProgressMediaWithDetails[]
> {
	const movies = await getAllMovieProgress();
	const episodes = await getAllEpisodeProgress();

	// Collect unique IMDB IDs
	const imdbIds = new Set<string>();
	for (const movie of movies) {
		imdbIds.add(movie.imdbId);
	}
	for (const episode of episodes) {
		imdbIds.add(episode.imdbId);
	}

	// Fetch title details for all unique IDs
	const detailsMap = new Map<string, TitleDetails>();
	await Promise.all(
		Array.from(imdbIds).map(async (imdbId) => {
			const details = await getTitleDetails(imdbId);
			if (details) {
				detailsMap.set(imdbId, details);
			}
		}),
	);

	// Build result array
	const result: ProgressMediaWithDetails[] = [];

	// Add movies
	for (const movie of movies) {
		const details = detailsMap.get(movie.imdbId);
		const title = details?.titleText?.text || "Unknown";
		const imageUrl = details?.primaryImage?.url;
		const year =
			(typeof details?.releaseYear === "object" &&
			details?.releaseYear !== null &&
			"year" in details.releaseYear
				? details.releaseYear.year
				: undefined) ||
			details?.year ||
			(typeof details?.releaseYear === "number"
				? details.releaseYear
				: undefined);

		result.push({
			imdbId: movie.imdbId,
			mediaType: "movie",
			isWatched: movie.isWatched,
			updatedAt:
				movie.updatedAt instanceof Date
					? movie.updatedAt.toISOString()
					: String(movie.updatedAt),
			title,
			imageUrl,
			year,
		});
	}

	// Add TV shows (grouped by IMDB ID, count watched episodes)
	const tvShowsMap = new Map<string, ProgressMediaWithDetails>();
	for (const episode of episodes) {
		if (!episode.isWatched) continue; // Only count watched episodes

		const existing = tvShowsMap.get(episode.imdbId);
		const details = detailsMap.get(episode.imdbId);
		const title = details?.titleText?.text || "Unknown";
		const imageUrl = details?.primaryImage?.url;
		const year =
			(typeof details?.releaseYear === "object" &&
			details?.releaseYear !== null &&
			"year" in details.releaseYear
				? details.releaseYear.year
				: undefined) ||
			details?.year ||
			(typeof details?.releaseYear === "number"
				? details.releaseYear
				: undefined);

		if (existing) {
			existing.episodesWatchedCount = (existing.episodesWatchedCount || 0) + 1;
			// Use the most recent updatedAt
			const episodeUpdatedAt =
				episode.updatedAt instanceof Date
					? episode.updatedAt.toISOString()
					: String(episode.updatedAt);
			if (episodeUpdatedAt > existing.updatedAt) {
				existing.updatedAt = episodeUpdatedAt;
			}
		} else {
			tvShowsMap.set(episode.imdbId, {
				imdbId: episode.imdbId,
				mediaType: "tv",
				isWatched: false, // TV shows don't have a simple watched status
				episodesWatchedCount: 1,
				updatedAt:
					episode.updatedAt instanceof Date
						? episode.updatedAt.toISOString()
						: String(episode.updatedAt),
				title,
				imageUrl,
				year,
			});
		}
	}

	result.push(...Array.from(tvShowsMap.values()));

	// Sort by updatedAt (most recent first)
	result.sort((a, b) => {
		const dateA = new Date(a.updatedAt).getTime();
		const dateB = new Date(b.updatedAt).getTime();
		return dateB - dateA;
	});

	return result;
}
