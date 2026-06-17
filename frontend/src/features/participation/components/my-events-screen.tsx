"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageContainer } from "@/components/layout/page-container";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/use-auth";
import { getMyParticipations } from "@/services/participation/participation-api";
import { ApiError } from "@/services/api-error";
import type { MyParticipation, MyParticipationsQuery } from "@/features/participation/types";

import { MyEventCard } from "./my-event-card";
import { MyEventsEmptyState } from "./my-events-empty-state";

type ListState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: MyParticipation[] };

interface FilterDef {
  key: string;
  label: string;
  query: MyParticipationsQuery;
  emptyMessage: string;
  createdByMe?: boolean;
  emptyCta?: { label: string; href: string };
}

const FILTERS: FilterDef[] = [
  { key: "upcoming", label: "Upcoming", query: { upcoming: true }, emptyMessage: "No upcoming events. Join one from the feed." },
  { key: "past", label: "Past", query: { upcoming: false }, emptyMessage: "No past events yet." },
  {
    key: "created",
    label: "Created by me",
    query: {},
    createdByMe: true,
    emptyMessage: "You haven't created any events yet.",
    emptyCta: { label: "Create an event", href: "/events/create" },
  },
  { key: "joined", label: "Joined", query: { status: "JOINED" }, emptyMessage: "You haven't joined any events yet." },
  { key: "waitlisted", label: "Waitlisted", query: { status: "WAITLISTED" }, emptyMessage: "You're not on any waitlists." },
  { key: "attended", label: "Attended", query: { status: "ATTENDED" }, emptyMessage: "No attended events yet." },
  { key: "no_show", label: "No-show", query: { status: "NO_SHOW" }, emptyMessage: "No no-shows. Keep it up!" },
  { key: "cancelled", label: "Cancelled", query: { status: "CANCELLED" }, emptyMessage: "You haven't left any events." },
];

const DEFAULT_FILTER = FILTERS[0] as FilterDef;

export function MyEventsScreen() {
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const [activeKey, setActiveKey] = React.useState<string>(DEFAULT_FILTER.key);
  const [state, setState] = React.useState<ListState>({ status: "loading" });

  const activeFilter = FILTERS.find((filter) => filter.key === activeKey) ?? DEFAULT_FILTER;
  const userId = user?.id;

  const load = React.useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    const filter = FILTERS.find((item) => item.key === activeKey) ?? DEFAULT_FILTER;
    setState({ status: "loading" });
    try {
      // "Created by me" has no backend filter: pull the user's participations
      // (creators are auto-joined) and keep the ones they created, client-side.
      const data = await getMyParticipations({ ...filter.query, limit: filter.createdByMe ? 100 : 50 });
      const items =
        filter.createdByMe && userId
          ? data.items.filter((participation) => participation.event.creator.id === userId)
          : data.items;
      setState({ status: "ready", items });
    } catch (caught) {
      if (caught instanceof ApiError && caught.isUnauthorized) {
        logout();
        return;
      }
      setState({ status: "error" });
    }
  }, [isAuthenticated, activeKey, logout, userId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  if (authLoading) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <Header />
        <ListSkeleton />
      </PageContainer>
    );
  }

  if (!isAuthenticated) {
    return <SignedOut />;
  }

  return (
    <PageContainer className="flex flex-col gap-6">
      <Header />

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((filter) => {
          const active = filter.key === activeKey;
          return (
            <button
              key={filter.key}
              type="button"
              onClick={() => setActiveKey(filter.key)}
              aria-pressed={active}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                active
                  ? "border-primary/40 bg-primary/15 text-accent"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground",
              )}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      <ListBody
        state={state}
        emptyMessage={activeFilter.emptyMessage}
        emptyCta={activeFilter.emptyCta}
        onRetry={load}
      />
    </PageContainer>
  );
}

function ListBody({
  state,
  emptyMessage,
  emptyCta,
  onRetry,
}: {
  state: ListState;
  emptyMessage: string;
  emptyCta?: { label: string; href: string };
  onRetry: () => void;
}) {
  if (state.status === "loading") {
    return <ListSkeleton />;
  }
  if (state.status === "error") {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <AlertTriangle className="size-8 text-destructive" />
        <p className="max-w-xs text-sm text-muted-foreground">
          Couldn&rsquo;t load your events. Please try again.
        </p>
        <Button variant="outline" onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  }
  if (state.items.length === 0) {
    return <MyEventsEmptyState message={emptyMessage} cta={emptyCta} />;
  }
  return (
    <div className="flex flex-col gap-4">
      {state.items.map((participation) => (
        <MyEventCard key={participation.id} participation={participation} />
      ))}
    </div>
  );
}

function Header() {
  return (
    <header className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">My events</h1>
      <p className="text-sm text-muted-foreground">Events you&rsquo;ve joined, attended, or left.</p>
    </header>
  );
}

function SignedOut() {
  return (
    <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">My events</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Log in to see the events you&rsquo;ve joined and where you&rsquo;re on the waitlist.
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

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      {[0, 1, 2].map((index) => (
        <div key={index} className="h-32 animate-pulse rounded-xl bg-elevated" />
      ))}
    </div>
  );
}
