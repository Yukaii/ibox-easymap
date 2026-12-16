const TAIPEI_DATE = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' });

/** "2026-12-16" in Taiwan time, or null for a missing or invalid date. */
export function formatDataDate(iso: unknown): string | null {
  if (typeof iso !== 'string' || iso.length === 0) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : TAIPEI_DATE.format(date);
}
