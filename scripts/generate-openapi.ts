import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { openapi } from "@elysiajs/openapi";
import { Elysia } from "elysia";
import { mediaApiEndpoints } from "@/app/api/[[...all]]/v1/media";
import { tmdbApiEndpoints } from "../app/api/[[...all]]/tmdb";
import { likesApiEndpoints } from "../app/api/[[...all]]/v1/likes";
import { progressApiEndpoints } from "../app/api/[[...all]]/v1/progress";

// Recreate the app structure to generate OpenAPI spec
const v1 = new Elysia({ prefix: "/v1" })
	.use(likesApiEndpoints)
	.use(progressApiEndpoints)
	.use(mediaApiEndpoints);

const app = new Elysia({ prefix: "/api" })
	.use(
		openapi({
			documentation: {
				info: {
					title: "Watchly API",
					version: "1.0.0",
					description: "API documentation for Watchly mobile app",
				},
			},
		}),
	)
	.use(v1)
	.use(tmdbApiEndpoints)
	.get("/", "Elysia is awesome");

// Fetch the OpenAPI spec from the /openapi/json endpoint
const response = await app.handle(
	new Request("http://localhost/api/openapi/json"),
);
const spec = await response.json();

// Write to file
const outputPath = join(process.cwd(), "openapi.json");
writeFileSync(outputPath, JSON.stringify(spec, null, 2));

console.log(`✅ OpenAPI specification generated successfully!`);
console.log(`📄 Saved to: ${outputPath}`);
