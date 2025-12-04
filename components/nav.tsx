import Link from "next/link";
import { NavSearch } from "./nav-search";
import { NavUserButton } from "./nav-user-button";
import { MobileMenu } from "./nav-mobile-menu";
import { NavItems } from "./nav-items";

export async function Nav() {
  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="container mx-auto px-4">
        {/* Mobile Layout: Centered search & hamburger */}
        <div className="flex md:hidden items-center justify-between gap-2 py-3 relative">
          <MobileMenu />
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
              <NavItems />
            </nav>
          </div>

          <NavSearch />
          <NavUserButton />
        </div>
      </div>
    </nav>
  );
}
