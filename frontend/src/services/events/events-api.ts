import type {
  CreateEventRequest,
  EventDetail,
  EventsListQuery,
  PaginatedEventsResponse,
  UpdateEventRequest,
} from "@/features/events/types";
import { api, type ApiRequestOptions } from "@/services/api-client";

/**
 * Serialize the list query into plain params. Undefined values are dropped by
 * the API client when building the URL, so optional filters can be passed
 * straight through.
 */
function serializeQuery(query: EventsListQuery): ApiRequestOptions["query"] {
  const params: Record<string, string | number | undefined> = {
    page: query.page,
    limit: query.limit,
    search: query.search,
    university: query.university,
    scope: query.scope,
    tag: query.tag,
    category: query.category,
    status: query.status,
    visibility: query.visibility,
    creatorId: query.creatorId,
    from: query.from,
    to: query.to,
    sort: query.sort,
  };
  return params;
}

/** GET /api/events — a page of events. The token (if any) is attached by the client. */
export function getEvents(query: EventsListQuery = {}): Promise<PaginatedEventsResponse> {
  return api.get<PaginatedEventsResponse>("/events", { query: serializeQuery(query) });
}

/** GET /api/events/:id — full event detail. Throws ApiError(404) if not accessible. */
export function getEventById(id: string): Promise<EventDetail> {
  return api.get<EventDetail>(`/events/${id}`);
}

/** POST /api/events — create an event. Returns the created event detail. */
export function createEvent(payload: CreateEventRequest): Promise<EventDetail> {
  return api.post<EventDetail>("/events", payload);
}

/** PATCH /api/events/:id — update an event (creator only). Returns the updated detail. */
export function updateEvent(id: string, payload: UpdateEventRequest): Promise<EventDetail> {
  return api.patch<EventDetail>(`/events/${id}`, payload);
}

/** PATCH /api/events/:id/cancel — cancel an event (creator only). Returns the detail. */
export function cancelEvent(id: string): Promise<EventDetail> {
  return api.patch<EventDetail>(`/events/${id}/cancel`);
}
