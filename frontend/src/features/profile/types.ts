/**
 * UI-level shape for a student profile (mock data / foundation phase).
 * Not a database model — see the backend Prisma schema in a later phase.
 */
export interface StudentProfile {
  id: string;
  name: string;
  handle: string;
  faculty: string;
  bio: string;
  interests: string[];
  /** Placeholder 0–100 metric; the scoring model is implemented later. */
  reliabilityScore: number;
  eventsHosted: number;
  eventsJoined: number;
}
