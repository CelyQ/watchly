import Link from "next/link";
import { headers } from "next/headers";
import { Compass, Clock, Heart } from "lucide-react";
import { NavSearch } from "./nav-search";
import { NavUserButton } from "./nav-user-button";
import { MobileMenu } from "./nav-mobile-menu";

const menuItems: Array<{
  href: "/" | "/progress" | "/liked";
  label: string;
  iconName: "compass" | "clock" | "heart";
}> = [
  { href: "/", label: "Discover", iconName: "compass" },
  { href: "/progress", label: "Progress", iconName: "clock" },
  { href: "/liked", label: "Liked", iconName: "heart" },
];

const iconMap = {
  compass: Compass,
  clock: Clock,
  heart: Heart,
};

export async function Nav() {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || headersList.get("x-invoke-path") || "/";

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="container mx-auto px-4">
        {/* Mobile Layout: Centered search & hamburger */}
        <div className="flex md:hidden items-center justify-between gap-2 py-3 relative">
          <MobileMenu pathname={pathname} menuItems={menuItems} />
          <NavSearch />
          <NavUserButton />
        </div>

        {/* Desktop Layout: Search and menu items flex-between */}
        <div className="hidden md:flex items-center justify-between gap-6 py-3">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-xl font-bold">
              Watchly
            </Link>
            <nav className="flex items-center gap-4">
              {menuItems.map(item => {
                const Icon = iconMap[item.iconName];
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

          <NavSearch />
          <NavUserButton />
        </div>
      </div>
    </nav>
  );
}
