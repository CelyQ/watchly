import { z } from "zod";
import type {
	GetFullCastCrewResponse,
	GetGenresResponse,
	GetKeywordsResponse,
	GetMostPopularResponse,
	GetTitleDetailsResponse,
	GetTitleEpisodesResponse,
	GetTitlePlotResponse,
	GetTitleSeasonsResponse,
	GetTopCastCrewResponse,
	MoreLikeThisResponse,
} from "@/types/imdb.type";

const mediaTypeSchema = z.enum(["movie", "tv", "all"]);

export class ImdbClient {
	private readonly apiKey: string;
	private readonly apiHost: string;

	constructor(apiKey: string, apiHost: string) {
		this.apiKey = apiKey;
		this.apiHost = apiHost;
	}

	private async request<T>(url: string, method?: "GET" | "POST"): Promise<T> {
		const response = await fetch(url, {
			method: method ?? "GET",
			headers: {
				"x-rapidapi-key": this.apiKey,
				"x-rapidapi-host": this.apiHost,
			},
		});

		if (!response.ok) {
			throw new Error(
				`IMDB API error: ${response.status} ${response.statusText}`,
			);
		}

		return response.json();
	}

	async getMostPopular({
		limit,
		mediaType,
	}: {
		limit?: number;
		mediaType: z.infer<typeof mediaTypeSchema>;
	}) {
		const url = new URL(`https://${this.apiHost}/api/title/get-most-popular`);
		url.searchParams.set(
			"topMeterTitlesType",
			mediaTypeSchema.parse(mediaType).toUpperCase(),
		);
		if (limit) {
			url.searchParams.set("limit", limit.toString());
		}

		return (await this.request<GetMostPopularResponse>(url.toString())).data;
	}

	async getTitleDetails({ tt }: { tt: string }) {
		const url = new URL(`https://${this.apiHost}/api/title/get-details`);
		url.searchParams.set("tt", tt);

		return (await this.request<GetTitleDetailsResponse>(url.toString())).data;
	}

	async getTitleEpisodes({
		tt,
		seasonNumber,
	}: {
		tt: string;
		seasonNumber: number;
	}) {
		const url = new URL(
			`https://${this.apiHost}/api/title/get-episodes-by-season`,
		);
		url.searchParams.set("tt", tt);
		url.searchParams.set("season", seasonNumber.toString());

		return (await this.request<GetTitleEpisodesResponse>(url.toString())).data;
	}

	async getTitleSeasons({ tt }: { tt: string }) {
		const url = new URL(`https://${this.apiHost}/api/title/get-seasons`);
		url.searchParams.set("tt", tt);

		const { data } = await this.request<GetTitleSeasonsResponse>(
			url.toString(),
		);

		// we will check if last season should be excluded from the response,
		// example being that the last season is not yet released but some info is available
		if (data.title.episodes.displayableSeasons.edges.length > 0) {
			const lastSeason = data.title.episodes.displayableSeasons.edges.length;

			// if all episodes are missing plot, we will exclude the last season from the response
			const episodes = await this.getTitleEpisodes({
				tt,
				seasonNumber: lastSeason,
			});

			if (
				episodes.title.episodes.episodes.edges.every(
					(episode) => episode.node.plot === null,
				)
			) {
				data.title.episodes.displayableSeasons.edges.pop();
				data.title.episodes.displayableSeasons.total--;
			}
		}

		return data;
	}

	async getTitlePlot({ tt }: { tt: string }) {
		const url = new URL(`https://${this.apiHost}/api/title/get-plot`);
		url.searchParams.set("tt", tt);

		return (await this.request<GetTitlePlotResponse>(url.toString())).data;
	}

	async getTopCastCrew({ tt }: { tt: string }) {
		const url = new URL(`https://${this.apiHost}/api/title/get-top-cast-crew`);
		url.searchParams.set("tt", tt);

		return (await this.request<GetTopCastCrewResponse>(url.toString())).data;
	}

	async getFullCastCrew({ tt }: { tt: string }) {
		const url = new URL(`https://${this.apiHost}/api/title/get-full-cast-crew`);
		url.searchParams.set("tt", tt);

		return (await this.request<GetFullCastCrewResponse>(url.toString())).data;
	}

	async getMoreLikeThis({ tt }: { tt: string }) {
		const url = new URL(`https://${this.apiHost}/api/title/get-more-like-this`);
		url.searchParams.set("tt", tt);

		return (await this.request<MoreLikeThisResponse>(url.toString())).data;
	}

	async getKeywords({ tt }: { tt: string }) {
		const url = new URL(`https://${this.apiHost}/api/title/get-keywords`);
		url.searchParams.set("tt", tt);

		return (await this.request<GetKeywordsResponse>(url.toString())).data;
	}

	async getGenres({ tt }: { tt: string }) {
		const url = new URL(`https://${this.apiHost}/api/title/get-genres`);
		url.searchParams.set("tt", tt);

		return (await this.request<GetGenresResponse>(url.toString())).data;
	}
}
