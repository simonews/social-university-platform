import type {
  MyProfile,
  PublicUserInterest,
  PublicUserProfile,
  UpdateProfileRequest,
} from "@/features/users/types";
import { api } from "@/services/api-client";

/** GET /api/users/:id — public profile (no email/passwordHash). */
export function getUserById(userId: string): Promise<PublicUserProfile> {
  return api.get<PublicUserProfile>(`/users/${userId}`);
}

/** GET /api/users/:id/interests — the user's public interest tags. */
export function getUserInterests(userId: string): Promise<PublicUserInterest[]> {
  return api.get<PublicUserInterest[]>(`/users/${userId}/interests`);
}

/** PATCH /api/users/me — update the current user's editable public profile. */
export function updateMyProfile(payload: UpdateProfileRequest): Promise<MyProfile> {
  return api.patch<MyProfile>("/users/me", payload);
}

/** GET /api/users/me/interests — the current user's interest tags. */
export function getMyInterests(): Promise<PublicUserInterest[]> {
  return api.get<PublicUserInterest[]>("/users/me/interests");
}

/** PUT /api/users/me/interests — replace the current user's interest set. */
export function replaceMyInterests(tagIds: string[]): Promise<PublicUserInterest[]> {
  return api.put<PublicUserInterest[]>("/users/me/interests", { tagIds });
}
