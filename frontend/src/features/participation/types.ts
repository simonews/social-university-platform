import type {
  EventCreatorSummary,
  EventStatus,
  EventTag,
  EventVisibility,
  PaginationMeta,
} from "@/features/events/types";

export type ParticipationStatus =
  | "JOINED"
  | "WAITLISTED"
  | "CANCELLED"
  | "ATTENDED"
  | "NO_SHOW";

/**
 * Compact event shape returned alongside a participation (smaller than the
 * full EventDetail: no description, capacity, coordinates or counts).
 */
export interface ParticipationEventSummary {
  id: string;
  title: string;
  locationName: string;
  startTime: string;
  endTime: string | null;
  visibility: EventVisibility;
  status: EventStatus;
  creator: EventCreatorSummary;
  tags: EventTag[];
}

/** The bare participation row echoed by join/leave. */
export interface ParticipationRecord {
  id: string;
  eventId: string;
  userId: string;
  status: ParticipationStatus;
  joinedAt: string;
  updatedAt: string;
}

/** A row from GET /api/users/me/participations. */
export interface MyParticipation {
  id: string;
  status: ParticipationStatus;
  joinedAt: string;
  event: ParticipationEventSummary;
}

export interface MyParticipationsQuery {
  page?: number;
  limit?: number;
  status?: ParticipationStatus;
  upcoming?: boolean;
}

export interface MyParticipationsResponse {
  items: MyParticipation[];
  pagination: PaginationMeta;
}

/** POST /api/events/:id/join response (status is JOINED or WAITLISTED). */
export interface JoinEventResponse {
  status: ParticipationStatus;
  participation: ParticipationRecord;
  event: ParticipationEventSummary;
  participantsCount: number;
  availableSpots: number | null;
  waitlistPosition: number | null;
}

/** POST /api/events/:id/leave response (status becomes CANCELLED). */
export interface LeaveEventResponse {
  status: ParticipationStatus;
  participation: ParticipationRecord;
  promotedUser: EventCreatorSummary | null;
  event: ParticipationEventSummary;
  participantsCount: number;
  availableSpots: number | null;
}

/** A row from GET /api/events/:id/participants. */
export interface EventParticipantListItem {
  user: EventCreatorSummary;
  status: ParticipationStatus;
  joinedAt: string;
}

export interface ParticipantsListQuery {
  page?: number;
  limit?: number;
  status?: ParticipationStatus;
}

export interface ParticipantsListResponse {
  items: EventParticipantListItem[];
  pagination: PaginationMeta;
}
