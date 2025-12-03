"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

export function NavSearch() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync search query with URL params
  useEffect(() => {
    const query = searchParams.get("q") || "";
    setSearchQuery(query);
  }, [searchParams]);

  // Debounced search - update URL as user types
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      if (pathname === "/") {
        // Only update URL if we're on the home page
        if (searchQuery.trim()) {
          router.push(`/?q=${encodeURIComponent(searchQuery.trim())}`, { scroll: false });
        } else {
          router.push("/", { scroll: false });
        }
      }
    }, 300); // 300ms debounce

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchQuery, router, pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Form submission is now handled by debounced effect
  };

  const isDiscoveryPage = pathname === "/";
  if (!isDiscoveryPage) {
    return null;
  }

  return (
    <>
      {/* Mobile Search */}
      <form onSubmit={handleSearch} className="flex-1 max-w-xs md:hidden">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-muted rounded-md border border-input focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
          />
        </div>
      </form>

      {/* Desktop Search */}
      <form onSubmit={handleSearch} className="flex-1 max-w-md hidden md:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search movies and TV shows..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-muted rounded-md border border-input focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
          />
        </div>
      </form>
    </>
  );
}

