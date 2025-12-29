"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { api } from "@/lib/eden";
import type { GetTitleDetailsResponse } from "@/types/imdb.type";
import { LikeButton } from "./like-button";
import { MarkAllButton } from "./mark-all-button";
import { SeasonCard } from "./season-card";

async function fetchTitleDetails(titleId: string) {
	try {
		const response = await api.v1.media.getTitleDetails.get({
			query: { tt: titleId },
		});

		if (response.error) {
			throw new Error(`API error: ${response.error.status}`);
		}

		const { data } = response as { data: GetTitleDetailsResponse["data"] };

		if (!data?.title)
			throw new Error(`Invalid response structure for title ${titleId}`);

		return data.title;
	} catch (error) {
		console.error("Error fetching title details:", error);
		throw error;
	}
}

async function fetchTitleCast(titleId: string) {
	try {
		const response = await api.v1.media.getFullCastCrew.get({
			query: { tt: titleId },
		});

		if (response.error) {
			return { credits: { edges: [] } };
		}

		const { data } = response;
		if (
			!data ||
			!data.title ||
			!data.title.credits ||
			!data.title.credits.edges
		) {
			return { credits: { edges: [] } };
		}

		return { credits: { edges: data.title.credits.edges } };
	} catch (error) {
		console.error("Error fetching title cast:", error);
		return { credits: { edges: [] } };
	}
}

export async function fetchTitleSeasons(titleId: string) {
	const response = await api.v1.media.getTitleSeasons.get({
		query: { tt: titleId },
	});

	if (response.error) {
		return { seasons: [] };
	}

	// The ImdbClient returns { title: { episodes: { displayableSeasons: { edges: [...] } } } }
	// and Eden wraps it in .data, so response.data is that structure
	const { data } = response;

	if (
		!data ||
		!data.title ||
		!data.title.episodes ||
		!data.title.episodes.displayableSeasons ||
		!data.title.episodes.displayableSeasons.edges
	) {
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

async function fetchTitlePlot(titleId: string): Promise<string | null> {
	try {
		const response = await api.v1.media.getTitlePlot.get({
			query: { tt: titleId },
		});

		if (response.error) throw new Error(`API error: ${response.error.status}`);

		const { data } = response;
		if (!data || !data.title || !data.title.plot) return null;
		return data.title.plot.plotText.plainText;
	} catch (error) {
		console.error("Error fetching title plot:", error);
		return null;
	}
}

export function MediaDetailClient({ id }: { id: string }) {
	const {
		data: details,
		isLoading: detailsLoading,
		error: detailsError,
	} = useQuery({
		queryKey: ["titleDetails", id],
		queryFn: () => fetchTitleDetails(id),
	});

	// Determine media type from details
	const mediaType: "tv" | "movie" =
		details?.titleType?.isSeries || details?.titleType?.canHaveEpisodes
			? "tv"
			: "movie";

	const { data: cast, isLoading: castLoading } = useQuery({
		queryKey: ["titleCast", id],
		queryFn: () => fetchTitleCast(id),
		enabled: !!details,
	});

	const { data: seasons, isLoading: seasonsLoading } = useQuery({
		queryKey: ["titleSeasons", id],
		queryFn: () => fetchTitleSeasons(id),
		enabled: !!details && mediaType === "tv",
	});

	const { data: plotText } = useQuery({
		queryKey: ["titlePlot", id],
		queryFn: () => fetchTitlePlot(id),
		enabled: !!details,
	});

	// Fetch progress for TV shows
	const { data: progressData } = useQuery({
		queryKey: ["tvProgress", id],
		queryFn: async () => {
			const response = await api.v1.progress.tv.get({
				query: { imdbId: id },
			});
			if (response.error) {
				return { episodes: [], tvShowProgress: null };
			}
			return response.data || { episodes: [], tvShowProgress: null };
		},
		enabled: !!details && mediaType === "tv",
	});

	const queryClient = useQueryClient();
	const { data: session } = useSession();

	// Mark all episodes mutation
	const markAllMutation = useMutation({
		mutationFn: async ({
			episodesList,
			isWatched,
		}: {
			episodesList: Array<{ seasonNumber: number; episodeNumber: number }>;
			isWatched: boolean;
		}) => {
			const response = await api.v1.progress["mark-all-tv"].post({
				imdbId: id,
				episodes: episodesList,
				isWatched,
			});
			if (response.error) {
				const errorMessage =
					response.error.value?.message || "Failed to update progress";
				console.error("Progress update error:", response.error);
				throw new Error(errorMessage);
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

	if (detailsLoading) {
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

	if (detailsError) {
		return (
			<div className="min-h-screen bg-background p-4">
				<div className="max-w-7xl mx-auto">
					<Link
						href="/"
						className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
					>
						<ArrowLeft className="w-4 h-4" />
						Back to Home
					</Link>
					<div className="text-center py-12">
						<h1 className="text-2xl font-semibold mb-2">Error loading media</h1>
						<p className="text-muted-foreground">
							{detailsError instanceof Error
								? detailsError.message
								: "An error occurred while fetching media details."}
						</p>
					</div>
				</div>
			</div>
		);
	}

	if (!detailsLoading && !details) {
		return (
			<div className="min-h-screen bg-background p-4">
				<div className="max-w-7xl mx-auto">
					<Link
						href="/"
						className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
					>
						<ArrowLeft className="w-4 h-4" />
						Back to Home
					</Link>
					<div className="text-center py-12">
						<h1 className="text-2xl font-semibold mb-2">Media not found</h1>
						<p className="text-muted-foreground">
							The media you're looking for doesn't exist.
						</p>
					</div>
				</div>
			</div>
		);
	}

	if (!details) return null;

	// Extract properties from API response
	const title =
		details.titleText?.text ||
		details.originalTitleText?.text ||
		"Unknown Title";
	const imageUrl = details.primaryImage?.url;
	const year = details.releaseYear?.year;
	const runtime = details.runtime?.seconds
		? `${Math.floor(details.runtime.seconds / 60)} min`
		: null;

	// Extract additional information
	const originalTitle = details.originalTitleText?.text;
	const releaseDate = details.releaseDate;
	const releaseDateFormatted =
		releaseDate?.year && releaseDate?.month && releaseDate?.day
			? new Date(
					releaseDate.year,
					releaseDate.month - 1,
					releaseDate.day,
				).toLocaleDateString("en-US", {
					year: "numeric",
					month: "long",
					day: "numeric",
				})
			: null;
	const countriesOfOrigin =
		details.countriesOfOrigin?.countries
			?.map((c) => c.text || c.id)
			.filter((c): c is string => !!c) || [];
	const filmingLocations =
		details.filmingLocations?.edges
			?.map((edge) => edge.node?.displayableProperty?.value?.plainText)
			.filter((loc): loc is string => !!loc) || [];
	const spokenLanguages =
		details.spokenLanguages?.spokenLanguages
			?.map((lang) => lang.text || lang.id)
			.filter((lang): lang is string => !!lang) || [];
	const akas =
		details.akas?.edges
			?.map((aka) => aka.node?.displayableProperty?.value?.plainText)
			.filter((aka): aka is string => !!aka) || [];
	const officialLinks =
		details.officialLinks?.edges
			?.map((edge) => edge.node)
			.filter((link) => !!link) || [];

	// Extract cast list from API response
	const castList =
		cast && "credits" in cast && cast.credits?.edges ? cast.credits.edges : [];

	const seasonsList =
		seasons &&
		typeof seasons === "object" &&
		"seasons" in seasons &&
		Array.isArray(seasons.seasons)
			? seasons.seasons
			: Array.isArray(seasons)
				? seasons
				: [];

	return (
		<div className="min-h-screen bg-background p-4">
			<div className="max-w-7xl mx-auto">
				<Link
					href="/"
					className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
				>
					<ArrowLeft className="w-4 h-4" />
					Back to Home
				</Link>

				<div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
					{/* Poster */}
					<div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
						{imageUrl ? (
							<Image
								src={imageUrl}
								alt={title}
								fill
								priority
								className="object-cover"
								sizes="(max-width: 768px) 100vw, 33vw"
							/>
						) : (
							<div className="flex items-center justify-center h-full text-muted-foreground">
								No Image
							</div>
						)}
					</div>

					{/* Details */}
					<div className="md:col-span-2 space-y-4">
						<div>
							<div className="flex items-start justify-between gap-4 mb-2">
								<h1 className="text-3xl font-bold">{title}</h1>
								<LikeButton imdbId={id} mediaType={mediaType} />
							</div>
							<div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
								{year && <span>{year}</span>}
								{runtime && mediaType === "movie" && <span>• {runtime}</span>}
							</div>
						</div>

						{plotText && (
							<div>
								<h2 className="text-lg font-semibold mb-2">Plot</h2>
								<p className="text-muted-foreground leading-relaxed">
									{plotText}
								</p>
							</div>
						)}
					</div>
				</div>

				{/* Additional Information */}
				<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
					{originalTitle && originalTitle !== title && (
						<div>
							<h3 className="text-sm font-semibold text-muted-foreground mb-1">
								Original Title
							</h3>
							<p className="text-foreground">{originalTitle}</p>
						</div>
					)}

					{releaseDateFormatted && (
						<div>
							<h3 className="text-sm font-semibold text-muted-foreground mb-1">
								Release Date
							</h3>
							<p className="text-foreground">{releaseDateFormatted}</p>
						</div>
					)}

					{countriesOfOrigin.length > 0 && (
						<div>
							<h3 className="text-sm font-semibold text-muted-foreground mb-1">
								Countries of Origin
							</h3>
							<p className="text-foreground">{countriesOfOrigin.join(", ")}</p>
						</div>
					)}

					{filmingLocations.length > 0 && (
						<div className="md:col-span-2">
							<h3 className="text-sm font-semibold text-muted-foreground mb-1">
								Filming Locations
							</h3>
							<p className="text-foreground">{filmingLocations.join(", ")}</p>
						</div>
					)}
				</div>

				{/* Cast Section */}
				{castLoading ? (
					<div className="mb-8">
						<h2 className="text-2xl font-semibold mb-4">Cast</h2>
						<div className="flex gap-4 overflow-x-auto pb-4">
							{Array.from({ length: 6 }).map((_, i) => (
								<div key={i} className="shrink-0 w-32 space-y-2">
									<div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
									<div className="h-4 bg-muted rounded animate-pulse" />
								</div>
							))}
						</div>
					</div>
				) : (
					castList.length > 0 && (
						<div className="mb-8">
							<h2 className="text-2xl font-semibold mb-4">Cast</h2>
							<div className="flex gap-4 overflow-x-auto pb-4">
								{castList.slice(0, 20).map((edge, index) => {
									const name = edge.node?.name?.nameText?.text || "Unknown";
									const character = edge.node?.characters?.[0]?.name || null;
									const imageUrl = edge.node?.name?.primaryImage?.url || null;
									const personId = edge.node?.name?.id || `cast-${index}`;

									return (
										<div key={personId} className="shrink-0 w-32 space-y-2">
											<div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
												{imageUrl ? (
													<Image
														src={imageUrl}
														alt={name}
														fill
														className="object-cover"
														sizes="128px"
													/>
												) : (
													<div className="flex items-center justify-center h-full text-muted-foreground text-xs">
														No Image
													</div>
												)}
											</div>
											<div>
												<p className="font-medium text-sm line-clamp-1">
													{name}
												</p>
												{character && (
													<p className="text-xs text-muted-foreground line-clamp-1">
														{character}
													</p>
												)}
											</div>
										</div>
									);
								})}
							</div>
						</div>
					)
				)}

				{/* Seasons and Episodes Section (TV Shows only) */}
				{mediaType === "tv" && (
					<div className="mb-8">
						<div className="flex items-center justify-between mb-6">
							<h2 className="text-2xl font-semibold">Seasons</h2>
							{seasonsList.length > 0 && session?.user && (
								<MarkAllButton
									imdbId={id}
									seasons={seasonsList}
									progress={progressData?.episodes || []}
									episodesPerSeason={
										progressData?.tvShowProgress?.episodesPerSeason
									}
									onMarkAll={async (episodesList, isWatched) => {
										await markAllMutation.mutateAsync({
											episodesList,
											isWatched,
										});
									}}
									isLoading={markAllMutation.isPending}
								/>
							)}
						</div>
						{seasonsLoading ? (
							<div className="flex gap-4 overflow-x-auto pb-4">
								{Array.from({ length: 6 }).map((_, i) => (
									<div key={i} className="shrink-0 w-48 space-y-2">
										<div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
										<div className="h-4 bg-muted rounded animate-pulse w-3/4" />
										<div className="h-3 bg-muted rounded animate-pulse w-1/2" />
									</div>
								))}
							</div>
						) : seasonsList.length > 0 ? (
							<div className="flex gap-4 overflow-x-auto pb-4">
								{seasonsList.map((season, index) => {
									const seasonNumber =
										season.number || season.seasonNumber || index + 1;
									const seasonId = season.id || `season-${seasonNumber}`;

									return (
										<SeasonCard
											key={seasonId}
											seasonNumber={seasonNumber}
											imdbId={id}
											episodeCount={season.episodes?.length}
										/>
									);
								})}
							</div>
						) : (
							<p className="text-muted-foreground">
								No seasons information available.
							</p>
						)}
					</div>
				)}
			</div>
		</div>
	);
}
