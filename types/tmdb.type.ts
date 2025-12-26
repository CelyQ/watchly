export interface GetExternalIdsResponse {
	id: number;
	imdb_id: string | null;
	wikidata_id: string | null;
	facebook_id: string | null;
	instagram_id: string | null;
	twitter_id: string | null;
}

export interface GetSeasonImagesResponse {
	id: number;
	posters: {
		aspect_ratio: number;
		height: number;
		iso_3166_1: string | null;
		iso_639_1: string | null;
		file_path: string;
		vote_average: number;
		vote_count: number;
		width: number;
	}[];
}

export interface FindResponse {
	movie_results: {
		adult: boolean;
		backdrop_path: string | null;
		id: number;
		title: string;
		original_language: string;
		original_title: string;
		overview: string;
		poster_path: string | null;
		media_type: "movie";
		genre_ids: number[];
		popularity: number;
		release_date: string;
		video: boolean;
		vote_average: number;
		vote_count: number;
	}[];
	person_results: unknown[];
	tv_results: {
		adult: boolean;
		backdrop_path: string | null;
		id: number;
		name: string;
		original_name: string;
		overview: string;
		poster_path: string | null;
		media_type: "tv";
		original_language: string;
		genre_ids: number[];
		popularity: number;
		first_air_date: string;
		vote_average: number;
		vote_count: number;
		origin_country: string[];
	}[];
	tv_episode_results: unknown[];
	tv_season_results: unknown[];
}

export interface SearchResponse {
	page: number;
	results: Array<
		| {
				adult: boolean;
				backdrop_path: string | null;
				id: number;
				title: string;
				original_language: string;
				original_title: string;
				overview: string;
				poster_path: string | null;
				media_type: "movie";
				genre_ids: number[];
				popularity: number;
				release_date: string;
				video: boolean;
				vote_average: number;
				vote_count: number;
		  }
		| {
				adult: boolean;
				backdrop_path: string | null;
				id: number;
				name: string;
				original_language: string;
				original_name: string;
				overview: string;
				poster_path: string | null;
				media_type: "tv";
				genre_ids: number[];
				popularity: number;
				first_air_date: string;
				vote_average: number;
				vote_count: number;
				origin_country: string[];
		  }
	>;
	total_pages: number;
	total_results: number;
}

export interface WatchProvider {
	logo_path: string;
	provider_id: number;
	provider_name: string;
	display_priority: number;
}

export interface WatchProviderCountry {
	link: string;
	flatrate?: WatchProvider[];
	rent?: WatchProvider[];
	buy?: WatchProvider[];
	ads?: WatchProvider[];
}

export interface WatchProvidersResponse {
	id: number;
	results: Record<string, WatchProviderCountry>;
}
