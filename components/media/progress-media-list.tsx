"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { api } from "@/lib/eden";
import { ProgressMediaWithDetails } from "@/server/progress";

interface ProgressMediaCardProps {
	media: ProgressMediaWithDetails;
	onToggleWatched?: () => void;
}

function ProgressMediaCard({ media, onToggleWatched }: ProgressMediaCardProps) {
	const title = media.title || "Unknown";
	const imageUrl = media.imageUrl;
	const isWatched = media.isWatched;

	return (
		<div className="group shrink-0 w-48 space-y-2">
			<div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
				<Link
					href={`/media/${media.mediaType}/${media.imdbId}`}
					className="block h-full"
				>
					{imageUrl ? (
						<Image
							src={imageUrl}
							alt={title}
							fill
							className="object-cover transition-transform group-hover:scale-105"
							sizes="192px"
						/>
					) : (
						<div className="flex items-center justify-center h-full text-muted-foreground">
							No Image
						</div>
					)}
				</Link>
				{media.mediaType === "movie" && (
					<button
						onClick={(e) => {
							e.preventDefault();
							onToggleWatched?.();
						}}
						className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 backdrop-blur-sm rounded-full p-1.5 hover:bg-background"
						title={isWatched ? "Mark as unwatched" : "Mark as watched"}
					>
						{isWatched ? (
							<CheckCircle2 className="w-5 h-5 text-green-500" />
						) : (
							<Circle className="w-5 h-5 text-muted-foreground" />
						)}
					</button>
				)}
			</div>
			<div className="space-y-1">
				<Link href={`/media/${media.mediaType}/${media.imdbId}`}>
					<h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">
						{title}
					</h3>
				</Link>
				<div className="flex items-center gap-2 text-xs text-muted-foreground">
					{media.mediaType === "movie" ? (
						<span className="flex items-center gap-1">
							{isWatched ? (
								<>
									<CheckCircle2 className="w-3 h-3 text-green-500" />
									Watched
								</>
							) : (
								<>
									<Circle className="w-3 h-3" />
									Not watched
								</>
							)}
						</span>
					) : (
						<span>
							{(media.episodesWatchedCount ?? 0) > 0
								? `${media.episodesWatchedCount} episode${
										media.episodesWatchedCount !== 1 ? "s" : ""
									} watched`
								: "Not started"}
						</span>
					)}
				</div>
				{media.year && (
					<p className="text-xs text-muted-foreground">{media.year}</p>
				)}
			</div>
		</div>
	);
}

interface ProgressMediaSectionProps {
	title: string;
	media: ProgressMediaWithDetails[];
	onToggleWatched?: (imdbId: string) => void;
}

function ProgressMediaSection({
	title,
	media,
	onToggleWatched,
}: ProgressMediaSectionProps) {
	if (media.length === 0) {
		return null;
	}

	return (
		<div className="mb-8">
			<h2 className="text-xl font-semibold mb-4">
				{title} ({media.length})
			</h2>
			<div className="flex gap-4 overflow-x-auto pb-4">
				{media.map((item) => (
					<ProgressMediaCard
						key={`${item.imdbId}-${item.mediaType}`}
						media={item}
						onToggleWatched={() => onToggleWatched?.(item.imdbId)}
					/>
				))}
			</div>
		</div>
	);
}

interface ProgressMediaListProps {
	initialProgress: ProgressMediaWithDetails[];
}

export function ProgressMediaList({ initialProgress }: ProgressMediaListProps) {
	const { data: progressData, refetch } = useQuery({
		queryKey: ["progress", "all"],
		queryFn: async () => {
			const response = await api.v1.progress.all.get();
			if (response.error) {
				return {
					movies: [],
					tvShows: [],
				};
			}
			return (
				response.data || {
					movies: [],
					tvShows: [],
				}
			);
		},
	});

	const handleToggleWatched = async (imdbId: string) => {
		// Find the movie progress
		const movie = progressData?.movies.find((p) => p.imdbId === imdbId);
		if (!movie) return;

		const newWatchedStatus = !movie.isWatched;

		const response = await api.v1.progress.movie.put({
			imdbId,
			isWatched: newWatchedStatus,
			title: movie.title ?? "",
			posterUrl: movie.posterUrl ?? "",
		});

		if (!response.error) {
			// Refetch progress
			await refetch();
		}
	};

	// Transform API data to ProgressMediaWithDetails format
	const progress: ProgressMediaWithDetails[] = [
		...(progressData?.movies.map((movie) => ({
			imdbId: movie.imdbId,
			mediaType: "movie" as const,
			isWatched: movie.isWatched,
			updatedAt: movie.updatedAt instanceof Date ? movie.updatedAt.toISOString() : String(movie.updatedAt),
			title: movie.title || undefined,
			imageUrl: movie.posterUrl || undefined,
		})) || []),
		...(progressData?.tvShows.map((show) => ({
			imdbId: show.imdbId,
			mediaType: "tv" as const,
			isWatched: show.isFullyWatched,
			episodesWatchedCount: show.watchedEpisodes,
			updatedAt: show.updatedAt instanceof Date ? show.updatedAt.toISOString() : String(show.updatedAt || ""),
			title: show.title || undefined,
			imageUrl: show.posterUrl || undefined,
		})) || []),
	];

	// Group progress by media type
	const tvShows = progress.filter((p) => p.mediaType === "tv");
	const movies = progress.filter((p) => p.mediaType === "movie");

	if (progress.length === 0) {
		return (
			<div className="min-h-screen bg-background p-4">
				<div className="container mx-auto">
					<h1 className="text-3xl font-bold mb-4">Progress</h1>
					<p className="text-muted-foreground">
						You haven't started watching anything yet. Start watching movies and
						TV shows to track your progress here!
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-background p-4">
			<div className="container mx-auto">
				<h1 className="text-3xl font-bold mb-6">Progress</h1>
				<ProgressMediaSection
					title="TV Shows"
					media={tvShows}
					onToggleWatched={handleToggleWatched}
				/>
				<ProgressMediaSection
					title="Movies"
					media={movies}
					onToggleWatched={handleToggleWatched}
				/>
			</div>
		</div>
	);
}
