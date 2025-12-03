import { Suspense } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { Nav } from "./nav";

async function NavWithAuth() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return null;
  }

  return <Nav />;
}

function NavSkeleton() {
  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex md:hidden items-center justify-between gap-2 py-3">
          <div className="w-10 h-10 bg-muted rounded-md animate-pulse" />
          <div className="flex-1 max-w-xs h-10 bg-muted rounded-md animate-pulse" />
          <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
        </div>
        <div className="hidden md:flex items-center justify-between gap-6 py-3">
          <div className="flex items-center gap-6">
            <div className="h-6 w-20 bg-muted rounded animate-pulse" />
            <div className="flex items-center gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-10 w-24 bg-muted rounded-md animate-pulse" />
              ))}
            </div>
          </div>
          <div className="flex-1 max-w-md h-10 bg-muted rounded-md animate-pulse" />
          <div className="w-10 h-10 rounded-full bg-muted animate-pulse" />
        </div>
      </div>
    </nav>
  );
}

export function NavWrapper() {
  return (
    <Suspense fallback={<NavSkeleton />}>
      <NavWithAuth />
    </Suspense>
  );
}
