import { Elysia, t } from "elysia";
import { env } from "@/env";
import { cacheControl, CacheControl } from "elysiajs-cdn-cache";

interface CacheControlSetter {
  set: (header: "Cache-Control" | "CDN-Cache-Control", value: CacheControl) => void;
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
    new CacheControl().set("public", true).set("s-maxage", 21600), // CDN cache: 6 hours
  );
};

const fetchTMDB = async (url: string) => {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      accept: "application/json",
      Authorization: `Bearer ${env.TMDB_API_KEY}`,
    },
  });
  return response.json();
};

const getSeasonImages = async (id: number, seasonNumber: number) => {
  const url = `https://api.themoviedb.org/3/tv/${id}/season/${seasonNumber}/images?language=en-US`;
  return fetchTMDB(url) as Promise<{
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
  }>;
};

const getExternalIds = async (mediaType: "movie" | "tv", id: number) => {
  const url = `https://api.themoviedb.org/3/${mediaType}/${id}/external_ids`;
  return fetchTMDB(url) as Promise<{
    id: number;
    imdb_id: string | null;
    facebook_id: string | null;
    instagram_id: string | null;
    twitter_id: string | null;
    wikidata_id: string | null;
  }>;
};

const getSearchByString = async (query: string, page?: number) => {
  const url = `https://api.themoviedb.org/3/search/multi?query=${query}&include_adult=false&language=en-US&page=${page ?? 1}`;
  return fetchTMDB(url) as Promise<{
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
  }>;
};

export const tmdbApiEndpoints = new Elysia({ prefix: "/tmdb" })
  .use(cacheControl("Cache-Control", "CDN-Cache-Control"))
  .get(
    "/find",
    async ({ query, cacheControl }) => {
      const { tt } = query;

      const url = `https://api.themoviedb.org/3/find/${tt}?external_source=imdb_id`;
      const response = await fetch(url, {
        method: "GET",
        headers: {
          accept: "application/json",
          Authorization: `Bearer ${env.TMDB_API_KEY}`,
        },
      });
      interface TMDBFindResponse {
        tv_results: Array<{
          id: number;
        }>;
      }
      const data = (await response.json()) as TMDBFindResponse;

      const tvResult = data.tv_results[0];
      if (!tvResult) throw new Error("No TV result found");

      setCacheHeaders(cacheControl);

      return tvResult;
    },
    {
      query: t.Object({
        tt: t.String(),
      }),
    },
  )
  .get(
    "/season",
    async ({ query, cacheControl }) => {
      const { id, seasonNumber } = query;
      const data = await getSeasonImages(id, seasonNumber);

      setCacheHeaders(cacheControl);

      return data;
    },
    {
      query: t.Object({
        id: t.Number(),
        seasonNumber: t.Number(),
      }),
    },
  )
  .get(
    "/search",
    async ({ query: queryParams, cacheControl }) => {
      const { query, page } = queryParams;
      const data = await getSearchByString(query, page);

      setCacheHeaders(cacheControl);

      return data;
    },
    {
      query: t.Object({
        query: t.String(),
        page: t.Optional(t.Number()),
      }),
    },
  )
  .get(
    "/external-ids",
    async ({ query, cacheControl }) => {
      const { mediaType, id } = query;
      const data = await getExternalIds(mediaType, id);

      setCacheHeaders(cacheControl);

      return data;
    },
    {
      query: t.Object({
        mediaType: t.Union([t.Literal("movie"), t.Literal("tv")]),
        id: t.Number(),
      }),
    },
  );
