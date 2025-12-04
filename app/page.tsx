import { Suspense } from "react";
import { HomeContent } from "../components/home-content";
import { getLikedStatusMap } from "@/server/likes";

function HomeSkeleton() {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mb-8">
        <div className="h-7 w-48 bg-muted rounded mb-4 animate-pulse" />
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="shrink-0 w-48 space-y-2">
                <div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
                <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
                <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

async function HomeContentWrapper() {
  const likedStatusMap = await getLikedStatusMap();
  // Convert Map to object for serialization
  const likedStatusObj = Object.fromEntries(likedStatusMap);
  return <HomeContent initialLikedStatus={likedStatusObj} />;
}

export default function Home() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContentWrapper />
    </Suspense>
  );
}
