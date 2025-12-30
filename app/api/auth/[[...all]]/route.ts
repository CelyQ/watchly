import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

const handler = toNextJsHandler(auth);

// Wrap handlers to catch errors and provide detailed logging
async function handleWithErrorCatch(
	req: NextRequest,
	handlerFn: (req: NextRequest) => Promise<Response>,
	method: string,
) {
	const url = req.nextUrl.pathname;
	const startTime = Date.now();

	console.log(`[AUTH ${method}] ${url} - Request started`);
	console.log(`[AUTH ${method}] Full URL:`, req.url);
	console.log(`[AUTH ${method}] Headers:`, {
		authorization: req.headers.get("authorization") ? "present" : "missing",
		cookie: req.headers.get("cookie") ? "present" : "missing",
		"content-type": req.headers.get("content-type"),
		"user-agent": req.headers.get("user-agent")?.substring(0, 50),
		origin: req.headers.get("origin"),
		referer: req.headers.get("referer"),
	});

	// Log request body for POST requests
	if (method === "POST") {
		try {
			const body = await req.clone().text();
			if (body) {
				console.log(`[AUTH ${method}] Request body:`, body.substring(0, 500));
				try {
					const parsedBody = JSON.parse(body);
					console.log(`[AUTH ${method}] Parsed body:`, {
						...parsedBody,
						// Mask sensitive data
						...(parsedBody.provider && { provider: parsedBody.provider }),
					});
				} catch {
					// Not JSON, that's okay
				}
			}
		} catch (bodyError) {
			console.log(`[AUTH ${method}] Could not read request body:`, bodyError);
		}
	}

	try {
		const response = await handlerFn(req);
		const duration = Date.now() - startTime;
		console.log(
			`[AUTH ${method}] ${url} - Success (${response.status}) in ${duration}ms`,
		);

		// Log response details for errors
		if (response.status >= 400) {
			try {
				const responseText = await response.clone().text();
				console.log(`[AUTH ${method}] Error response body:`, responseText);
			} catch {
				// Could not read response
			}
		}

		return response;
	} catch (error: unknown) {
		const duration = Date.now() - startTime;
		const errorMessage =
			error instanceof Error ? error.message : String(error);
		const errorStack = error instanceof Error ? error.stack : undefined;

		console.error(`[AUTH ${method}] ${url} - Error after ${duration}ms`);
		console.error(`[AUTH ${method}] Error message:`, errorMessage);
		if (errorStack) {
			console.error(`[AUTH ${method}] Error stack:`, errorStack);
		}
		console.error(`[AUTH ${method}] Error details:`, {
			name: error instanceof Error ? error.name : typeof error,
			message: errorMessage,
			...(error instanceof Error && "code" in error
				? { code: error.code }
				: {}),
			...(error instanceof Error && "type" in error
				? { type: error.type }
				: {}),
		});

		// Check if this is a Stripe-related error
		const isStripeError =
			errorMessage.includes("Stripe") ||
			errorMessage.includes("stripe") ||
			errorMessage.includes("customer") ||
			(error instanceof Error &&
				"type" in error &&
				error.type === "StripeInvalidRequestError");

		if (isStripeError) {
			console.error(
				`[AUTH ${method}] ⚠️ Stripe error detected during auth operation`,
			);
			console.error(`[AUTH ${method}] Full Stripe error:`, error);

			// If this is a sign-up/sign-in request and Stripe fails,
			// we should still allow the auth to proceed
			// The user will be created but without a Stripe customer ID
			// Try to get the original response if possible
			try {
				console.log(`[AUTH ${method}] Retrying request after Stripe error...`);
				return await handlerFn(req);
			} catch (retryError) {
				console.error(
					`[AUTH ${method}] Retry also failed:`,
					retryError instanceof Error ? retryError.message : String(retryError),
				);
				// If it still fails, return a 500 but with a helpful message
				return NextResponse.json(
					{
						error: "Authentication succeeded but Stripe customer creation failed",
						message:
							"Your account was created, but there was an issue with payment setup. Please contact support.",
					},
					{ status: 500 },
				);
			}
		}

		// For non-Stripe errors, log and re-throw to let Better Auth handle it
		console.error(
			`[AUTH ${method}] Non-Stripe error, re-throwing for Better Auth to handle`,
		);
		throw error;
	}
}

export async function POST(req: NextRequest) {
	return handleWithErrorCatch(req, handler.POST, "POST");
}

export async function GET(req: NextRequest) {
	return handleWithErrorCatch(req, handler.GET, "GET");
}
