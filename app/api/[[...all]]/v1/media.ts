import { Elysia } from "elysia";
import { z } from "zod";
import { env } from "@/env";
import { ImdbClient } from "@/server/client/imdb";
import { TmdbClient } from "@/server/client/tmdb";

const imdbClient = new ImdbClient(env.IMDB_API_KEY, env.IMDB_API_HOST);
const tmdbClient = new TmdbClient(env.TMDB_API_KEY);



export const mediaApiEndpoints = new Elysia({ prefix: "/media" })
	.get("/getMostPopular", async ({ query }) => {
		const { limit, mediaType = "all" } = query;
		const mediaTypeSchema = z.enum(["movie", "tv", "all"]);

		return await imdbClient.getMostPopular({
			limit: limit ? Number(limit) : undefined,
			mediaType: mediaTypeSchema.parse(mediaType),
		});
	})
	.get("/getTitleDetails", async ({ query }) => {
		const { tt } = query;

		return await imdbClient.getTitleDetails({ tt });
	})
	.get("/getTitleEpisodes", async ({ query }) => {
		const { tt, seasonNumber } = query;

		if (Number.isNaN(seasonNumber))
			throw new Error("Season number is required");

		return await imdbClient.getTitleEpisodes({
			tt,
			seasonNumber: Number(seasonNumber),
		});
	})
	.get("/getTitleSeasons", async ({ query }) => {
		const { tt } = query;

		return await imdbClient.getTitleSeasons({ tt });
	})
	.get("/getTitlePlot", async ({ query }) => {
		const { tt } = query;

		return await imdbClient.getTitlePlot({ tt });
	})
	.get("/getTopCastCrew", async ({ query }) => {
		const { tt } = query;

		return await imdbClient.getTopCastCrew({ tt });
	})
	.get("/getFullCastCrew", async ({ query }) => {
		const { tt } = query;

		return await imdbClient.getFullCastCrew({ tt });
	})
	.get("/getSeasonImages", async ({ query }) => {
		const { tt, seasonNumber } = query;

		if (Number.isNaN(seasonNumber))
			throw new Error("Season number is required");

		return await tmdbClient.getSeasonImages({ tt, seasonNumber: Number(seasonNumber) });
	})
	.get("/search", async ({ query }) => {
		const { query: searchQuery, page } = query;

		if (Number.isNaN(page))
			throw new Error("Page is required");

		return await tmdbClient.search({ query: searchQuery, page: Number(page) });
	})
	.get("/getExternalIds", async ({ query }) => {
		const { id, mediaType } = query;
		const mediaTypeSchema = z.enum(["movie", "tv"]);

		if (Number.isNaN(id))
			throw new Error("ID is required");

		return await tmdbClient.getExternalIds({ id: Number(id), mediaType: mediaTypeSchema.parse(mediaType) });
	});
