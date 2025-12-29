"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/eden";
import { LikeButton } from "./like-button";

interface RecommendedTitle {
	id: string;
	titleText: {
		text: string;
	};
	primaryImage: {
		url: string;
	} | null;
	releaseYear: {
		year: number;
	} | null;
	titleType: {
		id: string;
		isSeries: boolean;
	};
	score: number;
	matchedGenres: string[];
	matchedKeywords: string[];
	reason: string;
}

interface RecommendationSection {
	type: "because_you_liked" | "top_genres" | "trending";
	title: string;
	subtitle: string;
	recommendations: RecommendedTitle[];
}

async function fetchRecommendations() {
	const response = await api.v1.media.getRecommendations.get({
		query: { limit: 20 },
	});

	return (
		response?.data || { sections: [], topGenres: [], hasProfile: false }
	);
}

function NotInterestedButton({
	imdbId,
	mediaType,
	onSuccess,
}: {
	imdbId: string;
	mediaType: "movie" | "tv";
	onSuccess: () => void;
}) {
	const queryClient = useQueryClient();

	const mutation = useMutation({
		mutationFn: async () => {
			const response = await api.v1.media.notInterested.post({
				imdbId,
				mediaType,
			});
			return response.data;
		},
		onSuccess: () => {
			toast.success("Got it! We won't recommend this again.");
			queryClient.invalidateQueries({ queryKey: ["recommendations"] });
			onSuccess();
		},
		onError: () => {
			toast.error("Failed to update preferences");
		},
	});

	return (
		<button
			onClick={(e) => {
				e.preventDefault();
				e.stopPropagation();
				mutation.mutate();
			}}
			disabled={mutation.isPending}
			className="p-1.5 rounded-full bg-background/80 backdrop-blur-sm shadow-lg hover:bg-background transition-colors"
			title="Not interested"
			type="button"
		>
			<X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
		</button>
	);
}

function RecommendationCard({
	item,
	priority = false,
	initialLiked,
}: {
	item: RecommendedTitle;
	priority?: boolean;
	initialLiked?: boolean;
}) {
	const [isHidden, setIsHidden] = useState(false);
	const imageUrl = item.primaryImage?.url;
	const title = item.titleText?.text;
	const year = item.releaseYear?.year;
	const imdbId = item.id;
	const mediaType = item.titleType.isSeries ? "tv" : "movie";

	if (isHidden) return null;

	return (
		<div className="shrink-0 w-48 space-y-2 group">
			<div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
				<Link href={`/media/${mediaType}/${imdbId}`} className="block h-full">
					{imageUrl ? (
						<Image
							src={imageUrl}
							alt={title || "Recommendation"}
							fill
							priority={priority}
							loading={priority ? "eager" : "lazy"}
							fetchPriority={priority ? "high" : "auto"}
							className="object-cover transition-transform group-hover:scale-105"
							sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 192px"
							quality={85}
						/>
					) : (
						<div className="flex items-center justify-center h-full text-muted-foreground">
							No Image
						</div>
					)}
				</Link>
				{/* Reason badge */}
				<div className="absolute top-2 left-2 bg-emerald-500/90 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] font-medium text-white max-w-[140px] truncate">
					{item.reason}
				</div>
				{/* Action buttons - top right */}
				<div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
					<NotInterestedButton
						imdbId={imdbId}
						mediaType={mediaType}
						onSuccess={() => setIsHidden(true)}
					/>
					<LikeButton
						imdbId={imdbId}
						mediaType={mediaType}
						className="shadow-lg bg-background/80 backdrop-blur-sm rounded-full p-1.5"
						initialLiked={initialLiked}
					/>
				</div>
			</div>
			<div className="space-y-1">
				<Link href={`/media/${mediaType}/${imdbId}`}>
					<h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">
						{title}
					</h3>
				</Link>
				{year && <p className="text-xs text-muted-foreground">{year}</p>}
				{/* Genre tags */}
				{item.matchedGenres.length > 0 && (
					<div className="flex flex-wrap gap-1">
						{item.matchedGenres.map((genre) => (
							<span
								key={genre}
								className="text-[10px] px-1.5 py-0.5 bg-primary/10 text-primary rounded"
							>
								{genre}
							</span>
						))}
					</div>
				)}
			</div>
		</div>
	);
}

function SectionSkeleton() {
	return (
		<div className="mb-8">
			<div className="h-7 w-64 bg-muted rounded mb-2 animate-pulse" />
			<div className="h-4 w-48 bg-muted/60 rounded mb-4 animate-pulse" />
			<div className="overflow-x-auto pb-4">
				<div className="flex gap-4">
					{Array.from({ length: 10 }).map((_, i) => (
						<div key={i} className="shrink-0 w-48 space-y-2">
							<div className="aspect-2/3 bg-muted rounded-lg animate-pulse" />
							<div className="h-4 bg-muted rounded animate-pulse w-3/4" />
							<div className="h-3 bg-muted rounded animate-pulse w-1/2" />
						</div>
					))}
				</div>
			</div>
		</div>
	);
}

function RecommendationsListSkeleton() {
	return (
		<>
			<SectionSkeleton />
			<SectionSkeleton />
		</>
	);
}

function RecommendationSectionComponent({
	section,
	initialLikedStatus,
}: {
	section: RecommendationSection;
	initialLikedStatus?: Record<string, boolean>;
}) {
	// Section-specific styling
	const getSectionIcon = () => {
		switch (section.type) {
			case "because_you_liked":
				return (
					<svg
						className="w-5 h-5 text-rose-500"
						fill="currentColor"
						viewBox="0 0 20 20"
						aria-hidden="true"
					>
						<title>Heart</title>
						<path
							fillRule="evenodd"
							d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"
							clipRule="evenodd"
						/>
					</svg>
				);
			case "top_genres":
				return (
					<svg
						className="w-5 h-5 text-amber-500"
						fill="currentColor"
						viewBox="0 0 20 20"
						aria-hidden="true"
					>
						<title>Star</title>
						<path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
					</svg>
				);
			case "trending":
				return (
					<svg
						className="w-5 h-5 text-blue-500"
						fill="currentColor"
						viewBox="0 0 20 20"
						aria-hidden="true"
					>
						<title>Trending</title>
						<path
							fillRule="evenodd"
							d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z"
							clipRule="evenodd"
						/>
					</svg>
				);
		}
	};

	return (
		<div className="mb-8">
			<div className="mb-4 flex items-start gap-2">
				{getSectionIcon()}
				<div>
					<h2 className="text-xl font-semibold">{section.title}</h2>
					<p className="text-sm text-muted-foreground">{section.subtitle}</p>
				</div>
			</div>
			<div className="overflow-x-auto pb-4">
				<div className="flex gap-4">
					{section.recommendations.map((rec, index) => {
						const initialLiked = initialLikedStatus?.[rec.id] ?? false;
						return (
							<RecommendationCard
								key={rec.id}
								item={rec}
								priority={index < 3}
								initialLiked={initialLiked}
							/>
						);
					})}
				</div>
			</div>
		</div>
	);
}

function RecommendationsListClient({
	initialLikedStatus,
}: {
	initialLikedStatus?: Record<string, boolean>;
}) {
	const { data, isLoading } = useQuery({
		queryKey: ["recommendations"],
		queryFn: fetchRecommendations,
		staleTime: 1000 * 60 * 5, // 5 minutes
	});

	if (isLoading) {
		return <RecommendationsListSkeleton />;
	}

	if (!data?.hasProfile || data.sections.length === 0) {
		return null;
	}

	return (
		<>
			{data.sections.map((section) => (
				<RecommendationSectionComponent
					key={section.type}
					section={section}
					initialLikedStatus={initialLikedStatus}
				/>
			))}
		</>
	);
}

export function RecommendationsListWithSuspense({
	initialLikedStatus,
}: {
	initialLikedStatus?: Record<string, boolean>;
}) {
	return (
		<Suspense fallback={<RecommendationsListSkeleton />}>
			<RecommendationsListClient initialLikedStatus={initialLikedStatus} />
		</Suspense>
	);
}
