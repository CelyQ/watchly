"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { api } from "@/lib/eden";
import { EpisodeWatchedButton } from "./episode-watched-button";

async function fetchTMDBId(imdbId: string): Promise<number | null> {
	try {
		const response = await api.tmdb.find.get({
			query: { tt: imdbId },
		});
		if (response.error) {
			console.error("Error fetching TMDB ID:", response.error);
			return null;
		}
		return response.data?.id || null;
	} catch (error) {
		console.error("Error fetching TMDB ID:", error);
		return null;
	}
}

async function fetchSeasonImages(
	tmdbId: number,
	seasonNumber: number,
): Promise<string | null> {
	try {
		const response = await api.tmdb.season.get({
			query: { id: tmdbId, seasonNumber },
		});
		if (response.error) {
			console.error("Error fetching season images:", response.error);
			return null;
		}
		const data = response.data;
		if (!data) return null;

		const posters = data.posters || [];

		// Use the first poster
		if (posters.length > 0 && posters[0]?.file_path) {
			return `https://image.tmdb.org/t/p/w500${posters[0].file_path}`;
		}

		return null;
	} catch (error) {
		console.error("Error fetching season images:", error);
		return null;
	}
}

async function fetchTitleDetails(titleId: string) {
	try {
		const response = await api.v1.media.getTitleDetails.get({
			query: { tt: titleId },
		});

		if (response.error) {
			throw new Error(`API error: ${response.error.status}`);
		}

		// The ImdbClient returns { title: {...} } and Eden wraps it in .data
		// So response.data is { title: {...} }
		const { data } = response;

		if (!data?.title) {
			throw new Error(`Invalid response structure for title ${titleId}`);
		}

		return data.title;
	} catch (error) {
		console.error("Error fetching title details:", error);
		throw error;
	}
}

async function fetchTitleEpisodes(titleId: string, seasonNumber: number) {
	const response = await api.v1.media.getTitleEpisodes.get({
		query: { tt: titleId, seasonNumber },
	});

	if (response.error) {
		return { episodes: [] };
	}

	// The ImdbClient returns { title: { episodes: { episodes: { edges: [...] } } } }
	// and Eden wraps it in .data, so response.data is that structure
	const { data } = response;

	if (!data?.title?.episodes?.episodes?.edges) {
		return { episodes: [] };
	}

	const episodes = data.title.episodes.episodes.edges.map((edge) => ({
		id: edge.node?.id,
		position: edge.position,
		episodeNumber: edge.position,
		number: edge.position,
		plot: edge.node?.plot,
	}));

	return { episodes };
}

async function fetchTitleSeasons(titleId: string) {
	const response = await api.v1.media.getTitleSeasons.get({
		query: { tt: titleId },
	});

	if (response.error) {
		return { seasons: [] };
	}

	// The ImdbClient returns { title: { episodes: { displayableSeasons: { edges: [...] } } } }
	// and Eden wraps it in .data, so response.data is that structure
	const { data } = response;

	if (!data?.title?.episodes?.displayableSeasons?.edges) {
		return { seasons: [] };
	}

	const seasons = data.title.episodes.displayableSeasons.edges
		.map((edge) => ({
			id: edge.node?.id,
			season: edge.node?.season,
			text: edge.node?.text,
			number: edge.node?.season ? parseInt(edge.node.season, 10) : undefined,
			seasonNumber: edge.node?.season
				? parseInt(edge.node.season, 10)
				: undefined,
		}))
		.filter((s) => !!s && (!!s.id || s.number !== undefined));

	return { seasons };
}

// Helper function to get all episodes from previous seasons and up to current episode
async function getEpisodesUntil(
	imdbId: string,
	currentSeason: number,
	currentEpisode: number,
	allSeasons: Awaited<ReturnType<typeof fetchTitleSeasons>>["seasons"],
): Promise<Array<{ seasonNumber: number; episodeNumber: number }>> {
	const episodesList: Array<{ seasonNumber: number; episodeNumber: number }> =
		[];

	// Get all seasons before current season
	const previousSeasons = allSeasons.filter((season) => {
		const seasonNum = season.number || season.seasonNumber || 1;
		return seasonNum < currentSeason;
	});

	// Mark all episodes in previous seasons
	for (const season of previousSeasons) {
		const seasonNumber = season.number || season.seasonNumber || 1;

		// Fetch episodes from API
		try {
			const response = await api.v1.media.getTitleEpisodes.get({
				query: { tt: imdbId, seasonNumber },
			});

			if (response.error || !response.data) continue;

			// The ImdbClient returns { title: { episodes: { episodes: { edges: [...] } } } }
			// and Eden wraps it in .data, so response.data is that structure
			const data = response.data;

			if (!data?.title?.episodes?.episodes?.edges) continue;

			for (const edge of data.title.episodes.episodes.edges) {
				const episodeNumber = edge.position;
				episodesList.push({ seasonNumber, episodeNumber });
			}
		} catch (error) {
			console.error(
				`Error fetching episodes for season ${seasonNumber}:`,
				error,
			);
		}
	}

	// Mark episodes 1 through current episode in current season
	for (let epNum = 1; epNum <= currentEpisode; epNum++) {
		episodesList.push({ seasonNumber: currentSeason, episodeNumber: epNum });
	}

	return episodesList;
}

export function SeasonDetailClient({
	id,
	seasonNumber,
}: {
	id: string;
	seasonNumber: number;
}) {
	const { data: details, isLoading: detailsLoading } = useQuery({
		queryKey: ["titleDetails", id],
		queryFn: () => fetchTitleDetails(id),
	});

	const { data: episodes, isLoading: episodesLoading } = useQuery({
		queryKey: ["titleEpisodes", id, seasonNumber],
		queryFn: () => fetchTitleEpisodes(id, seasonNumber),
	});

	const { data: tmdbId } = useQuery({
		queryKey: ["tmdbId", id],
		queryFn: () => fetchTMDBId(id),
		enabled: !!id,
	});

	const { data: seasonPoster, isLoading: seasonPosterLoading } = useQuery({
		queryKey: ["seasonPoster", tmdbId, seasonNumber],
		queryFn: () => (tmdbId ? fetchSeasonImages(tmdbId, seasonNumber) : null),
		enabled: !!tmdbId,
	});

	// Fetch all seasons for the TV show
	const { data: seasonsData } = useQuery({
		queryKey: ["titleSeasons", id],
		queryFn: () => fetchTitleSeasons(id),
		enabled: !!id,
	});

	const { data: session } = useSession();

	// Fetch episode progress for this season
	const { data: progressData } = useQuery({
		queryKey: ["tvProgress", id],
		queryFn: async () => {
			const response = await api.v1.progress.tv.get({
				query: { imdbId: id },
			});
			if (response.error) {
				return { episodes: [] };
			}
			return response.data || { episodes: [] };
		},
		enabled: !!id && !!session?.user,
	});

	// Create a map of watched episodes for quick lookup
	const watchedMap = new Map<string, boolean>();
	if (progressData?.episodes) {
		for (const ep of progressData.episodes) {
			if (ep.seasonNumber === seasonNumber && ep.isWatched) {
				watchedMap.set(`${ep.seasonNumber}-${ep.episodeNumber}`, true);
			}
		}
	}

	const queryClient = useQueryClient();

	// Mutation to toggle episode watched status
	const toggleEpisodeMutation = useMutation({
		mutationFn: async ({
			episodeNumber,
			isWatched,
		}: {
			episodeNumber: number;
			isWatched: boolean;
		}) => {
			const response = await api.v1.progress.episode.post({
				imdbId: id,
				seasonNumber,
				episodeNumber,
				isWatched,
			});
			if (response.error) {
				throw new Error("Failed to update episode progress");
			}
			return response.data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["tvProgress", id] });
			queryClient.invalidateQueries({ queryKey: ["progress", "all"] });
			toast.success("Progress updated");
		},
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : "Failed to update progress",
			);
		},
	});

	// Mutation to mark all episodes up to a certain episode as watched
	const markUntilMutation = useMutation({
		mutationFn: async ({ episodeNumber }: { episodeNumber: number }) => {
			// Get all seasons
			const allSeasons = seasonsData?.seasons || [];

			// Get all episodes from previous seasons and up to current episode
			const episodesList = await getEpisodesUntil(
				id,
				seasonNumber,
				episodeNumber,
				allSeasons,
			);

			if (episodesList.length === 0) {
				throw new Error("No episodes to mark");
			}

			const response = await api.v1.progress["mark-all-tv"].post({
				imdbId: id,
				episodes: episodesList,
				isWatched: true,
			});
			if (response.error) {
				throw new Error("Failed to update progress");
			}
			return response.data;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["tvProgress", id] });
			queryClient.invalidateQueries({ queryKey: ["progress", "all"] });
			toast.success("Episodes marked as watched");
		},
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : "Failed to update progress",
			);
		},
	});

	if (detailsLoading || episodesLoading) {
		return (
			<div className="min-h-screen bg-background p-4">
				<div className="max-w-7xl mx-auto">
					<div className="h-10 w-32 bg-muted rounded animate-pulse mb-6" />
					<div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
						<div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
						<div className="md:col-span-2">
							<div className="h-8 bg-muted rounded animate-pulse w-3/4 mb-4" />
						</div>
					</div>
					<div className="space-y-3">
						{Array.from({ length: 5 }).map((_, i) => (
							<div key={i} className="h-16 bg-muted rounded animate-pulse" />
						))}
					</div>
				</div>
			</div>
		);
	}

	// Extract title from various possible structures
	const getTitle = () => {
		if (!details) return "Unknown Title";

		// Check titleText.text (most common structure)
		if (details.titleText?.text) return details.titleText.text;

		// Check originalTitleText.text as fallback
		if (details.originalTitleText?.text) return details.originalTitleText.text;

		return "Unknown Title";
	};

	const title = getTitle();
	const episodesList =
		episodes?.episodes && Array.isArray(episodes.episodes)
			? episodes.episodes
			: [];

	return (
		<div className="min-h-screen bg-background p-4">
			<div className="max-w-7xl mx-auto">
				<Link
					href={`/media/tv/${id}`}
					className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
				>
					<ArrowLeft className="w-4 h-4" />
					Back to Show
				</Link>

				{/* Poster and Title */}
				<div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
					{/* Poster */}
					<div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
						{seasonPosterLoading ? (
							<div className="flex items-center justify-center h-full text-muted-foreground animate-pulse">
								Loading...
							</div>
						) : seasonPoster ? (
							<Image
								src={seasonPoster}
								alt={`${title} Season ${seasonNumber}`}
								fill
								className="object-cover"
								sizes="(max-width: 768px) 100vw, 33vw"
							/>
						) : (
							<div className="flex items-center justify-center h-full text-muted-foreground">
								No Image
							</div>
						)}
					</div>

					{/* Title */}
					<div className="md:col-span-2">
						<h1 className="text-3xl font-bold mb-2">
							{title} Season {seasonNumber}
						</h1>
						{episodesList.length > 0 && (
							<p className="text-muted-foreground">
								{episodesList.length} episode
								{episodesList.length !== 1 ? "s" : ""}
							</p>
						)}
					</div>
				</div>

				{episodesList.length > 0 ? (
					<div className="space-y-4">
						{episodesList.map((episode, epIndex) => {
							const episodeNumber =
								episode.episodeNumber ||
								episode.number ||
								episode.position ||
								epIndex + 1;
							const episodeTitle = `Episode ${episodeNumber}`;
							const episodePlot =
								episode.plot &&
								typeof episode.plot === "object" &&
								"plotText" in episode.plot &&
								episode.plot.plotText?.plainText
									? episode.plot.plotText.plainText
									: undefined;
							const episodeId =
								episode.id || `episode-${seasonNumber}-${episodeNumber}`;

							const isWatched =
								watchedMap.get(`${seasonNumber}-${episodeNumber}`) || false;

							return (
								<div
									key={episodeId}
									className="flex gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
								>
									{/* Watched status column */}
									{session?.user && (
										<div className="flex items-center justify-center shrink-0">
											<EpisodeWatchedButton
												imdbId={id}
												seasonNumber={seasonNumber}
												episodeNumber={episodeNumber}
												isWatched={isWatched}
												onToggle={(epNum, watched) => {
													toggleEpisodeMutation.mutate({
														episodeNumber: epNum,
														isWatched: watched,
													});
												}}
												onMarkUntil={(epNum) => {
													markUntilMutation.mutate({
														episodeNumber: epNum,
													});
												}}
												isLoading={
													toggleEpisodeMutation.isPending ||
													markUntilMutation.isPending
												}
											/>
										</div>
									)}
									{/* Episode content */}
									<div className="flex-1 min-w-0">
										<div className="flex items-start justify-between gap-2 mb-2">
											<h3 className="font-semibold text-lg">{episodeTitle}</h3>
										</div>
										<p className="text-sm text-muted-foreground leading-relaxed">
											{episodePlot || "no description"}
										</p>
									</div>
								</div>
							);
						})}
					</div>
				) : (
					<div className="text-center py-12">
						<p className="text-muted-foreground">
							No episodes found for this season.
						</p>
					</div>
				)}
			</div>
		</div>
	);
}
