import type { PublicUserInterest, PublicUserProfile } from "@/features/users/types";
import { api } from "@/services/api-client";

/** GET /api/users/:id — public profile (no email/passwordHash). */
export function getUserById(userId: string): Promise<PublicUserProfile> {
  return api.get<PublicUserProfile>(`/users/${userId}`);
}

/** GET /api/users/:id/interests — the user's public interest tags. */
export function getUserInterests(userId: string): Promise<PublicUserInterest[]> {
  return api.get<PublicUserInterest[]>(`/users/${userId}/interests`);
}
