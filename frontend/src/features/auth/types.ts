/**
 * Shared auth/user types. `AuthUser` mirrors the backend `/auth/me` response and
 * never includes `passwordHash`. `interests` is optional because the login and
 * register responses omit it — it is populated by `/auth/me`.
 */
export interface AuthInterestTag {
  id: string;
  name: string;
  normalizedName: string;
  category: string;
  usageCount: number;
}

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  university: string;
  course: string | null;
  reliabilityScore: number;
  createdAt: string;
  interests?: AuthInterestTag[];
}

export interface LoginRequest {
  emailOrUsername: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  displayName: string;
  password: string;
  university: string;
  course?: string;
}

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
}
