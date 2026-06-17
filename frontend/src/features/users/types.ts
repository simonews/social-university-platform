import type { TagCategory } from "@/features/events/types";

/** A tag attached to a user's interests (public). */
export interface PublicUserInterest {
  id: string;
  name: string;
  normalizedName: string;
  category: TagCategory | null;
  usageCount: number;
}

/**
 * Public profile from GET /api/users/:id. Contains only non-sensitive fields —
 * never email or passwordHash. `interests` is included inline by the backend, but
 * the profile screen loads it via getUserInterests so it can fail independently.
 */
export interface PublicUserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  university: string;
  course: string | null;
  bio: string | null;
  reliabilityScore: number;
  createdAt: string;
  createdEventsCount: number;
  joinedEventsCount: number;
}
