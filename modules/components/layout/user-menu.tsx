"use client";

import { getUser, signOut } from "@/modules/server/actions/auth";
import { Avatar } from "@/modules/components/ui/avatar";
import { Button } from "@/modules/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/modules/components/ui/popover";
import type { SessionUser } from "@/modules/types/session-user";
import { LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function UserMenu() {
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    let isMounted = true;

    getUser().then((user) => {
      if (isMounted) {
        setUser(user);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!user) {
    return null;
  }

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      if (error instanceof Error && !error.message.includes("NEXT_REDIRECT")) {
        toast.error("Error during logout");
      }
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-11 w-full min-w-0 items-center gap-3 rounded-xl border border-sidebar-border bg-sidebar px-3 text-sidebar-foreground transition-colors duration-150 hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <Avatar className="size-6 shrink-0">
            <div className="flex size-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {user.name.charAt(0).toUpperCase() ||
                user.email.charAt(0).toUpperCase() ||
                "U"}
            </div>
          </Avatar>
          <span className="min-w-0 flex-1 truncate text-left text-sm font-medium">
            {user.name || user.email}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-2" align="start" side="top">
        <div className="flex flex-col gap-1">
          <Button
            variant="ghost"
            className="w-full justify-start px-3 py-2 h-auto font-normal"
            asChild
          >
            <Link href="/settings" className="flex items-center gap-3">
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </Link>
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start px-3 py-2 h-auto font-normal text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={handleLogout}
          >
            <LogOut className="mr-3 h-4 w-4" />
            <span>Log out</span>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
