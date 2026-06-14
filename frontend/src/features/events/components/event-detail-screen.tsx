"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Lock, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TagPill } from "@/components/common/tag-pill";
import { PageContainer } from "@/components/layout/page-container";
import { formatEventWhen } from "@/lib/date-format";
import { getEventById } from "@/services/events/events-api";
import { ApiError } from "@/services/api-error";
import { ParticipationPanel } from "@/features/participation/components/participation-panel";
import type { EventCreatorSummary, EventDetail, EventStatus } from "@/features/events/types";

type DetailState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error" }
  | { status: "ready"; event: EventDetail };

const STATUS_LABELS: Record<EventStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

export function EventDetailScreen({ eventId }: { eventId: string }) {
  const [state, setState] = React.useState<DetailState>({ status: "loading" });

  const load = React.useCallback(
    async (showLoading: boolean) => {
      if (showLoading) {
        setState({ status: "loading" });
      }
      try {
        const event = await getEventById(eventId);
        setState({ status: "ready", event });
      } catch (caught) {
        // Only replace the view with an error/not-found screen on the initial
        // load; a silent refresh failure keeps the currently displayed event.
        if (showLoading) {
          if (caught instanceof ApiError && caught.status === 404) {
            setState({ status: "notfound" });
          } else {
            setState({ status: "error" });
          }
        }
      }
    },
    [eventId],
  );

  // Full (re)load shows the skeleton; refresh updates in place after an action.
  const reload = React.useCallback(() => load(true), [load]);
  const refresh = React.useCallback(() => load(false), [load]);

  React.useEffect(() => {
    void reload();
  }, [reload]);

  if (state.status === "loading") {
    return <DetailSkeleton />;
  }
  if (state.status === "notfound") {
    return (
      <DetailMessage
        title="Event not found"
        body="This event doesn't exist or isn't available to you."
      />
    );
  }
  if (state.status === "error") {
    return (
      <DetailMessage
        title="Something went wrong"
        body="Couldn't load this event. Please try again."
        onRetry={reload}
      />
    );
  }

  return <EventDetailView event={state.event} onChanged={refresh} />;
}

function EventDetailView({ event, onChanged }: { event: EventDetail; onChanged: () => void }) {
  return (
    <PageContainer className="flex flex-col gap-6">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back
      </Link>

      <header className="flex flex-col gap-3">
        {(event.visibility === "PRIVATE" || event.status !== "ACTIVE") && (
          <div className="flex flex-wrap gap-2">
            {event.visibility === "PRIVATE" ? (
              <TagPill variant="muted" className="gap-1">
                <Lock className="size-3" /> Private
              </TagPill>
            ) : null}
            {event.status !== "ACTIVE" ? (
              <TagPill variant="muted">{STATUS_LABELS[event.status]}</TagPill>
            ) : null}
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-tight">{event.title}</h1>
        <p className="text-sm text-muted-foreground">
          Hosted by {event.creator.displayName} · @{event.creator.username}
        </p>
      </header>

      <Card>
        <CardContent className="flex flex-col gap-3 p-5 text-sm">
          <span className="inline-flex items-center gap-2">
            <CalendarDays className="size-4 text-muted-foreground" />
            {formatEventWhen(event.startTime, event.endTime)}
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin className="size-4 text-muted-foreground" />
            {event.locationName}
          </span>
        </CardContent>
      </Card>

      <ParticipationPanel
        eventId={event.id}
        participantsCount={event.participantsCount}
        availableSpots={event.availableSpots}
        onChanged={onChanged}
      />

      {event.description ? (
        <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
          {event.description}
        </p>
      ) : null}

      {event.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {event.tags.map((tag) => (
            <TagPill key={tag.id} variant="muted">
              #{tag.name}
            </TagPill>
          ))}
        </div>
      ) : null}

      {event.participants.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Who&rsquo;s going</h2>
          <div className="flex flex-wrap gap-2">
            {event.participants.map((participant) => (
              <ParticipantChip key={participant.id} user={participant} />
            ))}
          </div>
        </section>
      ) : null}
    </PageContainer>
  );
}

function ParticipantChip({ user }: { user: EventCreatorSummary }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3">
      <span className="flex size-6 items-center justify-center rounded-full bg-primary/20 text-[10px] font-semibold text-accent">
        {initialsOf(user.displayName)}
      </span>
      <span className="text-xs text-foreground">{user.displayName}</span>
    </span>
  );
}

function initialsOf(name: string): string {
  const initials = name
    .split(" ")
    .map((part) => part.charAt(0))
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return initials || "?";
}

function DetailMessage({
  title,
  body,
  onRetry,
}: {
  title: string;
  body: string;
  onRetry?: () => void;
}) {
  return (
    <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to events
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p className="max-w-xs text-sm text-muted-foreground">{body}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </PageContainer>
  );
}

function DetailSkeleton() {
  return (
    <PageContainer className="flex flex-col gap-6" aria-busy="true">
      <div className="h-4 w-16 animate-pulse rounded bg-elevated" />
      <div className="flex flex-col gap-3">
        <div className="h-7 w-2/3 animate-pulse rounded bg-elevated" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-elevated" />
      </div>
      <div className="h-28 w-full animate-pulse rounded-xl bg-elevated" />
      <div className="h-16 w-full animate-pulse rounded bg-elevated" />
    </PageContainer>
  );
}
