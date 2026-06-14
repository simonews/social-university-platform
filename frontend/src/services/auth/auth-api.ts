import type {
  AuthResponse,
  AuthUser,
  LoginRequest,
  RegisterRequest,
} from "@/features/auth/types";
import { api } from "@/services/api-client";

/** POST /auth/login — returns the user and a freshly signed access token. */
export function login(body: LoginRequest): Promise<AuthResponse> {
  return api.post<AuthResponse>("/auth/login", body);
}

/** POST /auth/register — creates the account and logs the user in. */
export function register(body: RegisterRequest): Promise<AuthResponse> {
  return api.post<AuthResponse>("/auth/register", body);
}

/** GET /auth/me — the authenticated user (including interests). Requires a token. */
export function getMe(): Promise<AuthUser> {
  return api.get<AuthUser>("/auth/me");
}
