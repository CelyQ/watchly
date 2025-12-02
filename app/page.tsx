import { MediaListWithSuspense } from "../components/media/media-list";

export default function Home() {
  return (
    <div className="min-h-screen bg-background p-4">
      <MediaListWithSuspense mediaType="tv" title="Popular TV Shows" />
      <MediaListWithSuspense mediaType="movie" title="Popular Movies" />
    </div>
  );
}
