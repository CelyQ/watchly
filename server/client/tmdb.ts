import type { FindResponse, GetExternalIdsResponse, GetSeasonImagesResponse, SearchResponse } from "@/types/tmdb.type";
import { z } from "zod";

const supportedMethodsSchema = z.enum(["GET", "POST"]);
const mediaTypeSchema = z.enum(["movie", "tv"]);

export class TmdbClient {
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private async request<T>(
    url: string,
    method?: z.infer<typeof supportedMethodsSchema>,
  ) {
    method = supportedMethodsSchema.parse(method ?? "GET");

    const response = await fetch(url, {
      method,
      headers: {
        accept: "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(
        `TMDB API error: ${response.status} ${response.statusText}`,
      );
    }

    return response.json() as Promise<T>;
  }

  private async find({ tt }: { tt: string }) {
    const url = `https://api.themoviedb.org/3/find/${tt}?external_source=imdb_id`;
    return this.request<FindResponse>(url);
  }

  private async getExternalIds({
    id,
    mediaType,
  }: {
    id: number;
    mediaType: z.infer<typeof mediaTypeSchema>;
  }) {
    mediaType = mediaTypeSchema.parse(mediaType);
    const url = `https://api.themoviedb.org/3/${mediaType}/${id}/external_ids`;
    return this.request<GetExternalIdsResponse>(url);
  }

  public async getSeasonImages({ tt, seasonNumber }: { tt: string, seasonNumber: number }) {
    const seasonNumberSchema = z.number().int().positive();
    seasonNumber = seasonNumberSchema.parse(seasonNumber);

    const { tv_results } = await this.find({ tt });
    if (!tv_results || tv_results.length === 0) throw new Error("No TV result found");

    const id = tv_results[0].id;
    const url = `https://api.themoviedb.org/3/tv/${id}/season/${seasonNumber}/images?language=en-US`;

    return this.request<GetSeasonImagesResponse>(url);
  }

  public async search({query, page}: {query: string, page: number}) {
    const pageSchema = z.number().int().positive();
    page = pageSchema.parse(page ?? 1);

    const url = `https://api.themoviedb.org/3/search/multi?query=${query}&include_adult=false&language=en-US&page=${page ?? 1}`;
    const searchResponse = await this.request<SearchResponse>(url);
    
    // Filter to only movies and TV shows, then fetch external IDs
    const movieAndTvResults = searchResponse.results.filter(
      (r) => r.media_type === "movie" || r.media_type === "tv"
    );
    
    const resultsPromises = movieAndTvResults.map(async (r) => {
      try {
        const externalIds = await this.getExternalIds({ id: r.id, mediaType: r.media_type });
        if (externalIds.imdb_id) {
          return {
            ...r,
            id: externalIds.imdb_id,
          };
        }
        return null;
      } catch (error) {
        // If external ID fetch fails, skip this result
        console.error(`Failed to fetch external IDs for ${r.media_type} ${r.id}:`, error);
        return null;
      }
    });

    const allResults = await Promise.all(resultsPromises);
    const results = allResults.filter((r) => r !== null);
    return { ...searchResponse, results };
  }
}
