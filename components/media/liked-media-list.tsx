"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { api } from "@/lib/eden";
import { LikedMediaWithDetails } from "@/server/likes";
import { LikeButton } from "./like-button";

function LikedMediaCardSkeleton() {
	return (
		<div className="shrink-0 w-48 space-y-2">
			<div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
			<div className="h-4 bg-muted rounded animate-pulse w-3/4" />
			<div className="h-3 bg-muted rounded animate-pulse w-1/2" />
		</div>
	);
}

function LikedMediaSectionSkeleton() {
	return (
		<div className="mb-8">
			<div className="h-7 w-48 bg-muted rounded mb-4 animate-pulse" />
			<div className="flex gap-4 overflow-x-auto pb-4">
				{Array.from({ length: 6 }).map((_, i) => (
					<LikedMediaCardSkeleton key={i} />
				))}
			</div>
		</div>
	);
}

interface LikedMediaCardProps {
	like: LikedMediaWithDetails;
}

function LikedMediaCard({ like }: LikedMediaCardProps) {
	const title = like.title || "Unknown";
	const imageUrl = like.imageUrl;

	return (
		<div className="group shrink-0 w-48 space-y-2">
			<div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
				<Link
					href={`/media/${like.mediaType}/${like.imdbId}`}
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
				<div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
					<LikeButton
						imdbId={like.imdbId}
						mediaType={like.mediaType}
						className="shadow-lg bg-background/80 backdrop-blur-sm rounded-full p-1"
						initialLiked={true}
					/>
				</div>
			</div>
			<div className="space-y-1">
				<Link href={`/media/${like.mediaType}/${like.imdbId}`}>
					<h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">
						{title}
					</h3>
				</Link>
				<div className="flex items-center gap-2 text-xs text-muted-foreground">
					<span>{like.mediaType === "movie" ? "Movie" : "TV"}</span>
					{like.year && <span>• {like.year}</span>}
				</div>
			</div>
		</div>
	);
}

interface LikedMediaListProps {
	initialLikes: LikedMediaWithDetails[];
}

function LikedMediaSection({
	title,
	likes,
}: {
	title: string;
	likes: LikedMediaWithDetails[];
}) {
	if (likes.length === 0) {
		return null;
	}

	return (
		<div className="mb-8">
			<h2 className="text-xl font-semibold mb-4">
				{title} ({likes.length})
			</h2>
			<div className="flex gap-4 overflow-x-auto pb-4">
				{likes.map((like) => (
					<LikedMediaCard key={like.id} like={like} />
				))}
			</div>
		</div>
	);
}

export function LikedMediaListSkeleton() {
	return (
		<div className="min-h-screen bg-background p-4">
			<div className="container mx-auto">
				<div className="h-9 w-32 bg-muted rounded mb-6 animate-pulse" />
				<LikedMediaSectionSkeleton />
				<LikedMediaSectionSkeleton />
			</div>
		</div>
	);
}

export function LikedMediaList({ initialLikes }: LikedMediaListProps) {
	// Use useQuery with initialData from server-side fetch
	// When cache is invalidated (e.g., by LikeButton), it will refetch
	const { data: likesData, isLoading } = useQuery({
		queryKey: ["likes"],
		queryFn: async () => {
			const response = await api.v1.likes.list.get();
			if (response.error) {
				return { likes: initialLikes };
			}
			const apiLikes = response.data?.likes || [];
			// Transform API response to match LikedMediaWithDetails format
			// Note: API only returns basic like data, so we merge with initialLikes to preserve enriched data
			const transformedLikes: LikedMediaWithDetails[] = apiLikes.map(
				(apiLike) => {
					// Try to find matching enriched data from initialLikes
					const enriched = initialLikes.find((il) => il.id === apiLike.id);
					return {
						id: apiLike.id,
						userId: apiLike.userId,
						imdbId: apiLike.imdbId,
						mediaType: apiLike.mediaType,
						createdAt:
							typeof apiLike.createdAt === "string"
								? apiLike.createdAt
								: new Date(apiLike.createdAt).toISOString(),
						// Use enriched data if available, otherwise undefined
						title: enriched?.title,
						imageUrl: enriched?.imageUrl,
						year: enriched?.year,
					};
				},
			);
			return { likes: transformedLikes };
		},
		initialData: { likes: initialLikes },
	});

	// Show skeleton during initial load (without initialData)
	if (isLoading && !initialLikes.length) {
		return <LikedMediaListSkeleton />;
	}

	// Use query data if available, otherwise fall back to initialLikes
	const likes = likesData?.likes || initialLikes;

	// Split likes by media type (already sorted by createdAt desc from backend)
	const tvShows = likes.filter((like) => like.mediaType === "tv");
	const movies = likes.filter((like) => like.mediaType === "movie");

	if (likes.length === 0) {
		return (
			<div className="min-h-screen bg-background p-4">
				<div className="container mx-auto">
					<h1 className="text-3xl font-bold mb-4">Liked</h1>
					<p className="text-muted-foreground">
						You haven't liked any media yet. Start liking movies and TV shows to
						see them here!
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-background p-4">
			<div className="container mx-auto">
				<h1 className="text-3xl font-bold mb-6">Liked</h1>
				<LikedMediaSection title="TV Shows" likes={tvShows} />
				<LikedMediaSection title="Movies" likes={movies} />
			</div>
		</div>
	);
}
