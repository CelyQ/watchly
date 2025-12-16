import { Suspense } from "react";
import {
	LikedMediaList,
	LikedMediaListSkeleton,
} from "@/components/media/liked-media-list";
import { getLikedMediaWithDetails } from "@/server/likes";

// Force dynamic rendering to ensure fresh data on every request
export const dynamic = "force-dynamic";

async function LikedMediaContent() {
	const likedMedia = await getLikedMediaWithDetails();
	return <LikedMediaList initialLikes={likedMedia} />;
}

export default function LikedPage() {
	return (
		<Suspense fallback={<LikedMediaListSkeleton />}>
			<LikedMediaContent />
		</Suspense>
	);
}
