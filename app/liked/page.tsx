import { getLikedMediaWithDetails } from "@/server/likes";
import { LikedMediaList } from "@/components/media/liked-media-list";

// Force dynamic rendering to ensure fresh data on every request
export const dynamic = "force-dynamic";

export default async function LikedPage() {
  const likedMedia = await getLikedMediaWithDetails();
  return <LikedMediaList initialLikes={likedMedia} />;
}
