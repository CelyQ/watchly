import { type NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
	const requestHeaders = new Headers(request.headers);
	requestHeaders.set("x-pathname", request.nextUrl.pathname);

	// if (request.nextUrl.pathname === "/") {
	// 	const session = await auth.api.getSession({
	// 		headers: await headers(),
	// 	});

	// 	if (!session) {
	// 		return NextResponse.redirect(new URL("/auth/sign-in", request.url));
	// 	}
	// }

	return NextResponse.next({
		request: {
			headers: requestHeaders,
		},
	});
}

export const config = {
	matcher: [
		/*
		 * Match all request paths except for the ones starting with:
		 * - api (API routes)
		 * - _next/static (static files)
		 * - _next/image (image optimization files)
		 * - favicon.ico (favicon file)
		 */
		"/((?!api|_next/static|_next/image|favicon.ico).*)",
	],
};
