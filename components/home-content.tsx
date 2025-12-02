"use client";

import { useSearchParams } from "next/navigation";
import { MediaListWithSuspense } from "./media/media-list";
import { SearchResults } from "./search/search-results";

export function HomeContent() {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q") || "";

  return (
    <div className="min-h-screen bg-background p-4 relative">
      {searchQuery ? (
        <SearchResults query={searchQuery} />
      ) : (
        <>
          <MediaListWithSuspense mediaType="tv" title="Popular TV Shows" />
          <MediaListWithSuspense mediaType="movie" title="Popular Movies" />
        </>
      )}
    </div>
  );
}
