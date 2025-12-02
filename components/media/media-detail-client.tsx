"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/eden";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";

// Type definitions for IMDB API responses
interface EdenResponse<T> {
  data?: T;
  status?: number;
}

interface TitleText {
  text?: string;
}

interface ImageData {
  url?: string;
}

interface ReleaseYear {
  year?: number;
}

interface PlotText {
  plainText?: string;
}

interface RatingsSummary {
  aggregateRating?: number;
  voteCount?: number;
  totalVotes?: number;
  rating?: number;
}

interface Genre {
  text?: string;
}

interface Runtime {
  seconds?: number;
  displayRuntime?: string;
}

interface TitleType {
  id?: string;
  text?: string;
  isSeries?: boolean;
  canHaveEpisodes?: boolean;
  isEpisode?: boolean;
}

interface ReleaseDate {
  month?: number;
  day?: number;
  year?: number;
  country?: {
    id?: string;
  };
}

interface Country {
  id?: string;
  text?: string;
}

interface FilmingLocation {
  id?: string;
  displayableProperty?: {
    value?: {
      plainText?: string;
    };
  };
}

interface FilmingLocations {
  edges?: Array<{
    node?: FilmingLocation;
  }>;
}

interface OfficialLink {
  url?: string;
  label?: string;
}

interface OfficialLinks {
  edges?: Array<{
    node?: OfficialLink;
  }>;
}

interface SpokenLanguage {
  id?: string;
  text?: string;
}

interface SpokenLanguages {
  spokenLanguages?: SpokenLanguage[];
}

interface Aka {
  node?: {
    displayableProperty?: {
      value?: {
        plainText?: string;
      };
    };
    country?: {
      text?: string;
    };
  };
}

interface Akas {
  edges?: Aka[];
}

interface TitleDetails {
  titleText?: TitleText;
  originalTitleText?: TitleText;
  title?: TitleText | string;
  name?: string;
  primaryImage?: ImageData;
  image?: ImageData;
  poster?: string;
  releaseYear?: ReleaseYear | number;
  releaseDate?: ReleaseDate;
  year?: number;
  plot?: PlotText | { plotText?: PlotText; plainText?: string } | string;
  overview?: string;
  description?: string;
  ratingsSummary?: RatingsSummary;
  rating?: number;
  averageRating?: number;
  voteCount?: number;
  genres?: { genres?: Genre[] } | Genre[];
  runtime?: Runtime;
  runtimeMinutes?: number;
  titleType?: TitleType;
  countriesOfOrigin?: {
    countries?: Country[];
  };
  filmingLocations?: FilmingLocations;
  officialLinks?: OfficialLinks;
  spokenLanguages?: SpokenLanguages;
  akas?: Akas;
  data?: TitleDetails;
  result?: TitleDetails;
}

interface CastEdge {
  node?: {
    name?: {
      nameText?: TitleText;
      primaryImage?: ImageData;
      id?: string;
    };
    nameText?: TitleText;
    primaryImage?: ImageData;
    id?: string;
    characters?: Array<{ name?: string }>;
  };
  characters?: Array<{ name?: string }>;
}

interface CastResponse {
  cast?: {
    edges?: CastEdge[];
  };
  edges?: CastEdge[];
}

interface Season {
  id?: string;
  number?: number;
  seasonNumber?: number;
  season?: string;
  text?: string;
  episodes?: Episode[];
}

interface SeasonsResponse {
  data?: {
    title?: {
      episodes?: {
        displayableSeasons?: {
          edges?: Array<{
            node?: Season;
          }>;
        };
      };
    };
  };
  title?: {
    episodes?: {
      displayableSeasons?: {
        edges?: Array<{
          node?: Season;
        }>;
      };
    };
  };
  episodes?: {
    displayableSeasons?: {
      edges?: Array<{
        node?: Season;
      }>;
    };
  };
  seasons?: Season[];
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

interface PlotResponse {
  data?: {
    title?: {
      plot?: {
        plotText?: {
          plainText?: string;
        };
      };
    };
  };
  title?: {
    plot?: {
      plotText?: {
        plainText?: string;
      };
    };
  };
}

async function fetchTitleDetails(titleId: string): Promise<TitleDetails> {
  try {
    const response = (await api.imdb.getTitleDetails.get({
      query: { titleId },
    })) as EdenResponse<{ data: { title: TitleDetails } }> | { data: { title: TitleDetails } } | TitleDetails;

    // Eden treaty response structure: { data: {...}, status: 200, ... }
    // Check for error status
    if ("status" in response && response.status && response.status >= 400) {
      throw new Error(`API error: ${response.status}`);
    }

    // Eden treaty wraps responses in .data
    const responseData = "data" in response ? response.data : response;

    // IMDB API structure: { data: { title: {...} } }
    // Handle nested structures - Eden might wrap it again, so we need to check multiple levels
    let data: TitleDetails | undefined;

    if (responseData && typeof responseData === "object") {
      // Check for { data: { data: { title: {...} } } } structure (Eden wraps + IMDB wraps)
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
      }
      // Check for { data: { title: {...} } } structure (IMDB wraps)
      else if (
        "data" in responseData &&
        responseData.data &&
        typeof responseData.data === "object" &&
        "title" in responseData.data
      ) {
        data = responseData.data.title as TitleDetails;
      }
      // Check for { title: {...} } structure
      else if ("title" in responseData && responseData.title && typeof responseData.title === "object") {
        data = responseData.title as TitleDetails;
      }
      // Check for direct title details (already unwrapped)
      else if ("titleText" in responseData || "primaryImage" in responseData) {
        data = responseData as TitleDetails;
      }
      // Check for { result: {...} } structure
      else if ("result" in responseData && responseData.result && typeof responseData.result === "object") {
        // Check if result has title or is direct
        if ("title" in responseData.result) {
          data = (responseData.result as { title: TitleDetails }).title;
        } else if ("titleText" in responseData.result || "primaryImage" in responseData.result) {
          data = responseData.result as TitleDetails;
        }
      }
    }

    // If data is still not found, log the structure for debugging
    if (!data || (typeof data === "object" && Object.keys(data).length === 0)) {
      console.error("Empty or invalid response structure:", {
        titleId,
        responseKeys: response && typeof response === "object" ? Object.keys(response) : [],
        responseDataKeys: responseData && typeof responseData === "object" ? Object.keys(responseData) : [],
        responseData,
        response,
      });
      throw new Error(`Invalid response structure for title ${titleId}`);
    }

    return data;
  } catch (error) {
    console.error("Error fetching title details:", error);
    throw error;
  }
}

async function fetchTitleCast(titleId: string): Promise<CastResponse> {
  const response = (await api.imdb.getTitleCast.get({
    query: { titleId },
  })) as EdenResponse<CastResponse> | CastResponse;
  const responseData = "data" in response ? response.data : response;
  // Handle nested data structure
  if (!responseData) {
    return { cast: { edges: [] }, edges: [] };
  }
  if (typeof responseData === "object" && "data" in responseData) {
    return (responseData.data as CastResponse) || { cast: { edges: [] }, edges: [] };
  }
  if (typeof responseData === "object" && "result" in responseData) {
    return (responseData.result as CastResponse) || { cast: { edges: [] }, edges: [] };
  }
  return (responseData as CastResponse) || { cast: { edges: [] }, edges: [] };
}

async function fetchTitleSeasons(titleId: string): Promise<SeasonsResponse> {
  const response = (await api.imdb.getTitleSeasons.get({
    query: { titleId },
  })) as EdenResponse<SeasonsResponse> | SeasonsResponse;
  const responseData = "data" in response ? response.data : response;

  // Handle nested data structure: { data: { title: { episodes: { displayableSeasons: { edges: [...] } } } } }
  if (!responseData || typeof responseData !== "object") {
    return { seasons: [] };
  }

  // Check for { data: { title: { episodes: { displayableSeasons: { edges: [...] } } } } }
  if ("data" in responseData && responseData.data && typeof responseData.data === "object") {
    const innerData = responseData.data;
    if ("title" in innerData && innerData.title && typeof innerData.title === "object") {
      const title = innerData.title;
      if ("episodes" in title && title.episodes && typeof title.episodes === "object") {
        const episodes = title.episodes;
        if (
          "displayableSeasons" in episodes &&
          episodes.displayableSeasons &&
          typeof episodes.displayableSeasons === "object"
        ) {
          const seasons: Season[] =
            (episodes.displayableSeasons.edges
              ?.map(edge => ({
                id: edge.node?.id,
                season: edge.node?.season,
                text: edge.node?.text,
                number: edge.node?.season ? parseInt(edge.node.season, 10) : undefined,
                seasonNumber: edge.node?.season ? parseInt(edge.node.season, 10) : undefined,
              }))
              .filter(s => !!s && (!!s.id || s.number !== undefined)) as Season[]) || [];
          return { seasons };
        }
      }
    }
  }

  // Check for { title: { episodes: { displayableSeasons: { edges: [...] } } } }
  if ("title" in responseData && responseData.title && typeof responseData.title === "object") {
    const title = responseData.title;
    if ("episodes" in title && title.episodes && typeof title.episodes === "object") {
      const episodes = title.episodes;
      if (
        "displayableSeasons" in episodes &&
        episodes.displayableSeasons &&
        typeof episodes.displayableSeasons === "object"
      ) {
        const seasons: Season[] =
          (episodes.displayableSeasons.edges
            ?.map(edge => ({
              id: edge.node?.id,
              season: edge.node?.season,
              text: edge.node?.text,
              number: edge.node?.season ? parseInt(edge.node.season, 10) : undefined,
              seasonNumber: edge.node?.season ? parseInt(edge.node.season, 10) : undefined,
            }))
            .filter(s => !!s && (!!s.id || s.number !== undefined)) as Season[]) || [];
        return { seasons };
      }
    }
  }

  // Fallback to old structure
  if (Array.isArray(responseData)) return { seasons: responseData };
  if ("seasons" in responseData && Array.isArray(responseData.seasons)) {
    return { seasons: responseData.seasons };
  }

  return { seasons: [] };
}

async function fetchTitleEpisodes(titleId: string, seasonNumber: number): Promise<EpisodesResponse> {
  const response = (await api.imdb.getTitleEpisodes.get({
    query: { titleId, seasonNumber },
  })) as EdenResponse<EpisodesResponse> | EpisodesResponse;
  const responseData = "data" in response ? response.data : response;

  // Handle nested data structure: { data: { title: { episodes: { episodes: { edges: [...] } } } } }
  if (!responseData || typeof responseData !== "object") {
    return { episodes: [] };
  }

  // Check for { data: { title: { episodes: { episodes: { edges: [...] } } } } }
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
              }))
              .filter(e => !!e) as Episode[]) || [];
          return { episodes };
        }
      }
    }
  }

  // Check for { title: { episodes: { episodes: { edges: [...] } } } }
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
            }))
            .filter(e => !!e) as Episode[]) || [];
        return { episodes };
      }
    }
  }

  // Fallback to old structure
  if (Array.isArray(responseData)) return { episodes: responseData };
  if ("episodes" in responseData && Array.isArray(responseData.episodes)) {
    return { episodes: responseData.episodes };
  }

  return { episodes: [] };
}

async function fetchTitlePlot(titleId: string): Promise<string | null> {
  try {
    const response = (await api.imdb.getTitlePlot.get({
      query: { titleId },
    })) as EdenResponse<PlotResponse> | PlotResponse;

    // Eden treaty wraps responses in .data
    const responseData = "data" in response ? response.data : response;

    if (!responseData || typeof responseData !== "object") {
      return null;
    }

    // Handle nested structures: { data: { title: { plot: { plotText: { plainText: "..." } } } } }
    let plotText: string | undefined;

    if ("data" in responseData && responseData.data && typeof responseData.data === "object") {
      const innerData = responseData.data;
      if ("title" in innerData && innerData.title && typeof innerData.title === "object") {
        const title = innerData.title;
        if ("plot" in title && title.plot && typeof title.plot === "object") {
          plotText = title.plot.plotText?.plainText;
        }
      }
    }

    // Check for { title: { plot: { plotText: { plainText: "..." } } } } structure
    if (!plotText && "title" in responseData && responseData.title && typeof responseData.title === "object") {
      const title = responseData.title;
      if ("plot" in title && title.plot && typeof title.plot === "object") {
        plotText = title.plot.plotText?.plainText;
      }
    }

    return plotText || null;
  } catch (error) {
    console.error("Error fetching title plot:", error);
    return null;
  }
}

export function MediaDetailClient({ id }: { id: string }) {
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);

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
    details?.titleType?.isSeries || details?.titleType?.canHaveEpisodes ? "tv" : "movie";

  // Debug: Log the structure to help identify the issue
  if (details && typeof details === "object") {
    console.log("Details structure:", {
      keys: Object.keys(details),
      hasTitleText: !!details.titleText,
      hasData: !!details.data,
      sample: JSON.stringify(details).substring(0, 500),
    });
  }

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

  const { data: episodes, isLoading: episodesLoading } = useQuery({
    queryKey: ["titleEpisodes", id, selectedSeason],
    queryFn: () => fetchTitleEpisodes(id, selectedSeason!),
    enabled: !!details && mediaType === "tv" && selectedSeason !== null,
  });

  const { data: plotText } = useQuery({
    queryKey: ["titlePlot", id],
    queryFn: () => fetchTitlePlot(id),
    enabled: !!details,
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
          <Link href="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="text-center py-12">
            <h1 className="text-2xl font-semibold mb-2">Error loading media</h1>
            <p className="text-muted-foreground">
              {detailsError instanceof Error ? detailsError.message : "An error occurred while fetching media details."}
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
          <Link href="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="text-center py-12">
            <h1 className="text-2xl font-semibold mb-2">Media not found</h1>
            <p className="text-muted-foreground">The media you're looking for doesn't exist.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!details) return null;

  // Handle different possible response structures
  // Try direct access first, then nested structures
  const title =
    details.titleText?.text ||
    (typeof details.title === "object" && details.title !== null && "text" in details.title
      ? details.title.text
      : undefined) ||
    (typeof details.titleText === "string" ? details.titleText : undefined) ||
    (typeof details.title === "string" ? details.title : undefined) ||
    details.name ||
    "Unknown Title";
  const imageUrl = details.primaryImage?.url || details.image?.url || details.poster;
  const year =
    (typeof details.releaseYear === "object" && details.releaseYear !== null && "year" in details.releaseYear
      ? details.releaseYear.year
      : undefined) ||
    details.year ||
    (typeof details.releaseYear === "number" ? details.releaseYear : undefined);
  const plot =
    (typeof details.plot === "object" &&
    details.plot !== null &&
    "plotText" in details.plot &&
    details.plot.plotText?.plainText
      ? details.plot.plotText.plainText
      : undefined) ||
    (typeof details.plot === "object" && details.plot !== null && "plainText" in details.plot
      ? details.plot.plainText
      : undefined) ||
    (typeof details.plot === "string" ? details.plot : undefined) ||
    details.overview ||
    details.description;
  const rating =
    details.ratingsSummary?.aggregateRating ||
    details.rating ||
    details.ratingsSummary?.rating ||
    details.averageRating;
  const voteCount = details.ratingsSummary?.voteCount || details.voteCount || details.ratingsSummary?.totalVotes;
  const genres = Array.isArray(details.genres)
    ? details.genres
        .map(g => (typeof g === "object" && g !== null && "text" in g ? g.text : String(g)))
        .filter((g): g is string => !!g)
    : details.genres?.genres?.map(g => g.text || "").filter((g): g is string => !!g) || [];
  const runtime = details.runtime?.seconds
    ? `${Math.floor(details.runtime.seconds / 60)} min`
    : details.runtime?.displayRuntime || (details.runtimeMinutes ? `${details.runtimeMinutes} min` : null);

  // Extract additional information
  const originalTitle = details.originalTitleText?.text;
  const releaseDate = details.releaseDate;
  const releaseDateFormatted =
    releaseDate?.year && releaseDate?.month && releaseDate?.day
      ? new Date(releaseDate.year, releaseDate.month - 1, releaseDate.day).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : null;
  const countriesOfOrigin =
    details.countriesOfOrigin?.countries?.map(c => c.text || c.id).filter((c): c is string => !!c) || [];
  const filmingLocations =
    details.filmingLocations?.edges
      ?.map(edge => edge.node?.displayableProperty?.value?.plainText)
      .filter((loc): loc is string => !!loc) || [];
  const spokenLanguages =
    details.spokenLanguages?.spokenLanguages
      ?.map(lang => lang.text || lang.id)
      .filter((lang): lang is string => !!lang) || [];
  const akas =
    details.akas?.edges
      ?.map(aka => aka.node?.displayableProperty?.value?.plainText)
      .filter((aka): aka is string => !!aka) || [];
  const officialLinks =
    details.officialLinks?.edges?.map(edge => edge.node).filter((link): link is OfficialLink => !!link) || [];

  // Handle different possible response structures
  const castList: CastEdge[] =
    cast && "cast" in cast && cast.cast?.edges
      ? cast.cast.edges
      : cast && "edges" in cast && cast.edges
        ? cast.edges
        : [];

  const seasonsList: Season[] =
    seasons && typeof seasons === "object" && "seasons" in seasons && Array.isArray(seasons.seasons)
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
              <div className="flex items-center justify-center h-full text-muted-foreground">No Image</div>
            )}
          </div>

          {/* Details */}
          <div className="md:col-span-2 space-y-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">{title}</h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                {year && <span>{year}</span>}
                {runtime && <span>• {runtime}</span>}
                {genres.length > 0 && <span>• {genres.join(", ")}</span>}
              </div>
            </div>

            {rating && (
              <div className="flex items-center gap-2">
                <div className="text-2xl font-bold">{rating.toFixed(1)}</div>
                <div className="text-sm text-muted-foreground">
                  / 10
                  {voteCount && <span className="ml-1">({voteCount.toLocaleString()} votes)</span>}
                </div>
              </div>
            )}

            {(plot || plotText) && (
              <div>
                <h2 className="text-lg font-semibold mb-2">Plot</h2>
                <p className="text-muted-foreground leading-relaxed">{plotText || plot}</p>
              </div>
            )}
          </div>
        </div>

        {/* Additional Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {originalTitle && originalTitle !== title && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-1">Original Title</h3>
              <p className="text-foreground">{originalTitle}</p>
            </div>
          )}

          {releaseDateFormatted && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-1">Release Date</h3>
              <p className="text-foreground">{releaseDateFormatted}</p>
            </div>
          )}

          {countriesOfOrigin.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-1">Countries of Origin</h3>
              <p className="text-foreground">{countriesOfOrigin.join(", ")}</p>
            </div>
          )}

          {spokenLanguages.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-1">Spoken Languages</h3>
              <p className="text-foreground">{spokenLanguages.join(", ")}</p>
            </div>
          )}

          {filmingLocations.length > 0 && (
            <div className="md:col-span-2">
              <h3 className="text-sm font-semibold text-muted-foreground mb-1">Filming Locations</h3>
              <p className="text-foreground">{filmingLocations.join(", ")}</p>
            </div>
          )}

          {akas.length > 0 && (
            <div className="md:col-span-2">
              <h3 className="text-sm font-semibold text-muted-foreground mb-1">Also Known As</h3>
              <p className="text-foreground">{akas.join(", ")}</p>
            </div>
          )}

          {officialLinks.length > 0 && (
            <div className="md:col-span-2">
              <h3 className="text-sm font-semibold text-muted-foreground mb-1">Official Links</h3>
              <div className="flex flex-wrap gap-2">
                {officialLinks.map((link, index) => (
                  <a
                    key={index}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    {link.label || link.url}
                  </a>
                ))}
              </div>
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
                  // Handle different response structures
                  const person = edge.node?.name || edge.node;
                  const name =
                    person && typeof person === "object" && "nameText" in person && person.nameText?.text
                      ? person.nameText.text
                      : person && typeof person === "object" && "text" in person && typeof person.text === "string"
                        ? person.text
                        : person && typeof person === "object" && "name" in person && typeof person.name === "string"
                          ? person.name
                          : "Unknown";
                  const character = edge.node?.characters?.[0]?.name || edge.characters?.[0]?.name || null;
                  const imageUrl = person?.primaryImage?.url || edge.node?.primaryImage?.url;
                  const personId = person?.id || edge.node?.id || `cast-${index}`;

                  return (
                    <div key={personId} className="shrink-0 w-32 space-y-2">
                      <div className="relative aspect-2/3 overflow-hidden rounded-lg bg-muted">
                        {imageUrl ? (
                          <Image src={imageUrl} alt={name} fill className="object-cover" sizes="128px" />
                        ) : (
                          <div className="flex items-center justify-center h-full text-muted-foreground text-xs">
                            No Image
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm line-clamp-1">{name}</p>
                        {character && <p className="text-xs text-muted-foreground line-clamp-1">{character}</p>}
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
            <h2 className="text-2xl font-semibold mb-4">Seasons</h2>
            {seasonsLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-12 bg-muted rounded animate-pulse" />
                ))}
              </div>
            ) : seasonsList.length > 0 ? (
              <div className="space-y-4">
                {seasonsList.map((season, index) => {
                  const seasonNumber = season.number || season.seasonNumber || index + 1;
                  const isSelected = selectedSeason === seasonNumber;
                  const seasonId = season.id || `season-${seasonNumber}`;

                  return (
                    <div key={seasonId} className="border rounded-lg overflow-hidden">
                      <button
                        onClick={() => setSelectedSeason(isSelected ? null : seasonNumber)}
                        className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors text-left"
                      >
                        <div>
                          <h3 className="font-semibold">Season {seasonNumber}</h3>
                          {season.episodes && (
                            <p className="text-sm text-muted-foreground">
                              {season.episodes.length} episode{season.episodes.length !== 1 ? "s" : ""}
                            </p>
                          )}
                        </div>
                        <div className="text-muted-foreground">{isSelected ? "−" : "+"}</div>
                      </button>

                      {isSelected && (
                        <div className="border-t p-4 bg-muted/20">
                          {episodesLoading ? (
                            <div className="space-y-2">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="h-16 bg-muted rounded animate-pulse" />
                              ))}
                            </div>
                          ) : episodes &&
                            "episodes" in episodes &&
                            Array.isArray(episodes.episodes) &&
                            episodes.episodes.length > 0 ? (
                            <div className="space-y-3">
                              {episodes.episodes.map((episode: Episode, epIndex: number) => {
                                const episodeNumber =
                                  episode.episodeNumber || episode.number || episode.position || epIndex + 1;
                                const episodeTitle =
                                  episode.titleText?.text || episode.title || `Episode ${episodeNumber}`;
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
                                  <div key={episodeId} className="flex gap-4 p-3 rounded-lg bg-background">
                                    {episodeImage && (
                                      <div className="relative w-32 aspect-video shrink-0 overflow-hidden rounded bg-muted">
                                        <Image
                                          src={episodeImage}
                                          alt={episodeTitle}
                                          fill
                                          className="object-cover"
                                          sizes="128px"
                                        />
                                      </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-start justify-between gap-2 mb-1">
                                        <h4 className="font-medium">
                                          Episode {episodeNumber}: {episodeTitle}
                                        </h4>
                                        {episodeRating && (
                                          <span className="text-sm text-muted-foreground shrink-0">
                                            {episodeRating.toFixed(1)} ⭐
                                          </span>
                                        )}
                                      </div>
                                      {episodePlot && (
                                        <p className="text-sm text-muted-foreground line-clamp-2">{episodePlot}</p>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground">No episodes found for this season.</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-muted-foreground">No seasons information available.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
