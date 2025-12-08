import { env } from "@/env";
import { Elysia, t } from "elysia";
import { CacheControl, cacheControl } from "elysiajs-cdn-cache";

interface CacheControlSetter {
	set: (
		header: "Cache-Control" | "CDN-Cache-Control",
		value: CacheControl,
	) => void;
}

async function fetchIMDB(url: string) {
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

async function getMostPopular(limit: number, mediaType: string) {
	const url = new URL(
		`https://${env.IMDB_API_HOST}/api/title/get-most-popular`,
	);
	url.searchParams.set("limit", limit.toString());
	url.searchParams.set("topMeterTitlesType", mediaType.toUpperCase());

	return fetchIMDB(url.toString());
}

async function getTitleDetails(titleId: string) {
	const url = new URL(`https://${env.IMDB_API_HOST}/api/title/get-details`);
	url.searchParams.set("tt", titleId);

	return fetchIMDB(url.toString());
}

async function getTitleCast(titleId: string) {
	const url = new URL(`https://${env.IMDB_API_HOST}/api/title/get-cast`);
	url.searchParams.set("tt", titleId);

	return fetchIMDB(url.toString());
}

async function getTitleSeasons(titleId: string) {
	const url = new URL(`https://${env.IMDB_API_HOST}/api/title/get-seasons`);
	url.searchParams.set("tt", titleId);
	

	return fetchIMDB(url.toString());
}

async function getTitleEpisodes(titleId: string, seasonNumber: number) {
	const url = new URL(
		`https://${env.IMDB_API_HOST}/api/title/get-episodes-by-season`,
	);
	url.searchParams.set("tt", titleId);
	url.searchParams.set("season", seasonNumber.toString());
	

	return fetchIMDB(url.toString());
}

async function getTitlePlot(titleId: string) {
	const url = new URL(`https://${env.IMDB_API_HOST}/api/title/get-plot`);
	url.searchParams.set("tt", titleId);

	return fetchIMDB(url.toString());
}

const setCacheHeaders = (cacheControl: CacheControlSetter): void => {
	cacheControl.set(
		"Cache-Control",
		new CacheControl()
			.set("public", true)
			.set("s-maxage", 21600) // CDN cache: 6 hours
			.set("stale-while-revalidate", 21600), // Allow stale for 6 hours
	);

	cacheControl.set(
		"CDN-Cache-Control",
		new CacheControl()
			.set("public", true)
			.set("s-maxage", 21600), // CDN cache: 6 hours
	);
};

export const imdbApiEndpoints = new Elysia({ prefix: "/imdb" })
	.use(cacheControl("Cache-Control", "CDN-Cache-Control"))
	.get(
		"/getMostPopular",
		async ({ query, cacheControl }) => {
			const { limit, mediaType = "all" } = query;

			const data = await getMostPopular(limit ?? 20, mediaType);

			setCacheHeaders(cacheControl);

			return data;
		},
		{
			query: t.Object({
				limit: t.Optional(t.Number({ default: 20, minimum: 1 })),
				mediaType: t.Optional(
					t.Union([t.Literal("movie"), t.Literal("tv"), t.Literal("all")], {
						default: "all",
					}),
				),
			}),
		},
	)
	.get(
		"/getTitleDetails",
		async ({ query, cacheControl }) => {
			const { titleId } = query;

			const data = await getTitleDetails(titleId);

			setCacheHeaders(cacheControl);

			return data;
		},
		{
			query: t.Object({
				titleId: t.String(),
			}),
		},
	)
	.get(
		"/getTitleCast",
		async ({ query, cacheControl }) => {
			const { titleId } = query;

			const data = await getTitleCast(titleId);

			setCacheHeaders(cacheControl);

			return data;
		},
		{
			query: t.Object({
				titleId: t.String(),
			}),
		},
	)
	.get(
		"/getTitleSeasons",
		async ({ query, cacheControl }) => {
			const { titleId } = query;

			const data = await getTitleSeasons(titleId);

			setCacheHeaders(cacheControl);

			return data;
		},
		{
			query: t.Object({
				titleId: t.String(),
			}),
		},
	)
	.get(
		"/getTitleEpisodes",
		async ({ query, cacheControl }) => {
			const { titleId, seasonNumber } = query;

			const data = await getTitleEpisodes(titleId, seasonNumber);

			// Filter out episodes with null plot (not released yet)
			if (
				data &&
				typeof data === "object" &&
				"data" in data &&
				data.data &&
				typeof data.data === "object" &&
				"title" in data.data &&
				data.data.title &&
				typeof data.data.title === "object" &&
				"episodes" in data.data.title &&
				data.data.title.episodes &&
				typeof data.data.title.episodes === "object" &&
				"episodes" in data.data.title.episodes &&
				data.data.title.episodes.episodes &&
				typeof data.data.title.episodes.episodes === "object" &&
				"edges" in data.data.title.episodes.episodes &&
				Array.isArray(data.data.title.episodes.episodes.edges)
			) {
				data.data.title.episodes.episodes.edges = data.data.title.episodes.episodes.edges.filter(
					(edge: any) => edge.node?.plot !== null && edge.node?.plot !== undefined,
				);
			} else if (
				data &&
				typeof data === "object" &&
				"title" in data &&
				data.title &&
				typeof data.title === "object" &&
				"episodes" in data.title &&
				data.title.episodes &&
				typeof data.title.episodes === "object" &&
				"episodes" in data.title.episodes &&
				data.title.episodes.episodes &&
				typeof data.title.episodes.episodes === "object" &&
				"edges" in data.title.episodes.episodes &&
				Array.isArray(data.title.episodes.episodes.edges)
			) {
				data.title.episodes.episodes.edges = data.title.episodes.episodes.edges.filter(
					(edge: any) => edge.node?.plot !== null && edge.node?.plot !== undefined,
				);
			}

			setCacheHeaders(cacheControl);

			return data;
		},
		{
			query: t.Object({
				titleId: t.String(),
				seasonNumber: t.Number(),
			}),
		},
	)
	.get(
		"/getTitlePlot",
		async ({ query, cacheControl }) => {
			const { titleId } = query;

			const data = await getTitlePlot(titleId);

			setCacheHeaders(cacheControl);

			return data;
		},
		{
			query: t.Object({
				titleId: t.String(),
			}),
		},
	);
