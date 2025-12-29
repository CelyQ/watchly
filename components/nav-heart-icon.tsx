"use client";

import { usePathname } from "next/navigation";
import { Heart } from "lucide-react";

export function NavHeartIcon({ className }: { className?: string }) {
	const pathname = usePathname();
	const isLikedPage = pathname === "/liked";

	return (
		<Heart
			className={`${className || "w-4 h-4"} ${isLikedPage ? "fill-red-500 text-red-500" : ""}`}
		/>
	);
}





