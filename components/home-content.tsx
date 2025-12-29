"use client";

import { useQueryState } from "nuqs";
import { MediaListWithSuspense } from "./media/media-list";
import { RecommendationsListWithSuspense } from "./media/recommendations-list";
import { SearchResults } from "./search/search-results";

interface HomeContentProps {
	initialLikedStatus?: Record<string, boolean>;
}

export function HomeContent({ initialLikedStatus }: HomeContentProps) {
	const [searchQuery] = useQueryState("q");

	return (
		<div className="min-h-screen bg-background p-4 relative">
			{searchQuery ? (
				<SearchResults initialLikedStatus={initialLikedStatus} />
			) : (
				<>
					<RecommendationsListWithSuspense
						initialLikedStatus={initialLikedStatus}
					/>
					<MediaListWithSuspense
						mediaType="tv"
						title="Popular TV Shows"
						initialLikedStatus={initialLikedStatus}
					/>
					<MediaListWithSuspense
						mediaType="movie"
						title="Popular Movies"
						initialLikedStatus={initialLikedStatus}
					/>
				</>
			)}
		</div>
	);
}
