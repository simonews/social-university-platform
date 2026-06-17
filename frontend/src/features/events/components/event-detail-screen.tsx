"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Ban, CalendarDays, Lock, MapPin, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TagPill } from "@/components/common/tag-pill";
import { PageContainer } from "@/components/layout/page-container";
import { formatEventWhen } from "@/lib/date-format";
import { cancelEvent, getEventById } from "@/services/events/events-api";
import { ApiError } from "@/services/api-error";
import { ParticipationPanel } from "@/features/participation/components/participation-panel";
import { AttendanceManagementPanel } from "@/features/attendance/components/attendance-management-panel";
import { useAuth } from "@/features/auth/use-auth";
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
  const { user } = useAuth();
  const isCreator = user?.id === event.creator.id;
  const isActive = event.status === "ACTIVE";
  const canManageAttendance =
    isCreator && (event.status === "ACTIVE" || event.status === "COMPLETED");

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
          Hosted by{" "}
          <Link
            href={`/users/${event.creator.id}`}
            className="font-medium text-foreground underline-offset-2 hover:underline"
          >
            {event.creator.displayName}
          </Link>{" "}
          · @{event.creator.username}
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

      {isCreator && isActive ? (
        <CreatorActions eventId={event.id} onChanged={onChanged} />
      ) : null}

      {isActive ? (
        <ParticipationPanel
          eventId={event.id}
          participantsCount={event.participantsCount}
          availableSpots={event.availableSpots}
          onChanged={onChanged}
        />
      ) : (
        <p className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted-foreground">
          {event.status === "CANCELLED"
            ? "This event has been cancelled."
            : event.status === "COMPLETED"
              ? "This event has ended."
              : "This event isn't open for participation."}
        </p>
      )}

      {canManageAttendance ? (
        <AttendanceManagementPanel eventId={event.id} onChanged={onChanged} />
      ) : null}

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
    <Link
      href={`/users/${user.id}`}
      className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 transition-colors hover:border-primary/40"
    >
      <span className="flex size-6 items-center justify-center rounded-full bg-primary/20 text-[10px] font-semibold text-accent">
        {initialsOf(user.displayName)}
      </span>
      <span className="text-xs text-foreground">{user.displayName}</span>
    </Link>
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

function CreatorActions({ eventId, onChanged }: { eventId: string; onChanged: () => void }) {
  const { logout } = useAuth();
  const [confirming, setConfirming] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleCancel() {
    setError(null);
    setCancelling(true);
    try {
      await cancelEvent(eventId);
      // Refetch: the event becomes CANCELLED and this panel hides itself.
      onChanged();
    } catch (caught) {
      if (caught instanceof ApiError && caught.isUnauthorized) {
        logout();
        return;
      }
      setError(
        caught instanceof ApiError ? caught.message : "Couldn't cancel the event. Please try again.",
      );
      setCancelling(false);
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium text-foreground">Manage event</span>
          <span className="text-xs text-muted-foreground">You&rsquo;re the organizer.</span>
        </div>

        {error ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {confirming ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Cancel this event? Participants will see it as cancelled. This can&rsquo;t be undone.
            </p>
            <div className="flex gap-2">
              <Button variant="destructive" className="flex-1" onClick={handleCancel} disabled={cancelling}>
                {cancelling ? "Cancelling…" : "Yes, cancel"}
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setConfirming(false)}
                disabled={cancelling}
              >
                Keep event
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button asChild variant="outline" className="flex-1">
              <Link href={`/events/${eventId}/edit`}>
                <Pencil className="size-4" /> Edit
              </Link>
            </Button>
            <Button variant="outline" className="flex-1" onClick={() => setConfirming(true)}>
              <Ban className="size-4" /> Cancel event
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
