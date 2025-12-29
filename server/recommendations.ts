import { redis } from "bun";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { env } from "@/env";
import { auth } from "@/lib/auth";
import { ImdbClient } from "@/server/client/imdb";
import { db } from "@/server/db";
import {
	episodeProgress,
	likes,
	movieProgress,
	notInterested,
} from "@/server/db/schema";

const imdbClient = new ImdbClient(env.IMDB_API_KEY, env.IMDB_API_HOST);

// Weight constants for building taste profile
const WEIGHT_LIKED = 2;
const WEIGHT_WATCHED = 1;
const WEIGHT_NOT_INTERESTED = -3;

interface GenreInfo {
	genreId: string;
	text: string;
}

interface KeywordInfo {
	text: string;
}

interface LikedTitleData {
	imdbId: string;
	title: string;
	genres: GenreInfo[];
	keywords: KeywordInfo[];
}

interface TasteProfile {
	genres: Map<string, { weight: number; text: string }>;
	keywords: Map<string, number>;
	excludedImdbIds: Set<string>;
	likedTitlesData: LikedTitleData[]; // Pre-fetched data for liked titles
	topGenres: Array<{ genreId: string; text: string; weight: number }>;
}

// Cache TTL - 1 month for genre/keyword data
const CACHE_TTL = 60 * 60 * 24 * 30;

// Cache TTL for recommendations - 24 hours
const RECOMMENDATIONS_CACHE_TTL = 60 * 60 * 24;

// Helper to get recommendations cache key for a user
function getRecommendationsCacheKey(userId: string, limit: number): string {
	return `recommendations:${userId}:${limit}`;
}

// Invalidate user's recommendations cache
async function invalidateRecommendationsCache(userId: string): Promise<void> {
	// Delete all possible limit variants
	const keys = [10, 20, 50].map((limit) =>
		getRecommendationsCacheKey(userId, limit),
	);
	await Promise.all(keys.map((key) => redis.del(key)));
}

async function getGenresForTitle(tt: string): Promise<GenreInfo[]> {
	const cacheKey = `imdb:genres:${tt}`;
	const cached = await redis.get(cacheKey);

	if (cached) {
		return JSON.parse(cached);
	}

	try {
		const result = await imdbClient.getGenres({ tt });
		const genres =
			result.title.titleGenres?.genres?.map((g) => ({
				genreId: g.genre.genreId,
				text: g.genre.text,
			})) || [];

		await redis.set(cacheKey, JSON.stringify(genres));
		await redis.expire(cacheKey, CACHE_TTL);

		return genres;
	} catch (error) {
		console.error(`Error fetching genres for ${tt}:`, error);
		return [];
	}
}

async function getKeywordsForTitle(tt: string): Promise<KeywordInfo[]> {
	const cacheKey = `imdb:keywords:${tt}`;
	const cached = await redis.get(cacheKey);

	if (cached) {
		return JSON.parse(cached);
	}

	try {
		const result = await imdbClient.getKeywords({ tt });
		const keywords: KeywordInfo[] = [];

		for (const category of result.title.keywordItemCategories || []) {
			for (const edge of category.keywords.edges) {
				keywords.push({ text: edge.node.keyword.text.text });
			}
		}

		const limitedKeywords = keywords.slice(0, 20);

		await redis.set(cacheKey, JSON.stringify(limitedKeywords));
		await redis.expire(cacheKey, CACHE_TTL);

		return limitedKeywords;
	} catch (error) {
		console.error(`Error fetching keywords for ${tt}:`, error);
		return [];
	}
}

async function getTitleName(tt: string): Promise<string> {
	const cacheKey = `imdb:title:details:${tt}`;
	const cached = await redis.get(cacheKey);

	if (cached) {
		const data = JSON.parse(cached);
		return data.title?.titleText?.text || "Unknown";
	}

	try {
		const result = await imdbClient.getTitleDetails({ tt });
		return result.title?.titleText?.text || "Unknown";
	} catch {
		return "Unknown";
	}
}

// Batch fetch genres, keywords, and title for multiple IDs in parallel
async function batchFetchTitleData(
	imdbIds: string[],
): Promise<
	Map<string, { genres: GenreInfo[]; keywords: KeywordInfo[]; title: string }>
> {
	const results = await Promise.all(
		imdbIds.map(async (id) => {
			const [genres, keywords, title] = await Promise.all([
				getGenresForTitle(id),
				getKeywordsForTitle(id),
				getTitleName(id),
			]);
			return { id, genres, keywords, title };
		}),
	);

	const map = new Map<
		string,
		{ genres: GenreInfo[]; keywords: KeywordInfo[]; title: string }
	>();
	for (const r of results) {
		map.set(r.id, { genres: r.genres, keywords: r.keywords, title: r.title });
	}
	return map;
}

// Batch fetch just genres and keywords for multiple IDs
async function batchFetchGenresAndKeywords(
	imdbIds: string[],
): Promise<Map<string, { genres: GenreInfo[]; keywords: KeywordInfo[] }>> {
	const results = await Promise.all(
		imdbIds.map(async (id) => {
			const [genres, keywords] = await Promise.all([
				getGenresForTitle(id),
				getKeywordsForTitle(id),
			]);
			return { id, genres, keywords };
		}),
	);

	const map = new Map<
		string,
		{ genres: GenreInfo[]; keywords: KeywordInfo[] }
	>();
	for (const r of results) {
		map.set(r.id, { genres: r.genres, keywords: r.keywords });
	}
	return map;
}

export async function buildUserTasteProfile(): Promise<TasteProfile | null> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		return null;
	}

	const userId = session.user.id;

	// Fetch all user data in parallel
	const [userLikes, watchedMovies, watchedEpisodes, notInterestedItems] =
		await Promise.all([
			db.select().from(likes).where(eq(likes.userId, userId)),
			db
				.select()
				.from(movieProgress)
				.where(
					and(
						eq(movieProgress.userId, userId),
						eq(movieProgress.isWatched, true),
					),
				),
			db
				.select()
				.from(episodeProgress)
				.where(
					and(
						eq(episodeProgress.userId, userId),
						eq(episodeProgress.isWatched, true),
					),
				),
			db.select().from(notInterested).where(eq(notInterested.userId, userId)),
		]);

	// Collect unique IDs
	const watchedTvShowIds = new Set<string>();
	for (const ep of watchedEpisodes) {
		watchedTvShowIds.add(ep.imdbId);
	}

	const likedIds = new Set(userLikes.map((l) => l.imdbId));
	const watchedMovieIds = new Set(watchedMovies.map((m) => m.imdbId));
	const notInterestedIds = new Set(notInterestedItems.map((n) => n.imdbId));

	const excludedImdbIds = new Set([
		...watchedMovieIds,
		...watchedTvShowIds,
		...likedIds,
		...notInterestedIds,
	]);

	// Collect all unique IDs that need data fetching
	const allIdsToFetch = new Set<string>();
	for (const l of userLikes) allIdsToFetch.add(l.imdbId);
	for (const m of watchedMovies) {
		if (!likedIds.has(m.imdbId)) allIdsToFetch.add(m.imdbId);
	}
	for (const tvId of watchedTvShowIds) {
		if (!likedIds.has(tvId)) allIdsToFetch.add(tvId);
	}
	for (const n of notInterestedItems) allIdsToFetch.add(n.imdbId);

	// Batch fetch all data in parallel
	const allTitleData = await batchFetchTitleData([...allIdsToFetch]);

	const genres = new Map<string, { weight: number; text: string }>();
	const keywords = new Map<string, number>();
	const likedTitlesData: LikedTitleData[] = [];

	// Helper to add genre weights
	const addGenreWeight = (titleGenres: GenreInfo[], weight: number) => {
		for (const genre of titleGenres) {
			const current = genres.get(genre.genreId) || {
				weight: 0,
				text: genre.text,
			};
			genres.set(genre.genreId, {
				weight: current.weight + weight,
				text: genre.text,
			});
		}
	};

	// Helper to add keyword weights
	const addKeywordWeight = (titleKeywords: KeywordInfo[], weight: number) => {
		for (const keyword of titleKeywords) {
			const current = keywords.get(keyword.text.toLowerCase()) || 0;
			keywords.set(keyword.text.toLowerCase(), current + weight);
		}
	};

	// Process liked items
	for (const like of userLikes) {
		const data = allTitleData.get(like.imdbId);
		if (!data) continue;

		likedTitlesData.push({
			imdbId: like.imdbId,
			title: data.title,
			genres: data.genres,
			keywords: data.keywords,
		});

		addGenreWeight(data.genres, WEIGHT_LIKED);
		addKeywordWeight(data.keywords, WEIGHT_LIKED);
	}

	// Process watched movies (excluding liked)
	for (const movie of watchedMovies) {
		if (likedIds.has(movie.imdbId)) continue;
		const data = allTitleData.get(movie.imdbId);
		if (!data) continue;

		addGenreWeight(data.genres, WEIGHT_WATCHED);
		addKeywordWeight(data.keywords, WEIGHT_WATCHED);
	}

	// Process watched TV shows (excluding liked)
	for (const tvShowId of watchedTvShowIds) {
		if (likedIds.has(tvShowId)) continue;
		const data = allTitleData.get(tvShowId);
		if (!data) continue;

		addGenreWeight(data.genres, WEIGHT_WATCHED);
		addKeywordWeight(data.keywords, WEIGHT_WATCHED);
	}

	// Process not interested items
	for (const item of notInterestedItems) {
		const data = allTitleData.get(item.imdbId);
		if (!data) continue;

		addGenreWeight(data.genres, WEIGHT_NOT_INTERESTED);
		addKeywordWeight(data.keywords, WEIGHT_NOT_INTERESTED);
	}

	// Calculate top genres
	const topGenres = [...genres.entries()]
		.filter(([_, data]) => data.weight > 0)
		.map(([genreId, data]) => ({
			genreId,
			text: data.text,
			weight: data.weight,
		}))
		.sort((a, b) => b.weight - a.weight)
		.slice(0, 5);

	return {
		genres,
		keywords,
		excludedImdbIds,
		likedTitlesData,
		topGenres,
	};
}

export interface RecommendedTitle {
	id: string;
	titleText: { text: string };
	primaryImage: { url: string } | null;
	releaseYear: { year: number } | null;
	titleType: { id: string; isSeries: boolean };
	score: number;
	matchedGenres: string[];
	matchedKeywords: string[];
	reason: string;
}

export interface RecommendationSection {
	type: "because_you_liked" | "top_genres" | "trending";
	title: string;
	subtitle: string;
	recommendations: RecommendedTitle[];
}

export interface RecommendationsResponse {
	sections: RecommendationSection[];
	topGenres: string[];
	hasProfile: boolean;
}

// Find best matching liked title using pre-fetched data (no API calls)
function findBestMatchingLikedTitleSync(
	candidateGenres: GenreInfo[],
	candidateKeywords: KeywordInfo[],
	likedTitlesData: LikedTitleData[],
): string {
	if (likedTitlesData.length === 0) return "";

	let bestMatchTitle = likedTitlesData[0].title;
	let bestMatchScore = 0;

	for (const likedTitle of likedTitlesData) {
		let matchScore = 0;

		for (const cg of candidateGenres) {
			if (likedTitle.genres.some((lg) => lg.genreId === cg.genreId)) {
				matchScore += 2;
			}
		}

		for (const ck of candidateKeywords) {
			if (
				likedTitle.keywords.some(
					(lk) => lk.text.toLowerCase() === ck.text.toLowerCase(),
				)
			) {
				matchScore += 1;
			}
		}

		if (matchScore > bestMatchScore) {
			bestMatchScore = matchScore;
			bestMatchTitle = likedTitle.title;
		}
	}

	return bestMatchTitle;
}

export async function getRecommendations(
	limit = 20,
): Promise<RecommendationsResponse> {
	// Get session for cache key
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	const userId = session?.user?.id;

	// Check cache first (only for logged-in users)
	if (userId) {
		const cacheKey = getRecommendationsCacheKey(userId, limit);
		const cached = await redis.get(cacheKey);
		if (cached) {
			return JSON.parse(cached);
		}
	}

	const profile = await buildUserTasteProfile();

	if (!profile || (profile.genres.size === 0 && profile.keywords.size === 0)) {
		return { sections: [], topGenres: [], hasProfile: false };
	}

	// Fetch candidates in parallel
	const [popularMovies, popularTv] = await Promise.all([
		imdbClient.getMostPopular({ limit: 50, mediaType: "movie" }),
		imdbClient.getMostPopular({ limit: 50, mediaType: "tv" }),
	]);

	const candidates = [
		...popularMovies.topMeterTitles.edges.map((e) => ({
			...e.node,
			mediaType: "movie" as const,
		})),
		...popularTv.topMeterTitles.edges.map((e) => ({
			...e.node,
			mediaType: "tv" as const,
		})),
	];

	// Filter out excluded items
	const filteredCandidates = candidates.filter(
		(c) => !profile.excludedImdbIds.has(c.id),
	);

	// Batch fetch genres/keywords for ALL candidates in parallel
	const candidateIds = filteredCandidates.map((c) => c.id);
	const candidateData = await batchFetchGenresAndKeywords(candidateIds);

	// Score all candidates (no async calls needed now!)
	const scoredCandidates: Array<{
		candidate: (typeof candidates)[0];
		score: number;
		matchedGenres: string[];
		matchedKeywords: string[];
		genres: GenreInfo[];
		keywords: KeywordInfo[];
	}> = [];

	for (const candidate of filteredCandidates) {
		const data = candidateData.get(candidate.id);
		if (!data) continue;

		let score = 0;
		const matchedGenres: string[] = [];
		const matchedKeywords: string[] = [];

		for (const genre of data.genres) {
			const genreData = profile.genres.get(genre.genreId);
			if (genreData && genreData.weight > 0) {
				score += genreData.weight;
				matchedGenres.push(genre.text);
			}
		}

		for (const keyword of data.keywords) {
			const weight = profile.keywords.get(keyword.text.toLowerCase()) || 0;
			if (weight > 0) {
				score += weight * 0.5;
				matchedKeywords.push(keyword.text);
			}
		}

		if (score > 0) {
			scoredCandidates.push({
				candidate,
				score,
				matchedGenres: [...new Set(matchedGenres)].slice(0, 3),
				matchedKeywords: [...new Set(matchedKeywords)].slice(0, 3),
				genres: data.genres,
				keywords: data.keywords,
			});
		}
	}

	// Sort by score
	scoredCandidates.sort((a, b) => b.score - a.score);

	const sections: RecommendationSection[] = [];
	const usedIds = new Set<string>();

	// 1. "Because you liked X" section
	if (profile.likedTitlesData.length > 0) {
		const becauseYouLikedRecs: RecommendedTitle[] = [];
		const primaryLikedTitle = profile.likedTitlesData[0].title;

		for (const sc of scoredCandidates) {
			if (usedIds.has(sc.candidate.id)) continue;
			if (becauseYouLikedRecs.length >= limit) break;

			// Use sync version - no API calls needed!
			const bestMatch = findBestMatchingLikedTitleSync(
				sc.genres,
				sc.keywords,
				profile.likedTitlesData,
			);

			becauseYouLikedRecs.push({
				id: sc.candidate.id,
				titleText: sc.candidate.titleText,
				primaryImage: sc.candidate.primaryImage || null,
				releaseYear: sc.candidate.releaseYear || null,
				titleType: {
					id: sc.candidate.titleType.id,
					isSeries: sc.candidate.titleType.isSeries,
				},
				score: sc.score,
				matchedGenres: sc.matchedGenres,
				matchedKeywords: sc.matchedKeywords,
				reason: `Because you liked ${bestMatch}`,
			});
			usedIds.add(sc.candidate.id);
		}

		if (becauseYouLikedRecs.length > 0) {
			sections.push({
				type: "because_you_liked",
				title: "Because You Liked",
				subtitle: primaryLikedTitle,
				recommendations: becauseYouLikedRecs,
			});
		}
	}

	// 2. "Your top genres" section
	if (profile.topGenres.length > 0) {
		const topGenreIds = new Set(profile.topGenres.map((g) => g.genreId));
		const topGenreNames = profile.topGenres.slice(0, 3).map((g) => g.text);

		const topGenreRecs: RecommendedTitle[] = [];

		const genreMatchedCandidates = scoredCandidates
			.filter((sc) => !usedIds.has(sc.candidate.id))
			.filter((sc) => {
				const matchCount = sc.genres.filter((g) =>
					topGenreIds.has(g.genreId),
				).length;
				return matchCount >= 2;
			})
			.slice(0, limit);

		for (const sc of genreMatchedCandidates) {
			topGenreRecs.push({
				id: sc.candidate.id,
				titleText: sc.candidate.titleText,
				primaryImage: sc.candidate.primaryImage || null,
				releaseYear: sc.candidate.releaseYear || null,
				titleType: {
					id: sc.candidate.titleType.id,
					isSeries: sc.candidate.titleType.isSeries,
				},
				score: sc.score,
				matchedGenres: sc.matchedGenres,
				matchedKeywords: sc.matchedKeywords,
				reason: sc.matchedGenres.slice(0, 2).join(" • "),
			});
			usedIds.add(sc.candidate.id);
		}

		if (topGenreRecs.length > 0) {
			sections.push({
				type: "top_genres",
				title: "Your Top Genres",
				subtitle: topGenreNames.join(" • "),
				recommendations: topGenreRecs,
			});
		}
	}

	// 3. "Trending picks for you" section
	const trendingRecs: RecommendedTitle[] = [];

	const trendingCandidates = scoredCandidates
		.filter((sc) => !usedIds.has(sc.candidate.id))
		.filter((sc) => sc.candidate.meterRanking?.currentRank <= 30)
		.slice(0, limit);

	for (const sc of trendingCandidates) {
		trendingRecs.push({
			id: sc.candidate.id,
			titleText: sc.candidate.titleText,
			primaryImage: sc.candidate.primaryImage || null,
			releaseYear: sc.candidate.releaseYear || null,
			titleType: {
				id: sc.candidate.titleType.id,
				isSeries: sc.candidate.titleType.isSeries,
			},
			score: sc.score,
			matchedGenres: sc.matchedGenres,
			matchedKeywords: sc.matchedKeywords,
			reason: `#${sc.candidate.meterRanking?.currentRank} Trending`,
		});
		usedIds.add(sc.candidate.id);
	}

	if (trendingRecs.length > 0) {
		sections.push({
			type: "trending",
			title: "Trending Picks For You",
			subtitle: "Popular now, matching your taste",
			recommendations: trendingRecs,
		});
	}

	const response: RecommendationsResponse = {
		sections,
		topGenres: profile.topGenres.map((g) => g.text),
		hasProfile: true,
	};

	// Cache the result for 24 hours (only for logged-in users)
	if (userId) {
		const cacheKey = getRecommendationsCacheKey(userId, limit);
		await redis.set(cacheKey, JSON.stringify(response));
		await redis.expire(cacheKey, RECOMMENDATIONS_CACHE_TTL);
	}

	return response;
}

// Mark a title as "not interested"
export async function markNotInterested(
	imdbId: string,
	mediaType: "movie" | "tv",
): Promise<{ success: boolean }> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		throw new Error("Unauthorized");
	}

	const existing = await db
		.select()
		.from(notInterested)
		.where(
			and(
				eq(notInterested.userId, session.user.id),
				eq(notInterested.imdbId, imdbId),
			),
		)
		.limit(1);

	if (existing.length > 0) {
		return { success: true };
	}

	await db.insert(notInterested).values({
		userId: session.user.id,
		imdbId,
		mediaType,
	});

	// Invalidate recommendations cache so user doesn't see this item again
	await invalidateRecommendationsCache(session.user.id);

	return { success: true };
}

// Remove "not interested" status
export async function removeNotInterested(
	imdbId: string,
): Promise<{ success: boolean }> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		throw new Error("Unauthorized");
	}

	await db
		.delete(notInterested)
		.where(
			and(
				eq(notInterested.userId, session.user.id),
				eq(notInterested.imdbId, imdbId),
			),
		);

	return { success: true };
}

// Get all not interested items for the user
export async function getNotInterestedItems(): Promise<string[]> {
	const session = await auth.api.getSession({
		headers: await headers(),
	});

	if (!session?.user?.id) {
		return [];
	}

	const items = await db
		.select()
		.from(notInterested)
		.where(eq(notInterested.userId, session.user.id));

	return items.map((item) => item.imdbId);
}
