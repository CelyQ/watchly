import { Elysia, t } from "elysia";
import { db } from "@/server/db";
import { likes } from "@/server/db/schema";
import { auth } from "@/lib/auth";
import { desc, eq, and } from "drizzle-orm";

// Helper function to get user ID from request headers
async function getUserId(headers: Headers): Promise<string | null> {
	try {
		const session = await auth.api.getSession({
			headers,
		});
		return session?.user?.id || null;
	} catch {
		return null;
	}
}

export const likesApiEndpoints = new Elysia({ prefix: "/likes" })
	// Toggle like (like if not liked, unlike if liked)
	.post(
		"/toggle",
		async ({ body, request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				throw new Error("Unauthorized");
			}

			const { imdbId, mediaType } = body;

			// Check if already liked
			const existingLike = await db
				.select()
				.from(likes)
				.where(and(eq(likes.userId, userId), eq(likes.imdbId, imdbId)))
				.limit(1);

			if (existingLike.length > 0) {
				// Unlike: delete the like
				await db
					.delete(likes)
					.where(and(eq(likes.userId, userId), eq(likes.imdbId, imdbId)));
				return { liked: false };
			} else {
				// Like: insert new like
				await db.insert(likes).values({
					userId,
					imdbId,
					mediaType,
				});
				return { liked: true };
			}
		},
		{
			body: t.Object({
				imdbId: t.String(),
				mediaType: t.Union([t.Literal("movie"), t.Literal("tv")]),
			}),
			response: t.Object({
				liked: t.Boolean(),
			}),
		},
	)
	// Check if a media item is liked
	.get(
		"/check",
		async ({ query, request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				return { liked: false };
			}

			const { imdbId } = query;

			const existingLike = await db
				.select()
				.from(likes)
				.where(and(eq(likes.userId, userId), eq(likes.imdbId, imdbId)))
				.limit(1);

			return { liked: existingLike.length > 0 };
		},
		{
			query: t.Object({
				imdbId: t.String(),
			}),
			response: t.Object({
				liked: t.Boolean(),
			}),
		},
	)
	// Get all liked media for the current user
	.get(
		"/list",
		async ({ request }) => {
			const headers = new Headers();
			request.headers.forEach((value, key) => {
				headers.set(key, value);
			});
			const userId = await getUserId(headers);
			if (!userId) {
				return { likes: [] };
			}

		const userLikes = await db
			.select()
			.from(likes)
			.where(eq(likes.userId, userId))
			.orderBy(desc(likes.createdAt));

		return { likes: userLikes };
		},
		{
			response: t.Object({
				likes: t.Array(
					t.Object({
						id: t.Number(),
						userId: t.String(),
						imdbId: t.String(),
						mediaType: t.Union([t.Literal("movie"), t.Literal("tv")]),
						createdAt: t.Date(),
					}),
				),
			}),
		},
	);
