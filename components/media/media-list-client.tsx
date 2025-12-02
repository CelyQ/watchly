"use client";

import { useEffect, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { MediaCard } from "./media-card";
import { api } from "@/lib/eden";

const PAGE_SIZE = 20;
const MAX_ITEMS = 100;

async function fetchMedia(mediaType: "tv" | "movie", pageParam: number = 0) {
  // Calculate how many items we need total (incrementally: 20, 40, 60, etc.)
  const totalNeeded = Math.min((pageParam + 1) * PAGE_SIZE, MAX_ITEMS);
  if (totalNeeded <= 0) return { edges: [], hasMore: false };

  const response = await api.imdb.getMostPopular.get({
    query: { mediaType, limit: totalNeeded },
  });
  const responseData = (response as any).data || response;
  const allEdges = responseData?.data?.topMeterTitles?.edges || [];

  // Get only the new items for this page (slice from previous total)
  const previousTotal = pageParam * PAGE_SIZE;
  const edges = allEdges.slice(previousTotal);

  const hasMore = totalNeeded < MAX_ITEMS && edges.length > 0 && allEdges.length >= totalNeeded;

  return { edges, hasMore };
}

export function MediaListClient({
  mediaType,
  title,
  initialItems,
}: {
  mediaType: "tv" | "movie";
  title: string;
  initialItems: any[];
}) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const observerTargetRef = useRef<HTMLDivElement>(null);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteQuery({
    queryKey: ["media", mediaType],
    queryFn: ({ pageParam = 0 }) => fetchMedia(mediaType, pageParam as number),
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.length;
    },
    initialPageParam: 0,
    // Set initial data from server
    initialData: {
      pages: [{ edges: initialItems, hasMore: initialItems.length >= PAGE_SIZE }],
      pageParams: [0],
    },
  });

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      {
        root: scrollContainerRef.current?.parentElement,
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

  const allItems = data?.pages.flatMap((page) => page.edges) || [];

  return (
    <div className={mediaType === "tv" ? "mb-8" : ""}>
      <h2 className="text-xl font-semibold mb-4">{title}</h2>
      <div ref={scrollContainerRef} className="overflow-x-auto pb-4">
        <div className="flex gap-4">
          {isLoading && allItems.length === 0 ? (
            // Initial loading skeleton (shouldn't show since we have initialData)
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="shrink-0 w-48 space-y-2">
                <div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
                <div className="h-4 bg-muted rounded animate-pulse" />
              </div>
            ))
          ) : (
            <>
              {allItems.map((edge: any, index: number) => (
                <MediaCard key={edge.node.id} item={edge} type={mediaType} priority={index < 5} />
              ))}
              {/* Loading indicator */}
              {isFetchingNextPage && (
                <>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={`loading-${i}`} className="shrink-0 w-48 space-y-2">
                      <div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
                      <div className="h-4 bg-muted rounded animate-pulse" />
                    </div>
                  ))}
                </>
              )}
              {/* Observer target for infinite scroll */}
              {hasNextPage && !isFetchingNextPage && (
                <div ref={observerTargetRef} className="shrink-0 w-1" aria-hidden="true" />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

