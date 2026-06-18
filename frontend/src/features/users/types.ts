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

/** Response of PATCH /api/users/me (the editable public profile). */
export interface MyProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  university: string;
  course: string | null;
  bio: string | null;
  reliabilityScore: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * PATCH /api/users/me payload — editable public fields only. Empty/cleared
 * fields are omitted by the caller (the backend rejects empty displayName/
 * university/course); bio may be sent as an empty string to clear it.
 */
export interface UpdateProfileRequest {
  displayName?: string;
  university?: string;
  course?: string;
  bio?: string;
}
