import { ProgressMediaList } from "@/components/media/progress-media-list";
import { getProgressWithDetails } from "@/server/progress";

// Force dynamic rendering to ensure fresh data on every request
export const dynamic = "force-dynamic";

export default async function ProgressPage() {
	const progress = await getProgressWithDetails();
	return <ProgressMediaList initialProgress={progress} />;
}
