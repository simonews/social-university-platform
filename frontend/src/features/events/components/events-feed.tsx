"use client";

import * as React from "react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getEvents } from "@/services/events/events-api";
import type { EventListItem, EventSort } from "@/features/events/types";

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

export function EventsFeed() {
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [sort, setSort] = React.useState<EventSort>("upcoming");
  const [state, setState] = React.useState<FeedState>({ status: "loading" });

  // Debounce the search input so we don't query on every keystroke.
  React.useEffect(() => {
    const handle = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(handle);
  }, [search]);

  const load = React.useCallback(async () => {
    setState({ status: "loading" });
    try {
      const data = await getEvents({
        sort,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      setState({ status: "ready", items: data.items });
    } catch {
      setState({ status: "error" });
    }
  }, [sort, debouncedSearch]);

  React.useEffect(() => {
    void load();
  }, [load]);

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
      </div>

      <FeedBody state={state} hasSearch={debouncedSearch.length > 0} onRetry={load} />
    </div>
  );
}

function FeedBody({
  state,
  hasSearch,
  onRetry,
}: {
  state: FeedState;
  hasSearch: boolean;
  onRetry: () => void;
}) {
  if (state.status === "loading") {
    return <FeedSkeleton />;
  }
  if (state.status === "error") {
    return <EventsErrorState onRetry={onRetry} />;
  }
  if (state.items.length === 0) {
    return (
      <EventsEmptyState
        message={hasSearch ? "No events match your search." : undefined}
      />
    );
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
