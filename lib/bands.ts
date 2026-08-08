export interface Band {
  min?: number;
  max?: number;
  label: string;
  text: string;
  section?: string;
}

export interface SectionScores {
  [section: string]: { earned: number; possible: number };
}

/**
 * Resolve the interpretation for an attempt.
 * - Bands without `section` match the total earned score (min ≤ earned ≤ max).
 * - Bands with `section` describe the dominant section (highest earned score);
 *   used for style inventories where the profile, not the total, is the result.
 */
export function resolveBand(
  bands: Band[] | null | undefined,
  earned: number,
  sectionScores: SectionScores | null | undefined
): { band: Band | null; dominantSection: string | null } {
  const list = Array.isArray(bands) ? bands : [];

  let dominantSection: string | null = null;
  if (sectionScores && Object.keys(sectionScores).length) {
    dominantSection = Object.entries(sectionScores).sort(
      (a, b) => b[1].earned - a[1].earned
    )[0][0];
  }

  const sectionBands = list.filter((b) => b.section);
  if (sectionBands.length && dominantSection) {
    const band = sectionBands.find((b) => b.section === dominantSection) ?? null;
    return { band, dominantSection };
  }

  const band =
    list.find(
      (b) =>
        !b.section &&
        (b.min === undefined || earned >= b.min) &&
        (b.max === undefined || earned <= b.max)
    ) ?? null;
  return { band, dominantSection };
}
