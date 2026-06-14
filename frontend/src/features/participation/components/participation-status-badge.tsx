import type { ParticipationStatus } from "@/features/participation/types";

const STATUS_STYLES: Record<ParticipationStatus, { label: string; className: string }> = {
  JOINED: { label: "Joined", className: "border-primary/30 bg-primary/15 text-accent" },
  WAITLISTED: { label: "Waitlisted", className: "border-border bg-elevated text-foreground" },
  ATTENDED: { label: "Attended", className: "border-primary/40 bg-primary/25 text-accent" },
  NO_SHOW: { label: "No-show", className: "border-destructive/40 bg-destructive/10 text-destructive" },
  CANCELLED: { label: "Cancelled", className: "border-border bg-surface text-muted-foreground" },
};

/** Small pill describing the current user's participation status for an event. */
export function ParticipationStatusBadge({ status }: { status: ParticipationStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.className}`}
    >
      {style.label}
    </span>
  );
}
