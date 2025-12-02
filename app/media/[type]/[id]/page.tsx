import { Suspense } from "react";
import { MediaDetailClient } from "@/components/media/media-detail-client";

function MediaDetailSkeleton() {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
        <div className="h-10 w-32 bg-muted rounded animate-pulse mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
          <div className="md:col-span-2 space-y-4">
            <div className="h-8 bg-muted rounded animate-pulse w-3/4" />
            <div className="h-4 bg-muted rounded animate-pulse w-1/2" />
            <div className="h-24 bg-muted rounded animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

async function MediaDetailContent({ params }: { params: Promise<{ type: string; id: string }> }) {
  const { id } = await params;
  return <MediaDetailClient id={id} />;
}

export default function MediaDetailPage({ params }: { params: Promise<{ type: string; id: string }> }) {
  return (
    <Suspense fallback={<MediaDetailSkeleton />}>
      <MediaDetailContent params={params} />
    </Suspense>
  );
}
