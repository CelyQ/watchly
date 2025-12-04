"use client";

import { useEffect, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/eden";
import { SearchResultCard } from "./search-result-card";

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

async function fetchSearchResults(query: string, page: number = 1) {
  const response = await api.tmdb.search.get({
    query: { query, page },
  });

  if (response.error) {
    throw new Error("Failed to fetch search results");
  }

  const data = response.data;
  if (!data) {
    return { results: [], total_pages: 0, total_results: 0 };
  }

  // Filter to only movies and TV shows, and map to a consistent format
  const results: SearchResult[] = data.results
    .filter(item => item.media_type === "movie" || item.media_type === "tv")
    .map(item => ({
      id: item.id,
      media_type: item.media_type,
      title: "title" in item ? item.title : undefined,
      name: "name" in item ? item.name : undefined,
      poster_path: item.poster_path,
      backdrop_path: item.backdrop_path,
      overview: item.overview,
      release_date: "release_date" in item ? item.release_date : undefined,
      first_air_date: "first_air_date" in item ? item.first_air_date : undefined,
      vote_average: item.vote_average,
    }));

  return {
    results,
    total_pages: data.total_pages,
    total_results: data.total_results,
  };
}

export function SearchResults({
  query,
  initialLikedStatus,
}: {
  query: string;
  initialLikedStatus?: Record<string, boolean>;
}) {
  const observerTargetRef = useRef<HTMLDivElement>(null);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, error } = useInfiniteQuery({
    queryKey: ["search", query],
    queryFn: ({ pageParam = 1 }) => fetchSearchResults(query, pageParam as number),
    getNextPageParam: (lastPage, allPages) => {
      if (allPages.length >= lastPage.total_pages) return undefined;
      return allPages.length + 1;
    },
    initialPageParam: 1,
    enabled: !!query && query.length > 0,
  });

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      {
        rootMargin: "200px",
        threshold: 0.1,
      },
    );

    const currentTarget = observerTargetRef.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (!query || query.length === 0) {
    return null;
  }

  const allResults = data?.pages.flatMap(page => page.results) || [];
  const totalResults = data?.pages[0]?.total_results || 0;

  if (isLoading && !data) {
    return (
      <div className="absolute inset-0 bg-background z-40 overflow-y-auto">
        <div className="container mx-auto px-4 py-8">
          <h2 className="text-2xl font-semibold mb-6">Search Results</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className="shrink-0 space-y-2">
                <div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
                <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
                <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="absolute inset-0 bg-background z-40 overflow-y-auto">
        <div className="container mx-auto px-4 py-8">
          <h2 className="text-2xl font-semibold mb-6">Search Results</h2>
          <p className="text-muted-foreground">Error loading search results. Please try again.</p>
        </div>
      </div>
    );
  }

  if (allResults.length === 0) {
    return (
      <div className="absolute inset-0 bg-background z-40 overflow-y-auto">
        <div className="container mx-auto px-4 py-8">
          <h2 className="text-2xl font-semibold mb-6">Search Results</h2>
          <p className="text-muted-foreground">No results found for &quot;{query}&quot;</p>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 bg-background z-40 overflow-y-auto">
      <div className="container mx-auto px-4 py-8">
        <h2 className="text-2xl font-semibold mb-6">
          Search Results for &quot;{query}&quot; ({totalResults} results)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {allResults.map(result => (
            <SearchResultCard
              key={`${result.media_type}-${result.id}`}
              result={result}
              initialLikedStatus={initialLikedStatus}
            />
          ))}
        </div>

        {/* Loading indicator for infinite scroll */}
        {isFetchingNextPage && (
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="shrink-0 space-y-2">
                <div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
                <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
                <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
              </div>
            ))}
          </div>
        )}

        {/* Intersection observer target */}
        <div ref={observerTargetRef} className="h-4" />
      </div>
    </div>
  );
}
