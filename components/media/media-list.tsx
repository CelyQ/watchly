import { Suspense } from "react";
import { MediaListClient } from "./media-list-client";
import { api } from "@/lib/eden";

const PAGE_SIZE = 20;

async function getMostPopular(mediaType: "tv" | "movie", limit: number = PAGE_SIZE) {
  "use cache";
  const response = await api.imdb.getMostPopular.get({
    query: { mediaType, limit },
  });
  const responseData = (response as any).data || response;
  return responseData?.data?.topMeterTitles?.edges || [];
}

async function MediaList({ mediaType, title }: { mediaType: "tv" | "movie"; title: string }) {
  // Get initial data from server
  const initialItems = await getMostPopular(mediaType, PAGE_SIZE);

  return <MediaListClient mediaType={mediaType} title={title} initialItems={initialItems} />;
}

function MediaListSkeleton() {
  return (
    <div className="mb-8">
      <div className="h-7 w-48 bg-muted rounded mb-4 animate-pulse" />
      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="shrink-0 w-48 space-y-2">
              <div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
              <div className="h-4 bg-muted rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MediaListWithSuspense({ mediaType, title }: { mediaType: "tv" | "movie"; title: string }) {
  return (
    <Suspense fallback={<MediaListSkeleton />}>
      <MediaList mediaType={mediaType} title={title} />
    </Suspense>
  );
}
