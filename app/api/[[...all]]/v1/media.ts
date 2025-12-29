import { redis } from "bun";
import { Elysia, t } from "elysia";
import { z } from "zod";
import { env } from "@/env";
import { ImdbClient } from "@/server/client/imdb";
import { TmdbClient } from "@/server/client/tmdb";
import {
	getNotInterested,
	getRecommendations,
	markNotInterested,
	removeNotInterested,
} from "@/server/recommendations";

const imdbClient = new ImdbClient(env.IMDB_API_KEY, env.IMDB_API_HOST);
const tmdbClient = new TmdbClient(env.TMDB_API_KEY);

export const mediaApiEndpoints = new Elysia({ prefix: "/media" })
	.get(
		"/getMostPopular",
		async ({ query }) => {
			const { limit, mediaType = "all" } = query;
			const mediaTypeSchema = z.enum(["movie", "tv", "all"]);

			return await imdbClient.getMostPopular({
				limit: limit ? Number(limit) : undefined,
				mediaType: mediaTypeSchema.parse(mediaType),
			});
		},
		{
			query: t.Object({
				limit: t.Optional(t.Number()),
				mediaType: t.Optional(
					t.Union([t.Literal("movie"), t.Literal("tv"), t.Literal("all")]),
				),
			}),
			response: t.Object({
				topMeterTitles: t.Object({
					edges: t.Array(
						t.Object({
							node: t.Object({
								__typename: t.Literal("Title"),
								id: t.String(),
								titleText: t.Object({
									text: t.String(),
									isOriginalTitle: t.Boolean(),
								}),
								originalTitleText: t.Object({
									text: t.String(),
									isOriginalTitle: t.Boolean(),
								}),
								releaseYear: t.Object({
									__typename: t.Literal("YearRange"),
									year: t.Number(),
									endYear: t.Union([t.Number(), t.Null()]),
								}),
								releaseDate: t.Object({
									__typename: t.Literal("ReleaseDate"),
									month: t.Union([t.Number(), t.Null()]),
									day: t.Union([t.Number(), t.Null()]),
									year: t.Number(),
									country: t.Object({
										id: t.String(),
									}),
									restriction: t.Union([t.String(), t.Null()]),
									attributes: t.Array(
										t.Object({
											id: t.String(),
											text: t.String(),
										}),
									),
									displayableProperty: t.Object({
										qualifiersInMarkdownList: t.Union([
											t.Array(t.String()),
											t.Null(),
										]),
									}),
								}),
								titleType: t.Object({
									__typename: t.Literal("TitleType"),
									id: t.String(),
									text: t.String(),
									categories: t.Array(
										t.Object({
											id: t.String(),
											text: t.String(),
											value: t.String(),
										}),
									),
									canHaveEpisodes: t.Boolean(),
									isEpisode: t.Boolean(),
									isSeries: t.Boolean(),
									displayableProperty: t.Object({
										value: t.Object({
											plainText: t.String(),
										}),
									}),
								}),
								primaryImage: t.Object({
									__typename: t.Literal("Image"),
									id: t.String(),
									url: t.String(),
									height: t.Number(),
									width: t.Number(),
								}),
								meterRanking: t.Object({
									__typename: t.Literal("TitleMeterRanking"),
									currentRank: t.Number(),
									rankChange: t.Object({
										changeDirection: t.Union([
											t.Literal("UP"),
											t.Literal("DOWN"),
											t.Literal("FLAT"),
										]),
										difference: t.Number(),
									}),
								}),
							}),
						}),
					),
				}),
			}),
		},
	)
	.get(
		"/getTitleDetails",
		async ({ query }) => {
			const { tt } = query;

			const cached = await redis.get(`imdb:title:details:${tt}`);

			if (cached) {
				return JSON.parse(cached);
			}

			const result = await imdbClient.getTitleDetails({ tt });
			await redis.set(`imdb:title:details:${tt}`, JSON.stringify(result));

			return result;
		},
		{
			query: t.Object({
				tt: t.String(),
			}),
		},
	)
	.get(
		"/getTitleEpisodes",
		async ({ query }) => {
			const { tt, seasonNumber } = query;

			if (Number.isNaN(seasonNumber))
				throw new Error("Season number is required");

			return await imdbClient.getTitleEpisodes({
				tt,
				seasonNumber: Number(seasonNumber),
			});
		},
		{
			query: t.Object({
				tt: t.String(),
				seasonNumber: t.Number(),
			}),
			response: t.Object({
				title: t.Object({
					id: t.String(),
					episodes: t.Object({
						episodes: t.Object({
							edges: t.Array(
								t.Object({
									node: t.Object({
										id: t.String(),
										plot: t.Optional(
											t.Union([
												t.Object({
													id: t.String(),
													plotText: t.Object({
														plainText: t.String(),
													}),
												}),
												t.Null(),
											]),
										),
									}),
									position: t.Number(),
								}),
							),
							pageInfo: t.Object({
								__typename: t.Literal("PageInfo"),
								hasNextPage: t.Boolean(),
								hasPreviousPage: t.Boolean(),
								startCursor: t.String(),
								endCursor: t.String(),
							}),
							total: t.Number(),
						}),
					}),
				}),
			}),
		},
	)
	.get(
		"/getTitleSeasons",
		async ({ query }) => {
			const { tt } = query;

			return await imdbClient.getTitleSeasons({ tt });
		},
		{
			query: t.Object({
				tt: t.String(),
			}),
			response: t.Object({
				title: t.Object({
					episodes: t.Object({
						displayableSeasons: t.Object({
							edges: t.Array(
								t.Object({
									node: t.Object({
										id: t.String(),
										season: t.String(),
										text: t.String(),
									}),
								}),
							),
							pageInfo: t.Object({
								__typename: t.Literal("PageInfo"),
								hasNextPage: t.Boolean(),
								hasPreviousPage: t.Boolean(),
								startCursor: t.String(),
								endCursor: t.String(),
							}),
							total: t.Number(),
						}),
					}),
				}),
			}),
		},
	)
	.get(
		"/getTitlePlot",
		async ({ query }) => {
			const { tt } = query;

			return await imdbClient.getTitlePlot({ tt });
		},
		{
			query: t.Object({
				tt: t.String(),
			}),
			response: t.Object({
				title: t.Object({
					id: t.String(),
					plot: t.Union([
						t.Object({
							id: t.String(),
							plotText: t.Object({
								plainText: t.String(),
							}),
						}),
						t.Null(),
					]),
					type: t.Object({
						__typename: t.Literal("TitleType"),
						id: t.String(),
						text: t.String(),
						categories: t.Array(
							t.Object({
								id: t.String(),
								text: t.String(),
								value: t.String(),
							}),
						),
						canHaveEpisodes: t.Boolean(),
						isEpisode: t.Boolean(),
						isSeries: t.Boolean(),
						displayableProperty: t.Object({
							value: t.Object({
								plainText: t.String(),
							}),
						}),
					}),
				}),
			}),
		},
	)
	.get(
		"/getTopCastCrew",
		async ({ query }) => {
			const { tt } = query;

			return await imdbClient.getTopCastCrew({ tt });
		},
		{
			query: t.Object({
				tt: t.String(),
			}),
			response: t.Object({
				title: t.Object({
					id: t.String(),
					titleType: t.Object({
						__typename: t.Literal("TitleType"),
						id: t.String(),
						text: t.String(),
						categories: t.Array(
							t.Object({
								id: t.String(),
								text: t.String(),
								value: t.String(),
							}),
						),
						canHaveEpisodes: t.Boolean(),
						isEpisode: t.Boolean(),
						isSeries: t.Boolean(),
						displayableProperty: t.Object({
							value: t.Object({
								plainText: t.String(),
							}),
						}),
					}),
					principalCredits: t.Array(
						t.Object({
							credits: t.Array(
								t.Union([
									t.Object({
										__typename: t.Literal("Crew"),
									}),
									t.Object({
										__typename: t.Literal("Cast"),
										characters: t.Array(
											t.Object({
												id: t.String(),
												name: t.String(),
											}),
										),
										name: t.Object({
											__typename: t.Literal("Name"),
											id: t.String(),
											nameText: t.Object({
												text: t.String(),
											}),
											primaryImage: t.Union([
												t.Object({
													__typename: t.Literal("Image"),
													id: t.String(),
													url: t.String(),
													height: t.Number(),
													width: t.Number(),
												}),
												t.Null(),
											]),
										}),
									}),
								]),
							),
						}),
					),
					credits: t.Object({
						__typename: t.Literal("CreditConnection"),
						edges: t.Array(
							t.Object({
								node: t.Object({
									__typename: t.Literal("Cast"),
									characters: t.Array(
										t.Object({
											id: t.String(),
											name: t.String(),
										}),
									),
									name: t.Object({
										__typename: t.Literal("Name"),
										id: t.String(),
										nameText: t.Object({
											text: t.String(),
										}),
										primaryImage: t.Union([
											t.Object({
												__typename: t.Literal("Image"),
												id: t.String(),
												url: t.String(),
												height: t.Number(),
												width: t.Number(),
											}),
											t.Null(),
										]),
									}),
								}),
							}),
						),
						total: t.Number(),
					}),
				}),
			}),
		},
	)
	.get(
		"/getFullCastCrew",
		async ({ query }) => {
			const { tt } = query;

			return await imdbClient.getFullCastCrew({ tt });
		},
		{
			query: t.Object({
				tt: t.String(),
			}),
			response: t.Object({
				title: t.Object({
					id: t.Optional(t.String()),
					titleType: t.Optional(
						t.Object({
							__typename: t.Literal("TitleType"),
							id: t.String(),
							text: t.String(),
							categories: t.Array(
								t.Object({
									id: t.String(),
									text: t.String(),
									value: t.String(),
								}),
							),
							canHaveEpisodes: t.Boolean(),
							isEpisode: t.Boolean(),
							isSeries: t.Boolean(),
							displayableProperty: t.Object({
								value: t.Object({
									plainText: t.String(),
								}),
							}),
						}),
					),
					principalCredits: t.Optional(
						t.Array(
							t.Object({
								credits: t.Array(
									t.Union([
										t.Object({
											__typename: t.Literal("Crew"),
										}),
										t.Object({
											__typename: t.Literal("Cast"),
											characters: t.Array(
												t.Object({
													id: t.String(),
													name: t.String(),
												}),
											),
											name: t.Object({
												__typename: t.Literal("Name"),
												id: t.String(),
												nameText: t.Object({
													text: t.String(),
												}),
												primaryImage: t.Union([
													t.Object({
														__typename: t.Literal("Image"),
														id: t.String(),
														url: t.String(),
														height: t.Number(),
														width: t.Number(),
													}),
													t.Null(),
												]),
											}),
										}),
									]),
								),
							}),
						),
					),
					credits: t.Object({
						__typename: t.Optional(t.Literal("CreditConnection")),
						pageInfo: t.Optional(
							t.Object({
								__typename: t.Literal("PageInfo"),
								hasNextPage: t.Boolean(),
								hasPreviousPage: t.Boolean(),
								startCursor: t.Union([t.String(), t.Null()]),
								endCursor: t.Union([t.String(), t.Null()]),
							}),
						),
						edges: t.Array(
							t.Object({
								node: t.Object({
									__typename: t.Literal("Cast"),
									characters: t.Optional(
										t.Array(
											t.Object({
												id: t.Optional(t.String()),
												name: t.String(),
											}),
										),
									),
									name: t.Object({
										__typename: t.Literal("Name"),
										id: t.String(),
										nameText: t.Object({
											text: t.String(),
										}),
										primaryImage: t.Union([
											t.Object({
												__typename: t.Literal("Image"),
												id: t.String(),
												url: t.String(),
												height: t.Number(),
												width: t.Number(),
											}),
											t.Null(),
										]),
									}),
								}),
							}),
						),
						total: t.Number(),
					}),
				}),
			}),
		},
	)
	.get(
		"/getSeasonImages",
		async ({ query }) => {
			const { tt, seasonNumber } = query;

			if (Number.isNaN(seasonNumber))
				throw new Error("Season number is required");

			return await tmdbClient.getSeasonImages({
				tt,
				seasonNumber: Number(seasonNumber),
			});
		},
		{
			query: t.Object({
				tt: t.String(),
				seasonNumber: t.Number(),
			}),
			response: t.Object({
				id: t.Number(),
				posters: t.Array(
					t.Object({
						aspect_ratio: t.Number(),
						height: t.Number(),
						iso_3166_1: t.Union([t.String(), t.Null()]),
						iso_639_1: t.Union([t.String(), t.Null()]),
						file_path: t.String(),
						vote_average: t.Number(),
						vote_count: t.Number(),
						width: t.Number(),
					}),
				),
			}),
		},
	)
	.get(
		"/search",
		async ({ query }) => {
			const { query: searchQuery, page } = query;

			if (Number.isNaN(page)) throw new Error("Page is required");

			return await tmdbClient.search({
				query: searchQuery,
				page: Number(page),
			});
		},
		{
			query: t.Object({
				query: t.String(),
				page: t.Number(),
			}),
			response: t.Object({
				page: t.Number(),
				results: t.Array(
					t.Union([
						t.Object({
							adult: t.Boolean(),
							backdrop_path: t.Union([t.String(), t.Null()]),
							id: t.String(),
							title: t.String(),
							original_language: t.String(),
							original_title: t.String(),
							overview: t.String(),
							poster_path: t.Union([t.String(), t.Null()]),
							media_type: t.Literal("movie"),
							genre_ids: t.Array(t.Number()),
							popularity: t.Number(),
							release_date: t.String(),
							video: t.Boolean(),
							vote_average: t.Number(),
							vote_count: t.Number(),
						}),
						t.Object({
							adult: t.Boolean(),
							backdrop_path: t.Union([t.String(), t.Null()]),
							id: t.String(),
							name: t.String(),
							original_language: t.String(),
							original_name: t.String(),
							overview: t.String(),
							poster_path: t.Union([t.String(), t.Null()]),
							media_type: t.Literal("tv"),
							genre_ids: t.Array(t.Number()),
							popularity: t.Number(),
							first_air_date: t.String(),
							vote_average: t.Number(),
							vote_count: t.Number(),
							origin_country: t.Array(t.String()),
						}),
					]),
				),
				total_pages: t.Number(),
				total_results: t.Number(),
			}),
		},
	)
	.get(
		"/getWatchProviders",
		async ({ query }) => {
			const { tt, mediaType } = query;

			return await tmdbClient.getWatchProviders({
				tt,
				mediaType,
			});
		},
		{
			query: t.Object({
				tt: t.String(),
				mediaType: t.Union([t.Literal("movie"), t.Literal("tv")]),
			}),
			response: t.Object({
				id: t.Number(),
				results: t.Record(
					t.String(),
					t.Object({
						link: t.String(),
						flatrate: t.Optional(
							t.Array(
								t.Object({
									logo_path: t.String(),
									provider_id: t.Number(),
									provider_name: t.String(),
									display_priority: t.Number(),
								}),
							),
						),
						rent: t.Optional(
							t.Array(
								t.Object({
									logo_path: t.String(),
									provider_id: t.Number(),
									provider_name: t.String(),
									display_priority: t.Number(),
								}),
							),
						),
						buy: t.Optional(
							t.Array(
								t.Object({
									logo_path: t.String(),
									provider_id: t.Number(),
									provider_name: t.String(),
									display_priority: t.Number(),
								}),
							),
						),
						ads: t.Optional(
							t.Array(
								t.Object({
									logo_path: t.String(),
									provider_id: t.Number(),
									provider_name: t.String(),
									display_priority: t.Number(),
								}),
							),
						),
					}),
				),
			}),
		},
	)
	.get(
		"/getMoreLikeThis",
		async ({ query }) => {
			const { tt } = query;

			return await imdbClient.getMoreLikeThis({ tt });
		},
		{
			query: t.Object({
				tt: t.String(),
			}),
			response: t.Object({
				title: t.Object({
					moreLikeThisTitles: t.Object({
						edges: t.Array(t.Object({ node: t.Object({ id: t.String() }) })),
					}),
				}),
			}),
		},
	)
	.get(
		"/getKeywords",
		async ({ query }) => {
			const { tt } = query;

			return await imdbClient.getKeywords({ tt });
		},
		{
			query: t.Object({
				tt: t.String(),
			}),
			response: t.Object({
				title: t.Object({
					id: t.String(),
					titleType: t.Object({
						id: t.String(),
					}),
					keywordItemCategories: t.Array(
						t.Object({
							itemCategory: t.Object({
								id: t.String(),
								itemCategoryId: t.String(),
								text: t.String(),
							}),
							keywords: t.Object({
								__typename: t.Literal("TitleKeywordConnection"),
								total: t.Number(),
								edges: t.Array(
									t.Object({
										node: t.Object({
											keyword: t.Object({
												id: t.String(),
												text: t.Object({
													text: t.String(),
												}),
												category: t.Union([
													t.Object({
														id: t.String(),
													}),
													t.Null(),
												]),
											}),
										}),
									}),
								),
							}),
						}),
					),
				}),
			}),
		},
	)
	.get(
		"/getGenres",
		async ({ query }) => {
			const { tt } = query;

			return await imdbClient.getGenres({ tt });
		},
		{
			query: t.Object({
				tt: t.String(),
			}),
			response: t.Object({
				title: t.Object({
					id: t.String(),
					titleGenres: t.Object({
						genres: t.Array(
							t.Object({
								genre: t.Object({
									genreId: t.String(),
									text: t.String(),
								}),
							}),
						),
					}),
				}),
			}),
		},
	)
	.get(
		"/getRecommendations",
		async ({ query }) => {
			const { limit } = query;
			return await getRecommendations(limit);
		},
		{
			query: t.Object({
				limit: t.Optional(t.Number()),
			}),
			response: t.Object({
				sections: t.Array(
					t.Object({
						type: t.Union([
							t.Literal("because_you_liked"),
							t.Literal("top_genres"),
							t.Literal("trending"),
						]),
						title: t.String(),
						subtitle: t.String(),
						recommendations: t.Array(
							t.Object({
								id: t.String(),
								titleText: t.Object({
									text: t.String(),
								}),
								primaryImage: t.Union([
									t.Object({
										url: t.String(),
									}),
									t.Null(),
								]),
								releaseYear: t.Union([
									t.Object({
										year: t.Number(),
									}),
									t.Null(),
								]),
								titleType: t.Object({
									id: t.String(),
									isSeries: t.Boolean(),
								}),
								score: t.Number(),
								matchedGenres: t.Array(t.String()),
								matchedKeywords: t.Array(t.String()),
								reason: t.String(),
							}),
						),
					}),
				),
				topGenres: t.Array(t.String()),
				hasProfile: t.Boolean(),
			}),
		},
	)
	.get(
		"/notInterested",
		async () => {
			const notInterestedItems = await getNotInterested();
			return { notInterested: notInterestedItems };
		},
		{
			response: t.Object({
				notInterested: t.Array(t.String()),
			}),
		},
	)
	.post(
		"/notInterested",
		async ({ body }) => {
			const { imdbId, mediaType } = body;
			return await markNotInterested(imdbId, mediaType);
		},
		{
			body: t.Object({
				imdbId: t.String(),
				mediaType: t.Union([t.Literal("movie"), t.Literal("tv")]),
			}),
			response: t.Object({
				success: t.Boolean(),
			}),
		},
	)
	.delete(
		"/notInterested",
		async ({ body }) => {
			const { imdbId } = body;
			return await removeNotInterested(imdbId);
		},
		{
			body: t.Object({
				imdbId: t.String(),
			}),
			response: t.Object({
				success: t.Boolean(),
			}),
		},
	);
