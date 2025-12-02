import { env } from "@/env";
import { Elysia, t } from "elysia";
import { cacheControl, CacheControl } from "elysiajs-cdn-cache";

async function fetchFromImdbApi(limit: number, mediaType: string) {
  const url = new URL(`https://${env.IMDB_API_HOST}/api/title/get-most-popular`);
  url.searchParams.set("limit", limit.toString());
  url.searchParams.set("topMeterTitlesType", mediaType.toUpperCase());

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "x-rapidapi-key": env.IMDB_API_KEY,
      "x-rapidapi-host": env.IMDB_API_HOST,
    },
  });

  if (!response.ok) {
    throw new Error(`IMDB API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  return data;
}

export const imdbApi = new Elysia({ prefix: "/imdb" }).use(cacheControl("Cache-Control", "CDN-Cache-Control")).get(
  "/getMostPopular",
  async ({ query, cacheControl }) => {
    const { limit, mediaType = "all" } = query;

    const data = await fetchFromImdbApi(limit ?? 20, mediaType);

    // Set cache headers using elysiajs-cdn-cache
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

    return data;
  },
  {
    query: t.Object({
      limit: t.Optional(t.Number({ default: 20, minimum: 1 })),
      mediaType: t.Optional(t.Union([t.Literal("movie"), t.Literal("tv"), t.Literal("all")], { default: "all" })),
    }),
  },
);
