"use client";

import { useSearchParams } from "next/navigation";
import { MediaListWithSuspense } from "./media/media-list";
import { SearchResults } from "./search/search-results";

interface HomeContentProps {
	initialLikedStatus?: Record<string, boolean>;
}

export function HomeContent({ initialLikedStatus }: HomeContentProps) {
	const searchParams = useSearchParams();
	const searchQuery = searchParams.get("q") || "";

	return (
		<div className="min-h-screen bg-background p-4 relative">
			{searchQuery ? (
				<SearchResults
					query={searchQuery}
					initialLikedStatus={initialLikedStatus}
				/>
			) : (
				<>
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
