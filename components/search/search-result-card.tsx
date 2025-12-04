"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/eden";
import Image from "next/image";
import Link from "next/link";
import { LikeButton } from "@/components/media/like-button";

interface SearchResult {
  id: number;
  media_type: "movie" | "tv";
  title?: string;
  name?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
}

async function fetchExternalIds(mediaType: "movie" | "tv", id: number): Promise<string | null> {
  try {
    const response = await api.tmdb["external-ids"].get({
      query: { mediaType, id },
    });

    if (response.error) {
      return null;
    }

    return response.data?.imdb_id || null;
  } catch (error) {
    console.error("Error fetching external IDs:", error);
    return null;
  }
}

export function SearchResultCard({
  result,
  initialLikedStatus,
}: {
  result: SearchResult;
  initialLikedStatus?: Record<string, boolean>;
}) {
  const { data: imdbId, isLoading: isLoadingImdbId } = useQuery({
    queryKey: ["externalIds", result.media_type, result.id],
    queryFn: () => fetchExternalIds(result.media_type, result.id),
    staleTime: Infinity, // Cache forever since IMDB IDs don't change
  });

  const title = result.title || result.name || "Unknown";
  const posterUrl = result.poster_path ? `https://image.tmdb.org/t/p/w500${result.poster_path}` : null;

  // Use IMDB ID if available, otherwise fallback to TMDB ID (will need to handle this in detail page)
  const mediaId = imdbId || result.id.toString();

  // Don't render link if IMDB ID is not available yet
  if (!imdbId && isLoadingImdbId) {
    return (
      <div className="group shrink-0 space-y-2 cursor-not-allowed opacity-50">
        <div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
          {posterUrl ? (
            <Image
              src={posterUrl}
              alt={title}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 192px"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">No Image</div>
          )}
        </div>
        <div className="space-y-1">
          <h3 className="font-medium text-sm line-clamp-2">{title}</h3>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{result.media_type === "movie" ? "Movie" : "TV"}</span>
            {result.release_date || result.first_air_date ? (
              <span>• {new Date(result.release_date || result.first_air_date!).getFullYear()}</span>
            ) : null}
            {result.vote_average > 0 && <span>• {result.vote_average.toFixed(1)} ⭐</span>}
          </div>
        </div>
      </div>
    );
  }

  if (!imdbId) {
    return null; // Don't render if no IMDB ID available
  }

  return (
    <div className="group shrink-0 space-y-2">
      <div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
        <Link href={`/media/${result.media_type}/${imdbId}`} className="block h-full">
          {posterUrl ? (
            <Image
              src={posterUrl}
              alt={title}
              fill
              className="object-cover transition-transform group-hover:scale-105"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, (max-width: 1280px) 20vw, 192px"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">No Image</div>
          )}
        </Link>
        {imdbId && (
          <div
            className={`absolute top-2 right-2 transition-opacity ${
              initialLikedStatus?.[imdbId] ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          >
            <LikeButton
              imdbId={imdbId}
              mediaType={result.media_type}
              className="shadow-lg bg-background/80 backdrop-blur-sm rounded-full p-1"
              initialLiked={initialLikedStatus?.[imdbId]}
            />
          </div>
        )}
      </div>
      <div className="space-y-1">
        <Link href={`/media/${result.media_type}/${imdbId}`}>
          <h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">{title}</h3>
        </Link>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{result.media_type === "movie" ? "Movie" : "TV"}</span>
          {result.release_date || result.first_air_date ? (
            <span>• {new Date(result.release_date || result.first_air_date!).getFullYear()}</span>
          ) : null}
          {result.vote_average > 0 && <span>• {result.vote_average.toFixed(1)} ⭐</span>}
        </div>
      </div>
    </div>
  );
}
