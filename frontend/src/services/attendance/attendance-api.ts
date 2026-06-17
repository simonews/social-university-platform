import type {
  AttendanceMarkResponse,
  AttendanceStatusInput,
  AttendanceSummary,
  BulkAttendanceRequest,
  BulkAttendanceResponse,
} from "@/features/attendance/types";
import { api } from "@/services/api-client";

/** GET /api/events/:id/attendance/summary — creator-only roster grouped by status. */
export function getAttendanceSummary(eventId: string): Promise<AttendanceSummary> {
  return api.get<AttendanceSummary>(`/events/${eventId}/attendance/summary`);
}

/** POST /api/events/:eventId/participants/:userId/attendance — mark one participant. */
export function markParticipantAttendance(
  eventId: string,
  userId: string,
  status: AttendanceStatusInput,
): Promise<AttendanceMarkResponse> {
  return api.post<AttendanceMarkResponse>(
    `/events/${eventId}/participants/${userId}/attendance`,
    { status },
  );
}

/**
 * POST /api/events/:id/attendance — bulk mark. Provided for completeness; the
 * current UI marks one participant at a time.
 */
export function markBulkAttendance(
  eventId: string,
  payload: BulkAttendanceRequest,
): Promise<BulkAttendanceResponse> {
  return api.post<BulkAttendanceResponse>(`/events/${eventId}/attendance`, payload);
}
