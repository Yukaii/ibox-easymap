/** How long a dismissed install card stays away */
export const INSTALL_SNOOZE_DAYS = 7;

/**
 * Whether the install card was dismissed recently enough to stay hidden. `stored` is the ISO date
 * kept in localStorage; anything missing, malformed or in the future counts as not dismissed.
 */
export function dismissedRecently(stored: string | null, now: number, days = INSTALL_SNOOZE_DAYS): boolean {
  if (!stored) return false;
  const at = Date.parse(stored);
  if (Number.isNaN(at) || at > now) return false;
  return now - at < days * 24 * 60 * 60 * 1000;
}
