import { auth } from "@/lib/auth";
import { db } from "@/server/db";
import {
    episodeProgress,
    movieProgress,
} from "@/server/db/schema";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";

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

export async function getMovieProgressForUser(): Promise<MovieProgress[]> {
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

export async function getEpisodeProgressForUser(): Promise<EpisodeProgress[]> {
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

	if (existing.length > 0) {
		const [updated] = await db
			.update(episodeProgress)
			.set({
				...data,
				updatedAt: new Date(),
			})
			.where(eq(episodeProgress.id, existing[0].id))
			.returning();

		return updated;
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

		return created;
	}
}

// Get all progress for a TV show (all episodes)
export async function getTVShowProgress(
	imdbId: string,
): Promise<{
	episodes: EpisodeProgress[];
}> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		return { episodes: [] };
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

	return { episodes };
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

async function getTitleDetails(
	titleId: string,
): Promise<TitleDetails | null> {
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
	const movies = await getMovieProgressForUser();
	const episodes = await getEpisodeProgressForUser();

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

