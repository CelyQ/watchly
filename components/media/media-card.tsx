"use client";

import Image from "next/image";
import Link from "next/link";
import { LikeButton } from "./like-button";

export function MediaCard({
  item,
  type,
  priority = false,
  initialLiked,
}: {
  item: any;
  type: "tv" | "movie";
  priority?: boolean;
  initialLiked?: boolean;
}) {
  const media = item.node;
  const imageUrl = media.primaryImage?.url;
  const title = media.titleText?.text;
  const year = media.releaseYear?.year;
  const rank = media.meterRanking?.currentRank;
  const imdbId = media.id;

  return (
    <div className="shrink-0 w-48 space-y-2 group">
      <div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
        <Link href={`/media/${type}/${imdbId}`} className="block h-full">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={title || type === "tv" ? "TV Show" : "Movie"}
              fill
              priority={priority}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              className="object-cover transition-transform group-hover:scale-105"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 192px"
              quality={85}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">No Image</div>
          )}
        </Link>
        {rank && (
          <div className="absolute top-2 left-2 bg-background/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-semibold">
            #{rank}
          </div>
        )}
        <div
          className={`absolute top-2 right-2 transition-opacity ${
            initialLiked ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <LikeButton
            imdbId={imdbId}
            mediaType={type}
            className="shadow-lg bg-background/80 backdrop-blur-sm rounded-full p-1"
            initialLiked={initialLiked}
          />
        </div>
      </div>
      <div className="space-y-1">
        <Link href={`/media/${type}/${imdbId}`}>
          <h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">{title}</h3>
        </Link>
        {year && <p className="text-xs text-muted-foreground">{year}</p>}
      </div>
    </div>
  );
}
