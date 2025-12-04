"use client";

import { Suspense } from "react";
import { MediaListClient } from "./media-list-client";

function MediaListSkeleton() {
  return (
    <div className="mb-8">
      <div className="h-7 w-48 bg-muted rounded mb-4 animate-pulse" />
      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4">
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} className="shrink-0 w-48 space-y-2">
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

export function MediaListWithSuspense({
  mediaType,
  title,
  initialLikedStatus,
}: {
  mediaType: "tv" | "movie";
  title: string;
  initialLikedStatus?: Record<string, boolean>;
}) {
  return (
    <Suspense fallback={<MediaListSkeleton />}>
      <MediaListClient mediaType={mediaType} title={title} initialLikedStatus={initialLikedStatus} />
    </Suspense>
  );
}
