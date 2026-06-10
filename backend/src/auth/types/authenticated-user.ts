/** Decoded JWT payload. */
export interface JwtPayload {
  sub: string;
  username: string;
  email: string;
  iat?: number;
  exp?: number;
}

/** Shape attached to the request by JwtAuthGuard and exposed via @CurrentUser(). */
export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string;
}
