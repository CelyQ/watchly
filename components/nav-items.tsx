"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Clock } from "lucide-react";
import { NavHeartIcon } from "./nav-heart-icon";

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
};

export function NavItems() {
  const pathname = usePathname();

  return (
    <>
      {menuItems.map(item => {
        const Icon = item.iconName === "heart" ? NavHeartIcon : iconMap[item.iconName];
        const isActive =
          pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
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
    </>
  );
}

