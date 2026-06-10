/**
 * Canonical, deduplicating normalization for user-generated tag names.
 *
 * Rules: trim -> lowercase -> strip accents -> keep only [a-z0-9]
 * (removes spaces, underscores, hyphens and punctuation).
 *
 *   "Analisi 2"               -> "analisi2"
 *   "ANALISI_2"               -> "analisi2"
 *   "Analisi-2!"              -> "analisi2"
 *   "Intelligenza Artificiale"-> "intelligenzaartificiale"
 *
 * The result may be an empty string (e.g. a name made only of punctuation);
 * callers are responsible for rejecting that case. Roman-numeral handling is
 * intentionally out of scope for now.
 */
export function normalizeTagName(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFD') // split base letters from their diacritic marks
    .replace(/[\u0300-\u036f]/g, '') // remove the diacritic marks
    .replace(/[^a-z0-9]/g, ''); // keep letters and digits only
}
