"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, Menu, X, Compass, Clock, Heart, LogOut, User as UserIcon } from "lucide-react";
import { useSession, signOut } from "@/lib/auth-client";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu } from "@/components/ui/dropdown-menu";

export function Nav() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const { data: session, isPending: sessionLoading } = useSession();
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

  const handleLogout = async () => {
    await signOut();
    router.push("/auth/sign-in");
  };

  const userDropdownItems = [
    {
      label: "Profile",
      icon: UserIcon,
      onClick: () => {
        // TODO: Navigate to profile page
        console.log("Navigate to profile");
      },
      disabled: true,
    },
    {
      label: "Logout",
      icon: LogOut,
      onClick: handleLogout,
      separator: true,
    },
  ];

  const menuItems: Array<{
    href: "/" | "/progress" | "/liked";
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { href: "/", label: "Discover", icon: Compass },
    { href: "/progress", label: "Progress", icon: Clock },
    { href: "/liked", label: "Liked", icon: Heart },
  ];

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="container mx-auto px-4">
        {/* Mobile Layout: Centered search & hamburger */}
        <div className="flex md:hidden items-center justify-between gap-2 py-3">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 hover:bg-muted rounded-md transition-colors"
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <form onSubmit={handleSearch} className="flex-1 max-w-xs">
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

          {sessionLoading ? (
            <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
          ) : session?.user ? (
            <DropdownMenu items={userDropdownItems} align="right">
              <Avatar
                src={session.user.image}
                alt={session.user.name || "User"}
                fallback={session.user.name || "User"}
                className="w-8 h-8"
              />
            </DropdownMenu>
          ) : null}
        </div>

        {/* Desktop Layout: Search and menu items flex-between */}
        <div className="hidden md:flex items-center justify-between gap-6 py-3">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-xl font-bold">
              Watchly
            </Link>
            <nav className="flex items-center gap-4">
              {menuItems.map(item => {
                const Icon = item.icon;
                const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md transition-colors ${
                      isActive
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <form onSubmit={handleSearch} className="flex-1 max-w-md">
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

          {sessionLoading ? (
            <div className="w-10 h-10 rounded-full bg-muted animate-pulse" />
          ) : session?.user ? (
            <DropdownMenu items={userDropdownItems} align="right">
              <Avatar
                src={session.user.image}
                alt={session.user.name || "User"}
                fallback={session.user.name || "User"}
                className="w-10 h-10"
              />
            </DropdownMenu>
          ) : null}
        </div>

        {/* Mobile Menu Dropdown */}
        {isMenuOpen && (
          <div className="md:hidden border-t py-2">
            <nav className="flex flex-col gap-1">
              {menuItems.map(item => {
                const Icon = item.icon;
                const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-2 rounded-md transition-colors ${
                      isActive
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>
    </nav>
  );
}
