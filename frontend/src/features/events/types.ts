/**
 * UI-level shape for events, used by placeholder screens and mock data.
 *
 * NOTE: this is intentionally NOT a database model. Persistence schemas are
 * defined in the backend (Prisma) in a later phase; this type only describes
 * what the frontend renders.
 */
export type EventCategory = "social" | "study" | "sports" | "community";

export interface EventSummary {
  id: string;
  title: string;
  category: EventCategory;
  location: string;
  /** ISO 8601 timestamp. */
  startsAt: string;
  attendees: number;
  capacity: number;
  tags: string[];
  host: string;
  description: string;
}
