"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarDays, ChevronRight, LogOut, Settings } from "lucide-react";

import { PageContainer } from "@/components/layout/page-container";
import { TagPill } from "@/components/common/tag-pill";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ReliabilitySummaryCard } from "@/features/reliability/components/reliability-summary-card";
import { useAuth } from "@/features/auth/use-auth";
import type { AuthUser } from "@/features/auth/types";

export function ProfileScreen() {
  const { user, isAuthenticated, isLoading, logout, refreshMe } = useAuth();

  // Refresh from /auth/me when the screen opens so the data (and interests,
  // which the login response omits) is current. `refreshMe` is stable.
  React.useEffect(() => {
    if (isAuthenticated) {
      void refreshMe();
    }
  }, [isAuthenticated, refreshMe]);

  if (isLoading) {
    return <ProfileSkeleton />;
  }
  if (!isAuthenticated || !user) {
    return <ProfileSignedOut />;
  }
  return <ProfileSignedIn user={user} onLogout={logout} />;
}

function ProfileSignedIn({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const subtitle = [user.university, user.course].filter(Boolean).join(" · ");

  return (
    <PageContainer className="flex flex-col gap-8">
      <header className="flex items-center gap-4">
        <Avatar name={user.displayName} />
        <div className="flex flex-col">
          <h1 className="text-xl font-semibold tracking-tight">{user.displayName}</h1>
          <p className="text-sm text-muted-foreground">@{user.username}</p>
          {subtitle ? <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p> : null}
          <Link
            href={`/users/${user.id}`}
            className="mt-1 w-fit text-xs font-medium text-accent underline-offset-2 hover:underline"
          >
            View public profile
          </Link>
        </div>
      </header>

      {user.bio ? <p className="text-sm text-foreground/90">{user.bio}</p> : null}

      <ReliabilitySummaryCard fallbackScore={user.reliabilityScore} />

      <Link href="/my-events" className="block focus-visible:outline-none">
        <Card className="transition-colors hover:border-primary/40">
          <CardContent className="flex items-center justify-between gap-3 p-5">
            <span className="inline-flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary/15 text-accent">
                <CalendarDays className="size-4" />
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-medium text-foreground">My events</span>
                <span className="text-xs text-muted-foreground">Joined, waitlisted, attended</span>
              </span>
            </span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </CardContent>
        </Card>
      </Link>

      <Link href="/profile/settings" className="block focus-visible:outline-none">
        <Card className="transition-colors hover:border-primary/40">
          <CardContent className="flex items-center justify-between gap-3 p-5">
            <span className="inline-flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary/15 text-accent">
                <Settings className="size-4" />
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-medium text-foreground">Settings</span>
                <span className="text-xs text-muted-foreground">Edit profile and interests</span>
              </span>
            </span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </CardContent>
        </Card>
      </Link>

      {user.interests && user.interests.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Interests</h2>
          <div className="flex flex-wrap gap-2">
            {user.interests.map((tag) => (
              <TagPill key={tag.id} variant="primary">
                {tag.name}
              </TagPill>
            ))}
          </div>
        </section>
      ) : null}

      <Button variant="outline" className="w-full" onClick={onLogout}>
        <LogOut className="size-4" />
        Log out
      </Button>
    </PageContainer>
  );
}

function ProfileSignedOut() {
  return (
    <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Your profile</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Log in or create an account to see your reliability score, interests, and events.
        </p>
      </div>
      <Card className="w-full max-w-sm">
        <CardContent className="flex flex-col gap-3 p-5">
          <Button asChild className="w-full">
            <Link href="/login">Log in</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/register">Create account</Link>
          </Button>
        </CardContent>
      </Card>
    </PageContainer>
  );
}

function ProfileSkeleton() {
  return (
    <PageContainer className="flex flex-col gap-8" aria-busy="true">
      <div className="flex items-center gap-4">
        <div className="size-16 animate-pulse rounded-full bg-elevated" />
        <div className="flex flex-col gap-2">
          <div className="h-5 w-32 animate-pulse rounded bg-elevated" />
          <div className="h-4 w-24 animate-pulse rounded bg-elevated" />
        </div>
      </div>
      <div className="h-24 w-full animate-pulse rounded-xl bg-elevated" />
    </PageContainer>
  );
}

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((part) => part.charAt(0))
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary/20 text-lg font-semibold text-accent">
      {initials || "?"}
    </div>
  );
}
