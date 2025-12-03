"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, Compass, Clock, Heart } from "lucide-react";

interface MenuItem {
  href: "/" | "/progress" | "/liked";
  label: string;
  iconName: "compass" | "clock" | "heart";
}

const iconMap = {
  compass: Compass,
  clock: Clock,
  heart: Heart,
};

export function MobileMenu({ pathname, menuItems }: { pathname: string; menuItems: MenuItem[] }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        className="p-2 hover:bg-muted rounded-md transition-colors"
        aria-label="Toggle menu"
      >
        {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile Menu Dropdown */}
      {isMenuOpen && (
        <div className="md:hidden border-t py-2 absolute left-0 right-0 top-full bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60 border-b z-50">
          <div className="container mx-auto px-4">
            <nav className="flex flex-col gap-1">
              {menuItems.map(item => {
                const Icon = iconMap[item.iconName];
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
        </div>
      )}
    </>
  );
}
