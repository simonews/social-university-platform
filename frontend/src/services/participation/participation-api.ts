import type {
  JoinEventResponse,
  LeaveEventResponse,
  MyParticipationsQuery,
  MyParticipationsResponse,
  ParticipantsListQuery,
  ParticipantsListResponse,
} from "@/features/participation/types";
import { api, type ApiRequestOptions } from "@/services/api-client";

function serializeMine(query: MyParticipationsQuery): ApiRequestOptions["query"] {
  return {
    page: query.page,
    limit: query.limit,
    status: query.status,
    upcoming: query.upcoming,
  };
}

function serializeParticipants(query: ParticipantsListQuery): ApiRequestOptions["query"] {
  return {
    page: query.page,
    limit: query.limit,
    status: query.status,
  };
}

/** POST /api/events/:id/join — token attached by the client; no body. */
export function joinEvent(eventId: string): Promise<JoinEventResponse> {
  return api.post<JoinEventResponse>(`/events/${eventId}/join`);
}

/** POST /api/events/:id/leave — token attached by the client; no body. */
export function leaveEvent(eventId: string): Promise<LeaveEventResponse> {
  return api.post<LeaveEventResponse>(`/events/${eventId}/leave`);
}

/** GET /api/users/me/participations — the current user's participations. */
export function getMyParticipations(
  query: MyParticipationsQuery = {},
): Promise<MyParticipationsResponse> {
  return api.get<MyParticipationsResponse>("/users/me/participations", {
    query: serializeMine(query),
  });
}

/** GET /api/events/:id/participants — public list (respects PRIVATE visibility). */
export function getEventParticipants(
  eventId: string,
  query: ParticipantsListQuery = {},
): Promise<ParticipantsListResponse> {
  return api.get<ParticipantsListResponse>(`/events/${eventId}/participants`, {
    query: serializeParticipants(query),
  });
}
