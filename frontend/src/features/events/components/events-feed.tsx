"use client";

import * as React from "react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/use-auth";
import { getEvents } from "@/services/events/events-api";
import { displayUniversity } from "@/features/universities/universities";
import type { EventListItem, EventScope, EventSort } from "@/features/events/types";

import { EventCard } from "./event-card";
import { EventsEmptyState } from "./events-empty-state";
import { EventsErrorState } from "./events-error-state";

type FeedState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: EventListItem[] };

const SORT_OPTIONS: { value: EventSort; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "recent", label: "Recent" },
  { value: "popular", label: "Popular" },
];

const SCOPE_OPTIONS: { value: EventScope; label: string }[] = [
  { value: "my-university", label: "My university" },
  { value: "all", label: "All universities" },
];

export function EventsFeed() {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();

  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [sort, setSort] = React.useState<EventSort>("upcoming");
  // null until auth resolves; then defaults to my-university (signed in) / all.
  const [scope, setScope] = React.useState<EventScope | null>(null);
  const [state, setState] = React.useState<FeedState>({ status: "loading" });

  // Decide the initial scope once, when auth is known (without overriding a
  // scope the user has since chosen).
  React.useEffect(() => {
    if (!authLoading) {
      setScope((current) => current ?? (isAuthenticated ? "my-university" : "all"));
    }
  }, [authLoading, isAuthenticated]);

  // Debounce the search input so we don't query on every keystroke.
  React.useEffect(() => {
    const handle = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(handle);
  }, [search]);

  const load = React.useCallback(async () => {
    if (scope === null) {
      return; // wait until the initial scope is decided
    }
    setState({ status: "loading" });
    try {
      const data = await getEvents({
        sort,
        scope,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      setState({ status: "ready", items: data.items });
    } catch {
      setState({ status: "error" });
    }
  }, [sort, scope, debouncedSearch]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const myUniversity = scope === "my-university";
  const scopeLabel = myUniversity
    ? `Showing events at ${displayUniversity(user?.university)}`
    : "Showing events from all universities";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search events…"
            className="pl-9"
            aria-label="Search events"
          />
        </div>

        {isAuthenticated ? (
          <div className="flex gap-2">
            {SCOPE_OPTIONS.map((option) => {
              const active = option.value === scope;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setScope(option.value)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-primary/40 bg-primary/15 text-accent"
                      : "border-border bg-surface text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="flex gap-2">
          {SORT_OPTIONS.map((option) => {
            const active = option.value === sort;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setSort(option.value)}
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-primary/40 bg-primary/15 text-accent"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {scope !== null ? (
          <p className="text-xs text-muted-foreground">{scopeLabel}</p>
        ) : null}
      </div>

      <FeedBody
        state={state}
        hasSearch={debouncedSearch.length > 0}
        myUniversity={myUniversity}
        canCreate={isAuthenticated}
        onRetry={load}
      />
    </div>
  );
}

function FeedBody({
  state,
  hasSearch,
  myUniversity,
  canCreate,
  onRetry,
}: {
  state: FeedState;
  hasSearch: boolean;
  myUniversity: boolean;
  canCreate: boolean;
  onRetry: () => void;
}) {
  if (state.status === "loading") {
    return <FeedSkeleton />;
  }
  if (state.status === "error") {
    return <EventsErrorState onRetry={onRetry} />;
  }
  if (state.items.length === 0) {
    if (hasSearch) {
      return <EventsEmptyState message="No events match your search." />;
    }
    if (myUniversity) {
      return (
        <EventsEmptyState
          message="No events at your university yet."
          cta={canCreate ? { label: "Create an event", href: "/events/create" } : undefined}
        />
      );
    }
    return <EventsEmptyState />;
  }
  return (
    <div className="flex flex-col gap-4">
      {state.items.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      {[0, 1, 2].map((index) => (
        <div key={index} className="h-36 animate-pulse rounded-xl bg-elevated" />
      ))}
    </div>
  );
}
