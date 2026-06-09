/**
 * Format an ISO timestamp for display. A fixed UTC time zone is used so the
 * server-rendered and client-rendered output match (no hydration mismatch).
 */
export function formatEventDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(iso));
}
