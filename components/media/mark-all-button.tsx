"use client";

import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/eden";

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
	onMarkAll: (
		episodesList: Array<{ seasonNumber: number; episodeNumber: number }>,
		isWatched: boolean,
	) => Promise<void>;
	isLoading: boolean;
}

async function getAllEpisodes(
	imdbId: string,
	seasons: MarkAllButtonProps["seasons"],
): Promise<Array<{ seasonNumber: number; episodeNumber: number }>> {
	const allEpisodes: Array<{ seasonNumber: number; episodeNumber: number }> =
		[];

	for (const season of seasons) {
		const seasonNumber = season.number || season.seasonNumber || 1;

		// Fetch episodes from API
		try {
			const response = await api.v1.media.getTitleEpisodes.get({
				query: { tt: imdbId, seasonNumber },
			});

			if (response.error || !response.data) continue;

			// The ImdbClient returns { title: { episodes: { episodes: { edges: [...] } } } }
			// and Eden wraps it in .data, so response.data is that structure
			const { data } = response;

			if (!data?.title?.episodes?.episodes?.edges) continue;

			for (const edge of data.title.episodes.episodes.edges) {
				const episodeNumber = edge.position;
				allEpisodes.push({ seasonNumber, episodeNumber });
			}
		} catch (error) {
			console.error(
				`Error fetching episodes for season ${seasonNumber}:`,
				error,
			);
		}
	}

	return allEpisodes;
}

export function MarkAllButton({
	imdbId,
	seasons,
	progress,
	onMarkAll,
	isLoading,
}: MarkAllButtonProps) {
	const [allEpisodes, setAllEpisodes] = useState<
		Array<{ seasonNumber: number; episodeNumber: number }>
	>([]);
	const [isFetchingEpisodes, setIsFetchingEpisodes] = useState(false);

	// Create a map of watched episodes for quick lookup
	const watchedMap = new Map<string, boolean>();
	for (const ep of progress) {
		if (ep.isWatched) {
			watchedMap.set(`${ep.seasonNumber}-${ep.episodeNumber}`, true);
		}
	}

	// Check if all episodes are watched
	// We need to have fetched episodes and have progress data to determine this
	const allWatched =
		allEpisodes.length > 0 &&
		allEpisodes.every(
			(ep) => watchedMap.get(`${ep.seasonNumber}-${ep.episodeNumber}`) === true,
		);

	// If we have progress but no episodes fetched yet, we can't determine if all are watched
	const canDetermineAllWatched = allEpisodes.length > 0;

	const handleClick = async () => {
		if (allEpisodes.length === 0) {
			setIsFetchingEpisodes(true);
			try {
				const episodes = await getAllEpisodes(imdbId, seasons);
				setAllEpisodes(episodes);
				await onMarkAll(episodes, !allWatched);
			} catch (error) {
				console.error("Error fetching episodes:", error);
			} finally {
				setIsFetchingEpisodes(false);
			}
		} else {
			await onMarkAll(allEpisodes, !allWatched);
		}
	};

	// Pre-fetch episodes when component mounts
	useEffect(() => {
		if (seasons.length > 0 && allEpisodes.length === 0) {
			getAllEpisodes(imdbId, seasons).then(setAllEpisodes).catch(console.error);
		}
	}, [imdbId, seasons]);

	return (
		<button
			type="button"
			onClick={handleClick}
			disabled={isLoading || isFetchingEpisodes}
			className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
		>
			<CheckCircle2 className="w-4 h-4" />
			{isLoading || isFetchingEpisodes
				? "Updating..."
				: canDetermineAllWatched && allWatched
					? "Remove from watched"
					: "Mark all as watched"}
		</button>
	);
}

