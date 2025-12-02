import { env } from "@/env";
import { Elysia, t } from "elysia";

export const imdbApi = new Elysia({ prefix: "/imdb" }).get(
  "/getMostPopular",
  async ({ query }) => {
    const { limit, mediaType } = query;

    const url = new URL(`https://${env.IMDB_API_HOST}/api/title/get-most-popular`);
    url.searchParams.set("limit", limit?.toString() ?? "20");
    url.searchParams.set("topMeterTitlesType", (mediaType ?? "all").toUpperCase());

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "x-rapidapi-key": env.IMDB_API_KEY,
        "x-rapidapi-host": env.IMDB_API_HOST,
      },
    });

    const data = await response.json();

    return data;
  },
  {
    query: t.Object({
      limit: t.Optional(t.Number({ default: 20, minimum: 1 })),
      mediaType: t.Optional(t.Union([t.Literal("movie"), t.Literal("tv"), t.Literal("all")], { default: "all" })),
    }),
  },
);
