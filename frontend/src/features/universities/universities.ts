/**
 * Controlled list of supported universities. The canonical `name` is what gets
 * stored on the user (and what events are scoped by), so this list MUST stay in
 * sync with the backend list at `backend/src/common/universities.ts`.
 */
export type UniversityOption = {
  slug: string;
  name: string;
  city: string;
  region: string;
};

export const UNIVERSITIES: UniversityOption[] = [
  { slug: "unical", name: "Università della Calabria", city: "Rende", region: "Calabria" },
  {
    slug: "unibo",
    name: "Alma Mater Studiorum - Università di Bologna",
    city: "Bologna",
    region: "Emilia-Romagna",
  },
  { slug: "sapienza", name: "Sapienza Università di Roma", city: "Roma", region: "Lazio" },
  { slug: "polimi", name: "Politecnico di Milano", city: "Milano", region: "Lombardia" },
  {
    slug: "federico-ii",
    name: "Università degli Studi di Napoli Federico II",
    city: "Napoli",
    region: "Campania",
  },
  {
    slug: "uniba",
    name: "Università degli Studi di Bari Aldo Moro",
    city: "Bari",
    region: "Puglia",
  },
  { slug: "unict", name: "Università degli Studi di Catania", city: "Catania", region: "Sicilia" },
  { slug: "unifi", name: "Università degli Studi di Firenze", city: "Firenze", region: "Toscana" },
  { slug: "unipi", name: "Università di Pisa", city: "Pisa", region: "Toscana" },
  { slug: "unito", name: "Università degli Studi di Torino", city: "Torino", region: "Piemonte" },
  { slug: "unipd", name: "Università degli Studi di Padova", city: "Padova", region: "Veneto" },
  { slug: "unipa", name: "Università degli Studi di Palermo", city: "Palermo", region: "Sicilia" },
];

const BY_NAME = new Map(UNIVERSITIES.map((option) => [option.name, option]));

/** The canonical names, e.g. for building selects. */
export const UNIVERSITY_NAMES: string[] = UNIVERSITIES.map((option) => option.name);

/** Look up a controlled option by its stored canonical name. */
export function findUniversityByName(value: string | null | undefined): UniversityOption | undefined {
  return value ? BY_NAME.get(value) : undefined;
}

/**
 * Display label for a stored university value. Canonical values are returned as
 * their name; legacy/unknown values are shown as-is so older accounts still read
 * sensibly.
 */
export function displayUniversity(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  return BY_NAME.get(value)?.name ?? value;
}
