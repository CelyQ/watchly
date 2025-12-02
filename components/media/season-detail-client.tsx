"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/eden";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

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

async function fetchSeasonImages(tmdbId: number, seasonNumber: number): Promise<string | null> {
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

interface TitleText {
  text?: string;
}

interface PlotText {
  plainText?: string;
}

interface ImageData {
  url?: string;
}

interface RatingsSummary {
  aggregateRating?: number;
  voteCount?: number;
  totalVotes?: number;
  rating?: number;
}

interface Episode {
  id?: string;
  episodeNumber?: number;
  number?: number;
  position?: number;
  titleText?: TitleText;
  title?: string;
  plot?:
    | {
        plotText?: {
          plainText?: string;
        };
      }
    | PlotText
    | { plotText?: PlotText; plainText?: string }
    | string;
  primaryImage?: ImageData;
  image?: ImageData;
  ratingsSummary?: RatingsSummary;
  rating?: number;
}

interface EpisodesResponse {
  data?: {
    title?: {
      episodes?: {
        episodes?: {
          edges?: Array<{
            node?: Episode;
            position?: number;
          }>;
        };
      };
    };
  };
  title?: {
    episodes?: {
      episodes?: {
        edges?: Array<{
          node?: Episode;
          position?: number;
        }>;
      };
    };
  };
  episodes?:
    | {
        episodes?: {
          edges?: Array<{
            node?: Episode;
            position?: number;
          }>;
        };
      }
    | Episode[];
}

interface TitleDetails {
  titleText?: TitleText;
  title?: TitleText | string;
  name?: string;
}

async function fetchTitleDetails(titleId: string): Promise<TitleDetails> {
  try {
    const response = await api.imdb.getTitleDetails.get({
      query: { titleId },
    });

    if (response.error) {
      throw new Error(`API error: ${response.error.status}`);
    }

    const responseData = response.data as {
      data?: { title?: TitleDetails; data?: { title?: TitleDetails } };
      title?: TitleDetails;
      titleText?: TitleText;
      primaryImage?: ImageData;
    };

    let data: TitleDetails | undefined;

    if (responseData && typeof responseData === "object") {
      if (
        "data" in responseData &&
        responseData.data &&
        typeof responseData.data === "object" &&
        "data" in responseData.data &&
        responseData.data.data &&
        typeof responseData.data.data === "object" &&
        "title" in responseData.data.data
      ) {
        data = responseData.data.data.title as TitleDetails;
      } else if (
        "data" in responseData &&
        responseData.data &&
        typeof responseData.data === "object" &&
        "title" in responseData.data
      ) {
        data = responseData.data.title as TitleDetails;
      } else if ("title" in responseData && responseData.title && typeof responseData.title === "object") {
        data = responseData.title as TitleDetails;
      } else if ("titleText" in responseData || "primaryImage" in responseData) {
        data = responseData as TitleDetails;
      } else if ("result" in responseData && responseData.result && typeof responseData.result === "object") {
        if ("title" in responseData.result) {
          data = (responseData.result as { title: TitleDetails }).title;
        } else if ("titleText" in responseData.result || "primaryImage" in responseData.result) {
          data = responseData.result as TitleDetails;
        }
      }
    }

    if (!data || (typeof data === "object" && Object.keys(data).length === 0)) {
      throw new Error(`Invalid response structure for title ${titleId}`);
    }

    return data;
  } catch (error) {
    console.error("Error fetching title details:", error);
    throw error;
  }
}

async function fetchTitleEpisodes(titleId: string, seasonNumber: number): Promise<EpisodesResponse> {
  const response = await api.imdb.getTitleEpisodes.get({
    query: { titleId, seasonNumber },
  });

  if (response.error) {
    return { episodes: [] };
  }

  const responseData = response.data as
    | EpisodesResponse
    | { data?: EpisodesResponse; result?: EpisodesResponse }
    | Episode[];

  if (!responseData || typeof responseData !== "object") {
    return { episodes: [] };
  }

  if ("data" in responseData && responseData.data && typeof responseData.data === "object") {
    const innerData = responseData.data;
    if ("title" in innerData && innerData.title && typeof innerData.title === "object") {
      const title = innerData.title;
      if ("episodes" in title && title.episodes && typeof title.episodes === "object") {
        const episodesObj = title.episodes;
        if ("episodes" in episodesObj && episodesObj.episodes && typeof episodesObj.episodes === "object") {
          const episodes: Episode[] =
            (episodesObj.episodes.edges
              ?.map(edge => ({
                id: edge.node?.id,
                position: edge.position || edge.node?.position,
                episodeNumber: edge.position || edge.node?.position,
                number: edge.position || edge.node?.position,
                plot: edge.node?.plot,
                titleText: edge.node?.titleText,
                title: edge.node?.title,
                primaryImage: edge.node?.primaryImage,
                image: edge.node?.image,
                ratingsSummary: edge.node?.ratingsSummary,
                rating: edge.node?.rating,
              }))
              .filter(e => !!e) as Episode[]) || [];
          return { episodes };
        }
      }
    }
  }

  if ("title" in responseData && responseData.title && typeof responseData.title === "object") {
    const title = responseData.title;
    if ("episodes" in title && title.episodes && typeof title.episodes === "object") {
      const episodesObj = title.episodes;
      if ("episodes" in episodesObj && episodesObj.episodes && typeof episodesObj.episodes === "object") {
        const episodes: Episode[] =
          (episodesObj.episodes.edges
            ?.map(edge => ({
              id: edge.node?.id,
              position: edge.position || edge.node?.position,
              episodeNumber: edge.position || edge.node?.position,
              number: edge.position || edge.node?.position,
              plot: edge.node?.plot,
              titleText: edge.node?.titleText,
              title: edge.node?.title,
              primaryImage: edge.node?.primaryImage,
              image: edge.node?.image,
              ratingsSummary: edge.node?.ratingsSummary,
              rating: edge.node?.rating,
            }))
            .filter(e => !!e) as Episode[]) || [];
        return { episodes };
      }
    }
  }

  if (Array.isArray(responseData)) return { episodes: responseData };
  if ("episodes" in responseData && Array.isArray(responseData.episodes)) {
    return { episodes: responseData.episodes };
  }

  return { episodes: [] };
}

export function SeasonDetailClient({ id, seasonNumber }: { id: string; seasonNumber: number }) {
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

  const title =
    details?.titleText?.text ||
    (typeof details?.title === "object" && details.title !== null && "text" in details.title
      ? details.title.text
      : undefined) ||
    (typeof details?.titleText === "string" ? details.titleText : undefined) ||
    (typeof details?.title === "string" ? details.title : undefined) ||
    details?.name ||
    "Unknown Title";

  const episodesList: Episode[] =
    episodes && "episodes" in episodes && Array.isArray(episodes.episodes) ? episodes.episodes : [];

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
              <div className="flex items-center justify-center h-full text-muted-foreground">No Image</div>
            )}
          </div>

          {/* Title */}
          <div className="md:col-span-2">
            <h1 className="text-3xl font-bold mb-2">
              {title} Season {seasonNumber}
            </h1>
            {episodesList.length > 0 && (
              <p className="text-muted-foreground">
                {episodesList.length} episode{episodesList.length !== 1 ? "s" : ""}
              </p>
            )}
          </div>
        </div>

        {episodesList.length > 0 ? (
          <div className="space-y-4">
            {episodesList.map((episode, epIndex) => {
              const episodeNumber = episode.episodeNumber || episode.number || episode.position || epIndex + 1;
              const rawTitle = episode.titleText?.text || episode.title;
              // Check if title already starts with "Episode" to avoid duplication
              const episodeTitle = rawTitle?.startsWith("Episode") 
                ? rawTitle 
                : rawTitle || `Episode ${episodeNumber}`;
              
              // Only prepend "Episode X: " if the title doesn't already start with "Episode"
              const displayTitle = episodeTitle.startsWith("Episode")
                ? episodeTitle
                : `Episode ${episodeNumber}: ${episodeTitle}`;
              
              const episodePlot =
                typeof episode.plot === "string"
                  ? episode.plot
                  : episode.plot &&
                      typeof episode.plot === "object" &&
                      "plotText" in episode.plot &&
                      episode.plot.plotText?.plainText
                    ? episode.plot.plotText.plainText
                    : episode.plot && typeof episode.plot === "object" && "plainText" in episode.plot
                      ? episode.plot.plainText
                      : undefined;
              const episodeImage = episode.primaryImage?.url || episode.image?.url;
              const episodeRating = episode.ratingsSummary?.aggregateRating || episode.rating;
              const episodeId = episode.id || `episode-${seasonNumber}-${episodeNumber}`;

              return (
                <div
                  key={episodeId}
                  className="flex gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  {episodeImage && (
                    <div className="relative w-32 aspect-video shrink-0 overflow-hidden rounded bg-muted">
                      <Image src={episodeImage} alt={displayTitle} fill className="object-cover" sizes="128px" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-semibold text-lg">
                        {displayTitle}
                      </h3>
                      {episodeRating && (
                        <span className="text-sm text-muted-foreground shrink-0">{episodeRating.toFixed(1)} ⭐</span>
                      )}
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
            <p className="text-muted-foreground">No episodes found for this season.</p>
          </div>
        )}
      </div>
    </div>
  );
}
