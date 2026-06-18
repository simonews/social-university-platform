/**
 * Frontend types mirroring the backend events list/detail responses
 * (`GET /api/events`, `GET /api/events/:id`). These match the shapes produced by
 * the backend `formatEvent` / `formatEventDetail`; fields the backend does not
 * return are intentionally absent.
 */
export type EventVisibility = "PUBLIC" | "PRIVATE";

export type EventStatus = "DRAFT" | "ACTIVE" | "CANCELLED" | "COMPLETED";

export type TagCategory = "STUDY" | "SPORT" | "SOCIAL" | "GAMING" | "TECH" | "OTHER";

export type EventSort = "upcoming" | "recent" | "popular";

export interface EventTag {
  id: string;
  name: string;
  normalizedName: string;
  category: TagCategory | null;
}

/** Public, non-sensitive user summary (creator and participant preview). */
export interface EventCreatorSummary {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  university: string;
  reliabilityScore: number;
}

/** A row in the events feed (no participant list). */
export interface EventListItem {
  id: string;
  title: string;
  description: string | null;
  locationName: string;
  latitude: number | null;
  longitude: number | null;
  startTime: string;
  endTime: string | null;
  maxParticipants: number | null;
  visibility: EventVisibility;
  status: EventStatus;
  createdAt: string;
  creator: EventCreatorSummary;
  tags: EventTag[];
  participantsCount: number;
  availableSpots: number | null;
}

/** The detail view: a list item plus a capped participants preview. */
export interface EventDetail extends EventListItem {
  participants: EventCreatorSummary[];
}

/** Feed scope: the authenticated user's university, or all universities. */
export type EventScope = "my-university" | "all";

/** Query parameters accepted by `GET /api/events`. */
export interface EventsListQuery {
  page?: number;
  limit?: number;
  search?: string;
  university?: string;
  scope?: EventScope;
  tag?: string;
  category?: TagCategory;
  status?: EventStatus;
  visibility?: EventVisibility;
  creatorId?: string;
  from?: string;
  to?: string;
  sort?: EventSort;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedEventsResponse {
  items: EventListItem[];
  pagination: PaginationMeta;
}

/** A tag created inline while creating an event (POST /api/events `newTags`). */
export interface CreateEventNewTagInput {
  name: string;
  category?: TagCategory;
}

/** Payload for POST /api/events. Never includes creatorId (derived from the JWT). */
export interface CreateEventRequest {
  title: string;
  description?: string;
  locationName: string;
  latitude?: number;
  longitude?: number;
  startTime: string;
  endTime?: string;
  maxParticipants?: number;
  visibility?: EventVisibility;
  tagIds?: string[];
  newTags?: CreateEventNewTagInput[];
}

/**
 * Payload for PATCH /api/events/:id. All fields optional; nullable fields
 * (description, endTime, maxParticipants, latitude, longitude) accept `null` to
 * clear them. Never includes creatorId (ownership comes from the JWT).
 */
export interface UpdateEventRequest {
  title?: string;
  description?: string | null;
  locationName?: string;
  latitude?: number | null;
  longitude?: number | null;
  startTime?: string;
  endTime?: string | null;
  maxParticipants?: number | null;
  visibility?: EventVisibility;
  tagIds?: string[];
  newTags?: CreateEventNewTagInput[];
}

/** PATCH /api/events/:id and PATCH /api/events/:id/cancel both return the detail. */
export type UpdateEventResponse = EventDetail;
export type CancelEventResponse = EventDetail;
