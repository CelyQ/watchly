"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, User as UserIcon } from "lucide-react";
import { useSession, signOut } from "@/lib/auth-client";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu } from "@/components/ui/dropdown-menu";

export function NavUserButton() {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();

  useEffect(() => {
    setMounted(true);
  }, []);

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

  if (!mounted || sessionLoading) {
    return (
      <>
        <div className="w-8 h-8 rounded-full bg-muted animate-pulse md:hidden" />
        <div className="w-10 h-10 rounded-full bg-muted animate-pulse hidden md:block" />
      </>
    );
  }

  if (!session?.user) {
    return null;
  }

  return (
    <>
      {/* Mobile Avatar */}
      <DropdownMenu items={userDropdownItems} align="right">
        <Avatar
          src={session.user.image}
          alt={session.user.name || "User"}
          fallback={session.user.name || "User"}
          className="w-8 h-8 md:hidden"
        />
      </DropdownMenu>

      {/* Desktop Avatar */}
      <DropdownMenu items={userDropdownItems} align="right">
        <Avatar
          src={session.user.image}
          alt={session.user.name || "User"}
          fallback={session.user.name || "User"}
          className="w-10 h-10 hidden md:block"
        />
      </DropdownMenu>
    </>
  );
}
