import Image from "next/image";
import Link from "next/link";

export function MediaCard({ item, type, priority = false }: { item: any; type: "tv" | "movie"; priority?: boolean }) {
  const media = item.node;
  const imageUrl = media.primaryImage?.url;
  const title = media.titleText?.text;
  const year = media.releaseYear?.year;
  const rank = media.meterRanking?.currentRank;

  return (
    <Link href={`/media/${type}/${media.id}`} className="shrink-0 w-48 space-y-2 group cursor-pointer block">
      <div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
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
        {rank && (
          <div className="absolute top-2 left-2 bg-background/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-semibold">
            #{rank}
          </div>
        )}
      </div>
      <div className="space-y-1">
        <h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">{title}</h3>
        {year && <p className="text-xs text-muted-foreground">{year}</p>}
      </div>
    </Link>
  );
}
