"use client";

import { Circle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface EpisodeWatchedButtonProps {
	imdbId: string;
	seasonNumber: number;
	episodeNumber: number;
	isWatched: boolean;
	onToggle: (episodeNumber: number, isWatched: boolean) => void;
	onMarkUntil: (episodeNumber: number) => void;
	isLoading: boolean;
}

export function EpisodeWatchedButton({
	imdbId,
	seasonNumber,
	episodeNumber,
	isWatched,
	onToggle,
	onMarkUntil,
	isLoading,
}: EpisodeWatchedButtonProps) {
	const [showDropdown, setShowDropdown] = useState(false);
	const longPressTimer = useRef<NodeJS.Timeout | null>(null);
	const hasLongPressed = useRef(false);

	const handleStart = () => {
		if (isWatched) return; // Only show dropdown for unwatched episodes
		hasLongPressed.current = false;
		longPressTimer.current = setTimeout(() => {
			hasLongPressed.current = true;
			setShowDropdown(true);
		}, 500); // 500ms for long press
	};

	const handleEnd = () => {
		if (longPressTimer.current) {
			clearTimeout(longPressTimer.current);
			longPressTimer.current = null;
		}
	};

	const handleClick = (e: React.MouseEvent) => {
		e.preventDefault();
		// Only toggle if it wasn't a long press
		if (!hasLongPressed.current && !showDropdown) {
			onToggle(episodeNumber, !isWatched);
		}
		hasLongPressed.current = false;
	};

	const dropdownItems = [
		{
			label: "Mark as watched",
			onClick: () => {
				onToggle(episodeNumber, true);
				setShowDropdown(false);
			},
		},
		{
			label: "Mark watched until this",
			onClick: () => {
				onMarkUntil(episodeNumber);
				setShowDropdown(false);
			},
		},
	];

	// Close dropdown when clicking outside
	const containerRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				containerRef.current &&
				!containerRef.current.contains(event.target as Node)
			) {
				setShowDropdown(false);
			}
		};

		if (showDropdown) {
			document.addEventListener("mousedown", handleClickOutside);
		}

		return () => {
			document.removeEventListener("mousedown", handleClickOutside);
		};
	}, [showDropdown]);

	if (isWatched) {
		// Watched episodes - just toggle on click
		return (
			<button
				onClick={(e) => {
					e.preventDefault();
					onToggle(episodeNumber, false);
				}}
				disabled={isLoading}
				className="p-1 hover:bg-muted rounded-full transition-colors disabled:opacity-50 cursor-pointer"
				title="Mark as unwatched"
			>
				<Circle className="w-5 h-5 fill-black text-black" />
			</button>
		);
	}

	// Unwatched episodes - long press for dropdown
	return (
		<div className="relative" ref={containerRef}>
			<button
				onMouseDown={handleStart}
				onMouseUp={handleEnd}
				onMouseLeave={handleEnd}
				onTouchStart={handleStart}
				onTouchEnd={handleEnd}
				onClick={handleClick}
				disabled={isLoading}
				className="p-1 hover:bg-muted rounded-full transition-colors disabled:opacity-50 cursor-pointer"
				title="Click to mark as watched, long press for options"
			>
				<Circle className="w-5 h-5 text-black" />
			</button>
			{showDropdown && (
				<div className="absolute left-0 mt-2 w-56 rounded-md border bg-popover shadow-md z-50">
					<div className="p-1">
						{dropdownItems.map((item, index) => (
							<button
								key={index}
								onClick={() => {
									item.onClick();
									setShowDropdown(false);
								}}
								className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors text-left hover:bg-accent hover:text-accent-foreground cursor-pointer"
							>
								<span>{item.label}</span>
							</button>
						))}
					</div>
				</div>
			)}
		</div>
	);
}
