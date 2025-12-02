"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/eden";
import Image from "next/image";
import Link from "next/link";

async function fetchTMDBId(imdbId: string): Promise<number | null> {
  try {
    const response = await api.tmdb.find.get({
      query: { tt: imdbId },
    });
    if (response.error) {
      console.error("Error fetching TMDB ID:", response.error);
      return null;
    }
    return response.data?.id || null;
  } catch (error) {
    console.error("Error fetching TMDB ID:", error);
    return null;
  }
}

async function fetchSeasonImages(tmdbId: number, seasonNumber: number): Promise<string | null> {
  try {
    const response = await api.tmdb.season.get({
      query: { id: tmdbId, seasonNumber },
    });
    if (response.error) {
      console.error("Error fetching season images:", response.error);
      return null;
    }
    const data = response.data;
    if (!data) return null;

    const posters = data.posters || [];

    // Use the first poster
    if (posters.length > 0 && posters[0]?.file_path) {
      return `https://image.tmdb.org/t/p/w500${posters[0].file_path}`;
    }

    return null;
  } catch (error) {
    console.error("Error fetching season images:", error);
    return null;
  }
}

export function SeasonCard({
  seasonNumber,
  imdbId,
  episodeCount,
}: {
  seasonNumber: number;
  imdbId: string;
  episodeCount?: number;
}) {
  const { data: tmdbId } = useQuery({
    queryKey: ["tmdbId", imdbId],
    queryFn: () => fetchTMDBId(imdbId),
    enabled: !!imdbId,
  });

  const { data: seasonPoster, isLoading: isLoadingPoster } = useQuery({
    queryKey: ["seasonPoster", tmdbId, seasonNumber],
    queryFn: () => (tmdbId ? fetchSeasonImages(tmdbId, seasonNumber) : null),
    enabled: !!tmdbId,
  });

  return (
    <Link
      href={`/media/tv/${imdbId}/season/${seasonNumber}`}
      className="group shrink-0 w-48 space-y-2 text-left cursor-pointer block"
    >
      <div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
        {isLoadingPoster ? (
          <div className="flex items-center justify-center h-full text-muted-foreground animate-pulse">Loading...</div>
        ) : seasonPoster ? (
          <Image
            src={seasonPoster}
            alt={`Season ${seasonNumber}`}
            fill
            className="object-cover transition-transform group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 192px"
            quality={85}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground">No Image</div>
        )}
      </div>
      <div className="space-y-1">
        <h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">
          Season {seasonNumber}
        </h3>
        {episodeCount !== undefined && (
          <p className="text-xs text-muted-foreground">
            {episodeCount} episode{episodeCount !== 1 ? "s" : ""}
          </p>
        )}
      </div>
    </Link>
  );
}
