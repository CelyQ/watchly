import { Suspense } from "react";
import { SeasonDetailClient } from "@/components/media/season-detail-client";

function SeasonDetailSkeleton() {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
        <div className="h-10 w-32 bg-muted rounded animate-pulse mb-6" />
        <div className="h-8 bg-muted rounded animate-pulse w-1/2 mb-6" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 bg-muted rounded animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}

async function SeasonDetailContent({
  params,
}: {
  params: Promise<{ type: string; id: string; seasonNumber: string }>;
}) {
  const { id, seasonNumber } = await params;
  return <SeasonDetailClient id={id} seasonNumber={parseInt(seasonNumber, 10)} />;
}

export default function SeasonDetailPage({
  params,
}: {
  params: Promise<{ type: string; id: string; seasonNumber: string }>;
}) {
  return (
    <Suspense fallback={<SeasonDetailSkeleton />}>
      <SeasonDetailContent params={params} />
    </Suspense>
  );
}

