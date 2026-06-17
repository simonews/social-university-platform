import type { ReliabilityAction } from "./types";

/** Human-readable labels for every reliability action. */
export const RELIABILITY_ACTION_LABELS: Record<ReliabilityAction, string> = {
  ATTENDED_EVENT: "Attended event",
  NO_SHOW: "No-show",
  CANCELLED_EARLY: "Cancelled early",
  CANCELLED_LATE: "Cancelled late",
  ORGANIZER_BONUS: "Organizer bonus",
  MANUAL_ADJUSTMENT: "Manual adjustment",
};
