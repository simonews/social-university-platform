/**
 * Centralized, typed access to public environment variables.
 *
 * Only `NEXT_PUBLIC_*` values are inlined into the client bundle, so this is
 * the single place the rest of the app reads runtime configuration from.
 */
export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api",
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "Quad",
} as const;
