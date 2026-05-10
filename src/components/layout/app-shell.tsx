import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { BarChart3, CalendarDays, Plus, Route, UserRound } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { LogoutButton } from "@/components/layout/logout-button";
import { Button } from "@/components/ui/button";
import type { UserProfile } from "@/lib/types";
import { initials } from "@/lib/utils";

export function AppShell({ children, user, profile }: { children: React.ReactNode; user: User; profile?: UserProfile | null }) {
  const displayName = profile?.name || user.user_metadata?.name || user.email || "Traveler";

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-background/82 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard">
                <BarChart3 />
                Dashboard
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/trips">
                <Route />
                My Trips
              </Link>
            </Button>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="accent" size="sm">
              <Link href="/trips/new">
                <Plus />
                <span className="hidden sm:inline">New Trip</span>
              </Link>
            </Button>
            <Link
              href="/profile"
              className="hidden items-center gap-3 rounded-md border border-white/10 bg-white/[0.04] px-3 py-1.5 transition hover:border-cyan-300/25 hover:bg-white/[0.07] md:flex"
            >
              <span className="flex size-7 items-center justify-center rounded-md bg-white/[0.08] text-xs font-semibold">
                {profile?.avatar ? (
                  <span className="size-full rounded-md bg-cover bg-center" style={{ backgroundImage: `url(${profile.avatar})` }} />
                ) : (
                  initials(displayName)
                )}
              </span>
              <span className="max-w-36 truncate text-sm text-muted-foreground">{displayName}</span>
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="container py-6 md:py-8">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-background/90 backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-4">
          <Link className="flex flex-col items-center gap-1 px-3 py-3 text-xs text-muted-foreground" href="/dashboard">
            <CalendarDays className="size-4" />
            Home
          </Link>
          <Link className="flex flex-col items-center gap-1 px-3 py-3 text-xs text-muted-foreground" href="/trips">
            <Route className="size-4" />
            Trips
          </Link>
          <Link className="flex flex-col items-center gap-1 px-3 py-3 text-xs text-cyan-100" href="/trips/new">
            <Plus className="size-4" />
            Create
          </Link>
          <Link className="flex flex-col items-center gap-1 px-3 py-3 text-xs text-muted-foreground" href="/profile">
            <UserRound className="size-4" />
            Profile
          </Link>
        </div>
      </nav>
    </div>
  );
}
