/**
 * Lightweight date/time formatting for the Italian locale, with no external
 * dependencies (just Intl). These helpers are only called from client
 * components (the events feed/detail fetch on the client), so the browser's
 * local time zone is used and there is no SSR/client hydration mismatch.
 */
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("it-IT", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const DATE_FORMAT = new Intl.DateTimeFormat("it-IT", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const TIME_FORMAT = new Intl.DateTimeFormat("it-IT", {
  hour: "2-digit",
  minute: "2-digit",
});

function toDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** e.g. "14/06/2026, 20:00". Empty string for an invalid input. */
export function formatDateTime(iso: string): string {
  const date = toDate(iso);
  return date ? DATE_TIME_FORMAT.format(date) : "";
}

/** e.g. "14/06/2026". */
export function formatDate(iso: string): string {
  const date = toDate(iso);
  return date ? DATE_FORMAT.format(date) : "";
}

/** e.g. "20:00". */
export function formatTime(iso: string): string {
  const date = toDate(iso);
  return date ? TIME_FORMAT.format(date) : "";
}

/**
 * Format an event's time window. Without an end: "14/06/2026, 20:00". Same day:
 * "14/06/2026, 18:00 – 20:00". Different days: full start and end date-times.
 */
export function formatEventWhen(startIso: string, endIso: string | null): string {
  const start = toDate(startIso);
  if (!start) {
    return "";
  }
  if (!endIso) {
    return DATE_TIME_FORMAT.format(start);
  }
  const end = toDate(endIso);
  if (!end) {
    return DATE_TIME_FORMAT.format(start);
  }
  const sameDay = start.toDateString() === end.toDateString();
  if (sameDay) {
    return `${DATE_TIME_FORMAT.format(start)} – ${TIME_FORMAT.format(end)}`;
  }
  return `${DATE_TIME_FORMAT.format(start)} → ${DATE_TIME_FORMAT.format(end)}`;
}
