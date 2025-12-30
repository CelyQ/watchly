import type { Metadata } from "next";
import { Syne, DM_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { Providers } from "./providers";

import "./globals.css";

const syne = Syne({
	variable: "--font-syne",
	subsets: ["latin"],
	weight: ["400", "500", "600", "700", "800"],
});

const dmSans = DM_Sans({
	variable: "--font-dm-sans",
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
	title: "Watchly — Track What You Watch",
	description:
		"Never lose track of your favorite movies and TV shows. Watchly helps you organize, discover, and share what you're watching.",
	icons: {
		icon: "/favicon.ico",
	},
	openGraph: {
		title: "Watchly — Track What You Watch",
		description:
			"Never lose track of your favorite movies and TV shows. Watchly helps you organize, discover, and share what you're watching.",
		images: ["/favicon.ico"],
	},
};

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en">
			<body className={`${syne.variable} ${dmSans.variable} antialiased`}>
				<Providers>
					{children}
					<Toaster />
				</Providers>
			</body>
		</html>
	);
}
