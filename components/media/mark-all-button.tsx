"use client";

import { CheckCircle2 } from "lucide-react";

interface MarkAllButtonProps {
	imdbId: string;
	seasons: Awaited<
		ReturnType<typeof import("./media-detail-client").fetchTitleSeasons>
	>["seasons"];
	progress: Array<{
		seasonNumber: number;
		episodeNumber: number;
		isWatched: boolean;
	}>;
	episodesPerSeason?: number[];
	onMarkAll: (
		episodesList: Array<{ seasonNumber: number; episodeNumber: number }>,
		isWatched: boolean,
	) => Promise<void>;
	isLoading: boolean;
}

function getAllEpisodes(
	episodesPerSeason: number[],
): Array<{ seasonNumber: number; episodeNumber: number }> {
	const allEpisodes: Array<{ seasonNumber: number; episodeNumber: number }> =
		[];

	for (let season = 1; season <= episodesPerSeason.length; season++) {
		const episodeCount = episodesPerSeason[season - 1] || 0;
		for (let epNum = 1; epNum <= episodeCount; epNum++) {
			allEpisodes.push({ seasonNumber: season, episodeNumber: epNum });
		}
	}

	return allEpisodes;
}

export function MarkAllButton({
	imdbId,
	seasons,
	progress,
	episodesPerSeason,
	onMarkAll,
	isLoading,
}: MarkAllButtonProps) {
	// Generate episodes list from episodesPerSeason if available
	const allEpisodes = episodesPerSeason && episodesPerSeason.length > 0
		? getAllEpisodes(episodesPerSeason)
		: [];

	// Create a map of watched episodes for quick lookup
	const watchedMap = new Map<string, boolean>();
	for (const ep of progress) {
		if (ep.isWatched) {
			watchedMap.set(`${ep.seasonNumber}-${ep.episodeNumber}`, true);
		}
	}

	// Check if all episodes are watched
	const allWatched =
		allEpisodes.length > 0 &&
		allEpisodes.every(
			(ep) => watchedMap.get(`${ep.seasonNumber}-${ep.episodeNumber}`) === true,
		);

	// If we have episodesPerSeason, we can determine if all are watched
	const canDetermineAllWatched = allEpisodes.length > 0;

	const handleClick = async () => {
		if (allEpisodes.length === 0) {
			throw new Error("Show structure not available. Please try again.");
		}
		await onMarkAll(allEpisodes, !allWatched);
	};

	return (
		<button
			type="button"
			onClick={handleClick}
			disabled={isLoading || !canDetermineAllWatched}
			className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
		>
			<CheckCircle2 className="w-4 h-4" />
			{isLoading
				? "Updating..."
				: !canDetermineAllWatched
					? "Loading..."
					: allWatched
						? "Remove from watched"
						: "Mark all as watched"}
		</button>
	);
}


