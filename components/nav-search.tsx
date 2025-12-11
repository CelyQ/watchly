"use client";

import { usePathname } from "next/navigation";
import { useQueryState } from "nuqs";
import { Search } from "lucide-react";

export function NavSearch() {
	const pathname = usePathname();
	const isDiscoveryPage = pathname === "/";
	const [searchQuery, setSearchQuery] = useQueryState("q");

	if (!isDiscoveryPage) {
		return null;
	}

	return (
		<>
			{/* Mobile Search */}
			<form className="flex-1 max-w-xs md:hidden">
				<div className="relative">
					<Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
					<input
						type="text"
						placeholder="Search..."
						value={searchQuery || ""}
						onChange={(e) => setSearchQuery(e.target.value)}
						className="w-full pl-10 pr-4 py-2 bg-muted rounded-md border border-input focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
					/>
				</div>
			</form>

			{/* Desktop Search */}
			<form className="flex-1 max-w-md hidden md:block">
				<div className="relative">
					<Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
					<input
						type="text"
						placeholder="Search movies and TV shows..."
						value={searchQuery || ""}
						onChange={(e) => setSearchQuery(e.target.value)}
						className="w-full pl-10 pr-4 py-2 bg-muted rounded-md border border-input focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
					/>
				</div>
			</form>
		</>
	);
}
