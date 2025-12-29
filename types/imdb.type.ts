export interface GetMostPopularResponse {
	data: {
		topMeterTitles: {
			edges: {
				node: {
					__typename: "Title";
					id: string;
					titleText: {
						text: string;
						isOriginalTitle: boolean;
					};
					originalTitleText: {
						text: string;
						isOriginalTitle: boolean;
					};
					releaseYear: {
						__typename: "YearRange";
						year: number;
						endYear: number | null;
					};
					releaseDate: {
						__typename: "ReleaseDate";
						month: number | null;
						day: number | null;
						year: number;
						country: {
							id: string;
						};
						restriction: null | string;
						attributes: { id: string; text: string }[];
						displayableProperty: {
							qualifiersInMarkdownList: null | string[];
						};
					};
					titleType: {
						__typename: "TitleType";
						id: string;
						text: string;
						categories: {
							id: string;
							text: string;
							value: string;
						}[];
						canHaveEpisodes: boolean;
						isEpisode: boolean;
						isSeries: boolean;
						displayableProperty: {
							value: {
								plainText: string;
							};
						};
					};
					primaryImage: {
						__typename: "Image";
						id: string;
						url: string;
						height: number;
						width: number;
					};
					meterRanking: {
						__typename: "TitleMeterRanking";
						currentRank: number;
						rankChange: {
							changeDirection: "UP" | "DOWN" | "FLAT";
							difference: number;
						};
					};
				};
			}[];
		};
	};
}

export interface GetTitleDetailsResponse {
	data: {
		title: {
			__typename: "Title";
			id: string;
			titleText: {
				text: string;
				isOriginalTitle: boolean;
			};
			originalTitleText: {
				text: string;
				isOriginalTitle: boolean;
			};
			releaseYear: {
				__typename: "YearRange";
				year: number;
				endYear: number | null;
			};
			releaseDate: {
				__typename: "ReleaseDate";
				month: number;
				day: number;
				year: number;
				country: {
					id: string;
				};
				restriction: string | null;
				attributes: {
					id: string;
					text: string;
				}[];
				displayableProperty: {
					qualifiersInMarkdownList: string[] | null;
				};
			};
			titleType: {
				__typename: "TitleType";
				id: string;
				text: string;
				categories: {
					id: string;
					text: string;
					value: string;
				}[];
				canHaveEpisodes: boolean;
				isEpisode: boolean;
				isSeries: boolean;
				displayableProperty: {
					value: {
						plainText: string;
					};
				};
			};
			primaryImage: {
				__typename: "Image";
				id: string;
				url: string;
				height: number;
				width: number;
			};
			runtime: {
				seconds: number;
			};
			akas: {
				__typename: "AkaConnection";
				edges: {
					node: {
						attributes: Array<{
							id: string;
							text: string;
						}>;
						country: {
							__typename: "DisplayableCountry";
							id: string;
							text: string;
						} | null;
						language: string | null;
						displayableProperty: {
							__typename: "DisplayableTitleAkaProperty";
							value: {
								id: string;
								plainText: string;
							};
						};
					};
				}[];
				pageInfo: {
					__typename: "PageInfo";
					hasNextPage: boolean;
					hasPreviousPage: boolean;
					startCursor: string | null;
					endCursor: string | null;
				};
				total: number;
			};
			alternateVersions: {
				__typename: "AlternateVersionConnection";
				edges: any[];
				total: number;
				pageInfo: {
					__typename: "PageInfo";
					hasNextPage: boolean;
					hasPreviousPage: boolean;
					startCursor: string | null;
					endCursor: string | null;
				};
			};
			countriesOfOrigin: {
				countries: {
					__typename: "CountryOfOrigin";
					id: string;
					text: string;
				}[];
			};
			filmingLocations: {
				__typename: "FilmingLocationConnection";
				pageInfo: {
					__typename: "PageInfo";
					hasNextPage: boolean;
					hasPreviousPage: boolean;
					startCursor: string | null;
					endCursor: string | null;
				};
				total: number;
				edges: {
					node: {
						id: string;
						displayableProperty: {
							__typename: "DisplayableTitleFilmingLocationProperty";
							value: {
								id: string;
								plainText: string;
							};
						};
						attributes: Array<{
							text: string;
						}>;
						interestScore: {
							__typename: "InterestScore";
							usersInterested: number;
							usersVoted: number;
						};
					};
				}[];
			};
			officialLinks: {
				edges: {
					node: {
						__typename: "ExternalLink";
						url: string;
						label: string;
						externalLinkRegion: string | null;
					};
				}[];
			};
			spokenLanguages: {
				spokenLanguages: {
					__typename: "SpokenLanguage";
					id: string;
					text: string;
					displayableProperty: {
						__typename: "DisplayableTitleSpokenLanguageProperty";
						value: {
							id: string;
							plainText: string;
						};
					};
				}[];
			};
		};
	};
}

export interface GetTitleEpisodesResponse {
	data: {
		title: {
			id: string;
			episodes: {
				episodes: {
					edges: {
						node: {
							id: string;
							plot?: {
								id: string;
								plotText: {
									plainText: string;
								};
							} | null;
						};
						position: number;
					}[];
					pageInfo: {
						__typename: "PageInfo";
						hasNextPage: boolean;
						hasPreviousPage: boolean;
						startCursor: string;
						endCursor: string;
					};
					total: number;
				};
			};
		};
	};
}

export interface GetTitleSeasonsResponse {
	data: {
		title: {
			episodes: {
				displayableSeasons: {
					edges: {
						node: {
							id: string;
							season: string;
							text: string;
						};
					}[];
					pageInfo: {
						__typename: "PageInfo";
						hasNextPage: boolean;
						hasPreviousPage: boolean;
						startCursor: string;
						endCursor: string;
					};
					total: number;
				};
			};
		};
	};
}

export interface GetTitlePlotResponse {
	data: {
		title: {
			id: string;
			plot: {
				id: string;
				plotText: {
					plainText: string;
				};
			} | null;
			type: {
				__typename: "TitleType";
				id: string;
				text: string;
				categories: {
					id: string;
					text: string;
					value: string;
				}[];
				canHaveEpisodes: boolean;
				isEpisode: boolean;
				isSeries: boolean;
				displayableProperty: {
					value: {
						plainText: string;
					};
				};
			};
		};
	};
}

export interface GetTopCastCrewResponse {
	data: {
		title: {
			id: string;
			titleType: {
				__typename: "TitleType";
				id: string;
				text: string;
				categories: Array<{
					id: string;
					text: string;
					value: string;
				}>;
				canHaveEpisodes: boolean;
				isEpisode: boolean;
				isSeries: boolean;
				displayableProperty: {
					value: {
						plainText: string;
					};
				};
			};
			principalCredits: Array<{
				credits: Array<
					| {
							__typename: "Crew";
					  }
					| {
							__typename: "Cast";
							characters: Array<{
								id: string;
								name: string;
							}>;
							name: {
								__typename: "Name";
								id: string;
								nameText: {
									text: string;
								};
								primaryImage: {
									__typename: "Image";
									id: string;
									url: string;
									height: number;
									width: number;
								} | null;
							};
					  }
				>;
			}>;
			credits: {
				__typename: "CreditConnection";
				edges: Array<{
					node: {
						__typename: "Cast";
						characters: Array<{
							id: string;
							name: string;
						}>;
						name: {
							__typename: "Name";
							id: string;
							nameText: {
								text: string;
							};
							primaryImage: {
								__typename: "Image";
								id: string;
								url: string;
								height: number;
								width: number;
							} | null;
						};
					};
				}>;
				total: number;
			};
		};
	};
}

export interface GetFullCastCrewResponse {
	data: {
		title: {
			id: string;
			titleType: {
				__typename: "TitleType";
				id: string;
				text: string;
				categories: Array<{
					id: string;
					text: string;
					value: string;
				}>;
				canHaveEpisodes: boolean;
				isEpisode: boolean;
				isSeries: boolean;
				displayableProperty: {
					value: {
						plainText: string;
					};
				};
			};
			principalCredits: Array<{
				credits: Array<
					| { __typename: "Crew" }
					| {
							__typename: "Cast";
							characters: Array<{
								id: string;
								name: string;
							}>;
							name: {
								__typename: "Name";
								id: string;
								nameText: {
									text: string;
								};
								primaryImage: {
									__typename: "Image";
									id: string;
									url: string;
									height: number;
									width: number;
								} | null;
							};
					  }
				>;
			}>;
			credits: {
				__typename: "CreditConnection";
				edges: Array<{
					node: {
						__typename: "Cast";
						characters: Array<{
							id: string;
							name: string;
						}>;
						name: {
							__typename: "Name";
							id: string;
							nameText: {
								text: string;
							};
							primaryImage: {
								__typename: "Image";
								id: string;
								url: string;
								height: number;
								width: number;
							} | null;
						};
					};
				}>;
				total: number;
			};
		};
	};
}
export interface MoreLikeThisResponse {
	data: {
		title: {
			moreLikeThisTitles: {
				edges: Array<{
					node: {
						id: string;
					};
				}>;
			};
		};
	};
}

export interface GetKeywordsResponse {
	data: {
		title: {
			id: string;
			titleType: {
				id: string;
			};
			keywordItemCategories: Array<{
				itemCategory: {
					id: string;
					itemCategoryId: string;
					text: string;
				};
				keywords: {
					__typename: "TitleKeywordConnection";
					total: number;
					edges: Array<{
						node: {
							keyword: {
								id: string;
								text: {
									text: string;
								};
								category: {
									id: string;
								} | null;
							};
						};
					}>;
				};
			}>;
		};
	};
}

export interface GetGenresResponse {
	data: {
		title: {
			id: string;
			titleGenres: {
				__typename: "TitleGenres";
				genres: Array<{
					genre: {
						genreId: string;
						text: string;
					};
				}>;
			};
			titleType: {
				__typename: "TitleType";
				id: string;
				text: string;
				categories: Array<{
					id: string;
					text: string;
					value: string;
				}>;
				canHaveEpisodes: boolean;
				isEpisode: boolean;
				isSeries: boolean;
				displayableProperty: {
					value: {
						plainText: string;
					};
				};
			};
		};
	};
}
