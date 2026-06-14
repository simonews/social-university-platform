"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Check, Clock, LogIn, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/features/auth/use-auth";
import { getMyParticipations, joinEvent, leaveEvent } from "@/services/participation/participation-api";
import { ApiError } from "@/services/api-error";
import type { ParticipationStatus } from "@/features/participation/types";

type StatusState = "loading" | "error" | "ready";

export function ParticipationPanel({
  eventId,
  participantsCount,
  availableSpots,
  onChanged,
}: {
  eventId: string;
  participantsCount: number;
  availableSpots: number | null;
  onChanged: () => void;
}) {
  const { isAuthenticated, isLoading: authLoading, logout } = useAuth();

  const [statusState, setStatusState] = React.useState<StatusState>("loading");
  const [myStatus, setMyStatus] = React.useState<ParticipationStatus | null>(null);
  const [waitlistPosition, setWaitlistPosition] = React.useState<number | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Infer the current user's status for this event by scanning their
  // participations (no dedicated per-event status endpoint exists yet).
  const loadStatus = React.useCallback(async () => {
    setStatusState("loading");
    try {
      const data = await getMyParticipations({ limit: 100 });
      const mine = data.items.find((item) => item.event.id === eventId);
      setMyStatus(mine ? mine.status : null);
      setStatusState("ready");
    } catch {
      setStatusState("error");
    }
  }, [eventId]);

  React.useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    void loadStatus();
  }, [isAuthenticated, loadStatus]);

  function handleActionError(caught: unknown) {
    if (caught instanceof ApiError && caught.isUnauthorized) {
      // Stale/expired session: clear it so the panel falls back to the CTA.
      logout();
      return;
    }
    setActionError(
      caught instanceof ApiError ? caught.message : "Something went wrong. Please try again.",
    );
  }

  async function handleJoin() {
    setSubmitting(true);
    setActionError(null);
    setNotice(null);
    try {
      const result = await joinEvent(eventId);
      setMyStatus(result.status);
      if (result.status === "WAITLISTED") {
        setWaitlistPosition(result.waitlistPosition);
        setNotice(
          result.waitlistPosition !== null
            ? `The event is full — you're on the waitlist at position ${result.waitlistPosition}.`
            : "The event is full — you've been added to the waitlist.",
        );
      } else {
        setWaitlistPosition(null);
        setNotice("You're in! You've joined this event.");
      }
      onChanged();
    } catch (caught) {
      handleActionError(caught);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLeave() {
    setSubmitting(true);
    setActionError(null);
    setNotice(null);
    try {
      const result = await leaveEvent(eventId);
      setMyStatus(result.status);
      setWaitlistPosition(null);
      setNotice(
        result.promotedUser
          ? `You've left this event. ${result.promotedUser.displayName} was moved off the waitlist.`
          : "You've left this event.",
      );
      onChanged();
    } catch (caught) {
      handleActionError(caught);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="size-4" />
          <span>
            {participantsCount} going
            {availableSpots !== null ? ` · ${availableSpots} spots left` : ""}
          </span>
        </div>

        <ActionArea
          authLoading={authLoading}
          isAuthenticated={isAuthenticated}
          statusState={statusState}
          myStatus={myStatus}
          waitlistPosition={waitlistPosition}
          submitting={submitting}
          onJoin={handleJoin}
          onLeave={handleLeave}
          onRetryStatus={loadStatus}
        />

        {actionError ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {actionError}
          </p>
        ) : null}
        {notice ? (
          <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-foreground">
            {notice}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ActionArea({
  authLoading,
  isAuthenticated,
  statusState,
  myStatus,
  waitlistPosition,
  submitting,
  onJoin,
  onLeave,
  onRetryStatus,
}: {
  authLoading: boolean;
  isAuthenticated: boolean;
  statusState: StatusState;
  myStatus: ParticipationStatus | null;
  waitlistPosition: number | null;
  submitting: boolean;
  onJoin: () => void;
  onLeave: () => void;
  onRetryStatus: () => void;
}) {
  if (authLoading) {
    return <div className="h-10 w-full animate-pulse rounded-md bg-elevated" />;
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">Log in to join this event.</p>
        <Button asChild className="w-full">
          <Link href="/login">
            <LogIn className="size-4" /> Log in to join
          </Link>
        </Button>
      </div>
    );
  }

  if (statusState === "loading") {
    return <div className="h-10 w-full animate-pulse rounded-md bg-elevated" />;
  }

  if (statusState === "error") {
    return (
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <AlertTriangle className="size-4 text-destructive" />
          Couldn&rsquo;t load your status.
        </span>
        <Button variant="outline" size="sm" onClick={onRetryStatus}>
          Retry
        </Button>
      </div>
    );
  }

  if (myStatus === "JOINED") {
    return (
      <div className="flex flex-col gap-3">
        <StatusBadge tone="positive" icon={<Check className="size-4" />} label="You're going" />
        <Button variant="outline" className="w-full" onClick={onLeave} disabled={submitting}>
          {submitting ? "Leaving…" : "Leave event"}
        </Button>
      </div>
    );
  }

  if (myStatus === "WAITLISTED") {
    return (
      <div className="flex flex-col gap-3">
        <StatusBadge
          tone="neutral"
          icon={<Clock className="size-4" />}
          label={
            waitlistPosition !== null
              ? `On the waitlist · position ${waitlistPosition}`
              : "You're on the waitlist"
          }
        />
        <Button variant="outline" className="w-full" onClick={onLeave} disabled={submitting}>
          {submitting ? "Leaving…" : "Leave waitlist"}
        </Button>
      </div>
    );
  }

  if (myStatus === "ATTENDED") {
    return <StatusBadge tone="positive" icon={<Check className="size-4" />} label="You attended this event" />;
  }

  if (myStatus === "NO_SHOW") {
    return <StatusBadge tone="muted" icon={<AlertTriangle className="size-4" />} label="You were marked as a no-show" />;
  }

  // myStatus is null or CANCELLED -> can join.
  return (
    <Button className="w-full" onClick={onJoin} disabled={submitting}>
      {submitting ? "Joining…" : "Join event"}
    </Button>
  );
}

function StatusBadge({
  tone,
  icon,
  label,
}: {
  tone: "positive" | "neutral" | "muted";
  icon: React.ReactNode;
  label: string;
}) {
  const toneClass =
    tone === "positive"
      ? "border-primary/30 bg-primary/10 text-accent"
      : tone === "neutral"
        ? "border-border bg-elevated text-foreground"
        : "border-border bg-surface text-muted-foreground";

  return (
    <span
      className={`inline-flex w-fit items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium ${toneClass}`}
    >
      {icon}
      {label}
    </span>
  );
}
