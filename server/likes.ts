import { db } from "@/server/db";
import { likes } from "@/server/db/schema";
import { auth } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { env } from "@/env";

export interface Like {
  id: number;
  userId: string;
  imdbId: string;
  mediaType: "movie" | "tv";
  createdAt: Date | string;
}

export async function getLikesForUser(): Promise<Like[]> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    return [];
  }

  const userLikes = await db.select().from(likes).where(eq(likes.userId, session.user.id)).orderBy(likes.createdAt);

  return userLikes;
}

// Get a map of IMDB IDs to liked status for quick lookup
export async function getLikedStatusMap(): Promise<Map<string, boolean>> {
  const userLikes = await getLikesForUser();
  const statusMap = new Map<string, boolean>();
  userLikes.forEach(like => {
    statusMap.set(like.imdbId, true);
  });
  return statusMap;
}

export interface TitleDetails {
  titleText?: { text?: string };
  primaryImage?: { url?: string };
  releaseYear?: { year?: number } | number;
  year?: number;
}

async function fetchIMDB(url: string) {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "x-rapidapi-key": env.IMDB_API_KEY,
      "x-rapidapi-host": env.IMDB_API_HOST,
    },
  });

  if (!response.ok) {
    throw new Error(`IMDB API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

export async function getTitleDetails(titleId: string): Promise<TitleDetails | null> {
  try {
    const url = new URL(`https://${env.IMDB_API_HOST}/api/title/get-details`);
    url.searchParams.set("tt", titleId);

    const responseData = await fetchIMDB(url.toString());

    // Handle nested structures
    let data: TitleDetails | undefined;

    if (responseData && typeof responseData === "object") {
      if (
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
      }
    }

    return data || null;
  } catch (error) {
    console.error("Error fetching title details:", error);
    return null;
  }
}

export interface LikedMediaWithDetails {
  id: number;
  userId: string;
  imdbId: string;
  mediaType: "movie" | "tv";
  createdAt: string;
  title?: string;
  imageUrl?: string;
  year?: number;
}

export async function getLikedMediaWithDetails(): Promise<LikedMediaWithDetails[]> {
  const userLikes = await getLikesForUser();

  // Fetch title details for all liked items in parallel
  const mediaWithDetails = await Promise.all(
    userLikes.map(async like => {
      const details = await getTitleDetails(like.imdbId);
      if (!details) {
        return null;
      }

      const title = details.titleText?.text || "Unknown";
      const imageUrl = details.primaryImage?.url;
      const year =
        (typeof details.releaseYear === "object" && details.releaseYear !== null && "year" in details.releaseYear
          ? details.releaseYear.year
          : undefined) ||
        details.year ||
        (typeof details.releaseYear === "number" ? details.releaseYear : undefined);

      return {
        id: like.id,
        userId: like.userId,
        imdbId: like.imdbId,
        mediaType: like.mediaType,
        createdAt: like.createdAt instanceof Date ? like.createdAt.toISOString() : String(like.createdAt),
        title,
        imageUrl,
        year,
      } as LikedMediaWithDetails;
    }),
  );

  // Filter out null results (failed fetches)
  return mediaWithDetails.filter((item): item is LikedMediaWithDetails => item !== null);
}

