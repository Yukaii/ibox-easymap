import type { RowAvailability } from '../hooks/useListAvailability';
import { useI18n } from '../i18n';
import { availabilityFor, needSizeKey, type SizeNeed } from '../utils/sizeNeed';

/**
 * A list row's free count for the chosen size: a skeleton while asking, "—" when it couldn't
 * be fetched (never blocks the row), else "3 格" / 已滿 / 無此尺寸. Text, not colour alone.
 */
export function AvailabilityBadge({ state, need }: { state: RowAvailability; need: SizeNeed }) {
  const { t } = useI18n();
  const sizeName = t.sizes[needSizeKey(need)];
  if (state.status === 'error') {
    return (
      <span className="text-sm text-fg-muted" title={t.sizeNeed.unknownLabel}>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{t.sizeNeed.unknownLabel}</span>
      </span>
    );
  }
  if (!state.sizes) {
    return (
      <span className="block h-5 w-11 animate-pulse rounded-full bg-surface">
        <span className="sr-only">{t.sizeNeed.loadingLabel}</span>
      </span>
    );
  }
  const { free, total } = availabilityFor(state.sizes, need);
  const dim = state.status === 'loading' ? 'opacity-60' : '';
  if (total === 0) {
    return (
      <span className={`text-xs whitespace-nowrap text-fg-muted ${dim}`}>
        <span aria-hidden="true">{t.sizeNeed.none}</span>
        <span className="sr-only">{t.sizeNeed.noneLabel(sizeName)}</span>
      </span>
    );
  }
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap tabular-nums ${dim} ${
        free > 0 ? 'bg-brand/15 text-brand-strong dark:text-brand' : 'bg-red-500/10 text-red-700 dark:text-red-400'
      }`}
    >
      <span aria-hidden="true">{free > 0 ? t.sizeNeed.freeCount(free) : t.sizeNeed.full}</span>
      <span className="sr-only">{t.sizeNeed.rowLabel(sizeName, free)}</span>
    </span>
  );
}
