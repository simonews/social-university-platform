"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Users, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ParticipationStatusBadge } from "@/features/participation/components/participation-status-badge";
import { formatDateTime } from "@/lib/date-format";
import { getAttendanceSummary, markParticipantAttendance } from "@/services/attendance/attendance-api";
import { ApiError } from "@/services/api-error";
import { useAuth } from "@/features/auth/use-auth";
import type {
  AttendanceParticipant,
  AttendanceStatusInput,
  AttendanceSummary,
} from "@/features/attendance/types";
import type { ParticipationStatus } from "@/features/participation/types";

type PanelState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; summary: AttendanceSummary };

/** Display order for the roster; only non-empty groups are rendered. */
const SECTIONS: { key: ParticipationStatus; title: string }[] = [
  { key: "JOINED", title: "Awaiting attendance" },
  { key: "ATTENDED", title: "Attended" },
  { key: "NO_SHOW", title: "No-show" },
  { key: "WAITLISTED", title: "Waitlisted" },
  { key: "CANCELLED", title: "Cancelled" },
];

export function AttendanceManagementPanel({
  eventId,
  onChanged,
}: {
  eventId: string;
  onChanged?: () => void;
}) {
  const { logout } = useAuth();
  const [state, setState] = React.useState<PanelState>({ status: "loading" });
  const [pending, setPending] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const load = React.useCallback(
    async (showLoading: boolean) => {
      if (showLoading) {
        setState({ status: "loading" });
      }
      try {
        const summary = await getAttendanceSummary(eventId);
        setState({ status: "ready", summary });
      } catch (caught) {
        if (caught instanceof ApiError && caught.isUnauthorized) {
          logout();
          return;
        }
        if (showLoading) {
          setState({ status: "error" });
        } else {
          setActionError(
            caught instanceof ApiError ? caught.message : "Couldn't refresh attendance.",
          );
        }
      }
    },
    [eventId, logout],
  );

  React.useEffect(() => {
    void load(true);
  }, [load]);

  async function mark(userId: string, status: AttendanceStatusInput) {
    setActionError(null);
    setNotice(null);
    setPending(userId);
    try {
      await markParticipantAttendance(eventId, userId, status);
      setNotice(
        status === "ATTENDED"
          ? "Marked as attended. Reliability updated."
          : "Marked as no-show. Reliability updated.",
      );
      await load(false); // silent refetch — keeps the roster from flashing
      onChanged?.(); // a no-show frees a spot, so refresh the detail's counts
    } catch (caught) {
      if (caught instanceof ApiError && caught.isUnauthorized) {
        logout();
        return;
      }
      setActionError(
        caught instanceof ApiError ? caught.message : "Couldn't update attendance. Please try again.",
      );
    } finally {
      setPending(null);
    }
  }

  if (state.status === "loading") {
    return (
      <Card>
        <CardContent className="flex flex-col gap-3 p-5" aria-busy="true">
          <div className="h-5 w-32 animate-pulse rounded bg-elevated" />
          <div className="h-10 w-full animate-pulse rounded-md bg-elevated" />
          <div className="h-10 w-full animate-pulse rounded-md bg-elevated" />
        </CardContent>
      </Card>
    );
  }

  if (state.status === "error") {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-5">
          <SectionHeader />
          <p className="text-sm text-muted-foreground">Couldn&rsquo;t load the attendance roster.</p>
          <Button variant="outline" size="sm" onClick={() => load(true)}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { summary } = state;
  const boundaryIso = summary.event.endTime ?? summary.event.startTime;
  const hasEnded = new Date(boundaryIso).getTime() < Date.now();
  const totalParticipants = SECTIONS.reduce(
    (sum, section) => sum + summary.participants[section.key].length,
    0,
  );

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <SectionHeader />

        {notice ? (
          <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-accent">
            {notice}
          </p>
        ) : null}
        {actionError ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {actionError}
          </p>
        ) : null}

        {!hasEnded ? (
          <p className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted-foreground">
            Attendance can be marked after the event {summary.event.endTime ? "ends" : "starts"} on{" "}
            {formatDateTime(boundaryIso)}.
          </p>
        ) : null}

        {totalParticipants === 0 ? (
          <p className="text-sm text-muted-foreground">No participants yet.</p>
        ) : (
          SECTIONS.map((section) => {
            const rows = summary.participants[section.key];
            if (rows.length === 0) {
              return null;
            }
            const actionable = section.key === "JOINED";
            return (
              <div key={section.key} className="flex flex-col gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {section.title} · {rows.length}
                </h3>
                {rows.map((participant) => (
                  <ParticipantRow
                    key={participant.user.id}
                    participant={participant}
                    actionable={actionable}
                    disabled={!hasEnded || pending !== null}
                    pending={pending === participant.user.id}
                    onMark={(status) => mark(participant.user.id, status)}
                  />
                ))}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

function SectionHeader() {
  return (
    <div className="flex items-center gap-2">
      <Users className="size-4 text-muted-foreground" />
      <span className="text-sm font-medium text-foreground">Attendance</span>
    </div>
  );
}

function ParticipantRow({
  participant,
  actionable,
  disabled,
  pending,
  onMark,
}: {
  participant: AttendanceParticipant;
  actionable: boolean;
  disabled: boolean;
  pending: boolean;
  onMark: (status: AttendanceStatusInput) => void;
}) {
  const { user } = participant;
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-surface px-3 py-2">
      <Link
        href={`/users/${user.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 transition-opacity hover:opacity-80"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-elevated text-xs font-semibold text-foreground">
          {initials(user.displayName || user.username)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{user.displayName}</p>
          <p className="truncate text-xs text-muted-foreground">@{user.username}</p>
        </div>
      </Link>
      {actionable ? (
        <div className="flex shrink-0 gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={disabled}
            onClick={() => onMark("ATTENDED")}
            aria-label={`Mark ${user.username} attended`}
          >
            {pending ? "…" : <Check className="size-4" />}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => onMark("NO_SHOW")}
            aria-label={`Mark ${user.username} no-show`}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : (
        <ParticipationStatusBadge status={participant.status} />
      )}
    </div>
  );
}

/** Up to two initials from a display name (or username fallback). */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  const first = parts[0]!;
  const last = parts[parts.length - 1]!;
  return (first.charAt(0) + last.charAt(0)).toUpperCase();
}
