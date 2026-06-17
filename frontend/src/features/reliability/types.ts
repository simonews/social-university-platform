import type { EventStatus, EventVisibility } from "@/features/events/types";
import type { PaginationMeta } from "@/features/events/types";

/** Every reliability action the backend can record (not all are in use yet). */
export type ReliabilityAction =
  | "ATTENDED_EVENT"
  | "CANCELLED_EARLY"
  | "CANCELLED_LATE"
  | "NO_SHOW"
  | "ORGANIZER_BONUS"
  | "MANUAL_ADJUSTMENT";

export interface ReliabilityUserSummary {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  university: string;
  reliabilityScore: number;
}

/** Lightweight event reference attached to a history entry (absent for some actions). */
export interface ReliabilityEventSummary {
  id: string;
  title: string;
  locationName: string;
  startTime: string;
  endTime: string | null;
  visibility: EventVisibility;
  status: EventStatus;
}

export interface ReliabilityHistoryItem {
  id: string;
  action: ReliabilityAction;
  scoreDelta: number;
  reason: string | null;
  createdAt: string;
  event: ReliabilityEventSummary | null;
}

/** GET /api/users/me/reliability and /api/users/:id/reliability. */
export interface ReliabilitySummary {
  user: ReliabilityUserSummary;
  reliabilityScore: number;
  totalEventsEvaluated: number;
  attendedCount: number;
  noShowCount: number;
  lastHistoryEntries: ReliabilityHistoryItem[];
}

export interface ReliabilityHistoryQuery {
  page?: number;
  limit?: number;
  action?: ReliabilityAction;
}

/** GET /api/users/me/reliability/history. */
export interface ReliabilityHistoryResponse {
  items: ReliabilityHistoryItem[];
  pagination: PaginationMeta;
}
