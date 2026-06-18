/**
 * Canonical, controlled list of supported universities.
 *
 * The stored `user.university` value must be one of these exact strings, which
 * makes university-scoped event filtering reliable (events are scoped by their
 * creator's university). This list MUST stay in sync with the frontend list at
 * `frontend/src/features/universities/universities.ts`.
 */
export const ALLOWED_UNIVERSITY_NAMES: string[] = [
  'Università della Calabria',
  'Alma Mater Studiorum - Università di Bologna',
  'Sapienza Università di Roma',
  'Politecnico di Milano',
  'Università degli Studi di Napoli Federico II',
  'Università degli Studi di Bari Aldo Moro',
  'Università degli Studi di Catania',
  'Università degli Studi di Firenze',
  'Università di Pisa',
  'Università degli Studi di Torino',
  'Università degli Studi di Padova',
  'Università degli Studi di Palermo',
];

/** Event feed scopes. `my-university` uses the authenticated user's university. */
export const EVENT_SCOPES = ['my-university', 'all'] as const;
export type EventScope = (typeof EVENT_SCOPES)[number];

/** Mutable copy for class-validator's @IsIn (it expects a mutable array). */
export const EVENT_SCOPE_VALUES: string[] = [...EVENT_SCOPES];
