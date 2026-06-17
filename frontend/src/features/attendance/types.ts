import type {
  EventCreatorSummary,
  EventStatus,
  EventVisibility,
} from "@/features/events/types";
import type { ParticipationStatus } from "@/features/participation/types";

/** The two terminal attendance outcomes a creator can set. */
export type AttendanceStatusInput = "ATTENDED" | "NO_SHOW";

/** Public user summary shown in the attendance roster (same shape as elsewhere). */
export type AttendanceUserSummary = EventCreatorSummary;

export interface AttendanceParticipant {
  user: AttendanceUserSummary;
  status: ParticipationStatus;
  joinedAt: string;
}

interface AttendanceSummaryEvent {
  id: string;
  title: string;
  locationName: string;
  startTime: string;
  endTime: string | null;
  visibility: EventVisibility;
  status: EventStatus;
}

/** GET /api/events/:id/attendance/summary — roster grouped by participation status. */
export interface AttendanceSummary {
  event: AttendanceSummaryEvent;
  participants: Record<ParticipationStatus, AttendanceParticipant[]>;
}

/** Body for the single-mark endpoint. */
export interface SingleAttendanceRequest {
  status: AttendanceStatusInput;
}

/** Body for the bulk-mark endpoint (the backend rejects when both are empty). */
export interface BulkAttendanceRequest {
  attendedUserIds?: string[];
  noShowUserIds?: string[];
}

/** A reliability change echoed after a mutation (score is recomputed server-side). */
export interface ReliabilityChange {
  userId: string;
  reliabilityScore: number;
  scoreDelta: number;
  action: string;
}

interface ParticipationRecordLite {
  id: string;
  eventId: string;
  userId: string;
  status: ParticipationStatus;
  joinedAt: string;
  updatedAt: string;
}

/** POST /api/events/:eventId/participants/:userId/attendance response. */
export interface AttendanceMarkResponse {
  event: { id: string; title: string };
  participant: ParticipationRecordLite;
  reliability: ReliabilityChange;
}

/** POST /api/events/:id/attendance (bulk) response. */
export interface BulkAttendanceResponse {
  event: { id: string; title: string };
  markedAttended: number;
  markedNoShow: number;
  participants: ParticipationRecordLite[];
  updatedReliability: ReliabilityChange[];
}
