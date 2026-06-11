/**
 * Extracts the token from an `Authorization: Bearer <token>` header.
 * Returns undefined when the header is missing or not a well-formed Bearer
 * scheme. Shared by JwtAuthGuard (required auth) and OptionalJwtAuthGuard.
 */
export function extractBearerToken(header?: string): string | undefined {
  if (!header) {
    return undefined;
  }
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : undefined;
}
