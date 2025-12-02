"use client";

import Image from "next/image";
import { User } from "lucide-react";

interface AvatarProps {
  src?: string | null;
  alt?: string;
  fallback?: string;
  className?: string;
}

export function Avatar({ src, alt = "User", fallback, className = "" }: AvatarProps) {
  const initials = fallback
    ?.split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

  return (
    <div className={`relative flex items-center justify-center rounded-full bg-muted overflow-hidden ${className}`}>
      {src ? (
        <Image src={src} alt={alt} fill className="object-cover" sizes="40px" />
      ) : (
        <div className="flex items-center justify-center w-full h-full text-muted-foreground">
          {fallback ? (
            <span className="text-sm font-medium">{initials}</span>
          ) : (
            <User className="w-4 h-4" />
          )}
        </div>
      )}
    </div>
  );
}

