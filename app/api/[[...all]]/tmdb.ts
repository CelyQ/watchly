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
  return response.json() as Promise<{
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

const getSeasonImages = async (id: number, seasonNumber: number) => {
  const url = `https://api.themoviedb.org/3/tv/${id}/season/${seasonNumber}/images?language=en-US`;
  return fetchTMDB(url);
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
  );
