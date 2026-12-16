import { RefreshCw } from 'lucide-react';
import { useNow } from '../hooks/useNow';
import { useI18n } from '../i18n';
import { formatMinutesAgo } from '../i18n/format';
import { formatSizeCm } from '../utils/boxSize';
import { NEED_REFERENCE, needSizeKey, SIZE_NEEDS, type SizeNeed } from '../utils/sizeNeed';

interface SizeFilterProps {
  need: SizeNeed | null;
  onChange: (need: SizeNeed | null) => void;
  /** When the list's oldest badge was fetched, and whether a refresh would ask again */
  updatedAt: number | null;
  loading: boolean;
  canRefresh: boolean;
  onRefresh: () => void;
}

/**
 * "I need a ___ locker": native radios styled as chips (arrow keys move between them), named
 * after the catalogue size each need starts from (小箱 / S…), with that size's dimensions so it
 * can be compared with the parcel, and a refresh for the list's free counts.
 */
export function SizeFilter({ need, onChange, updatedAt, loading, canRefresh, onRefresh }: SizeFilterProps) {
  const { locale, t } = useI18n();
  const now = useNow(30_000);
  const minutes = updatedAt === null ? null : Math.max(0, Math.floor((now - updatedAt) / 60_000));
  const options: { value: SizeNeed | null; label: string }[] = [
    { value: null, label: t.sizeNeed.any },
    ...SIZE_NEEDS.map((value) => ({ value, label: t.sizes[needSizeKey(value)] })),
  ];
  return (
    <fieldset className="m-0 min-w-0 border-0 px-4 pt-0.5 pb-2">
      <legend className="sr-only">{t.sizeNeed.legend}</legend>
      <div className="-mx-1 flex items-center gap-1 overflow-x-auto">
        <span className="shrink-0 px-1 text-[13px] text-fg-muted" aria-hidden="true">
          {t.sizeNeed.label}
        </span>
        {options.map(({ value, label }) => (
          <label key={value ?? 'any'} className="flex h-11 shrink-0 cursor-pointer items-center px-0.5">
            <input type="radio" name="size-need" className="peer sr-only" checked={need === value} onChange={() => onChange(value)} />
            <span className="flex h-8 min-w-11 items-center justify-center rounded-full border border-line px-2.5 text-sm font-medium whitespace-nowrap text-fg transition-colors peer-checked:border-brand-strong peer-checked:bg-brand-strong peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-strong peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas hover:bg-surface peer-checked:hover:bg-brand-ink">
              {label}
            </span>
          </label>
        ))}
      </div>
      {need && (
        <div className="flex items-center gap-1">
          <p className="m-0 min-w-0 flex-1 text-xs leading-snug text-fg-muted">
            {/* Phrases wrap as units: CJK would otherwise break anywhere */}
            <span className="whitespace-nowrap">{t.sizeNeed.hint(formatSizeCm(NEED_REFERENCE[need]))}</span>{' '}
            <span className="whitespace-nowrap">· {t.sizeNeed.sortNote}</span>
            {minutes !== null && !loading && (
              <span className="whitespace-nowrap tabular-nums">
                {' · '}
                {minutes === 0 ? t.availability.updatedJustNow : t.availability.updatedAgo(formatMinutesAgo(minutes, locale))}
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading || !canRefresh}
            aria-label={t.sizeNeed.refresh}
            className="-mr-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-surface hover:text-fg focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
          </button>
        </div>
      )}
    </fieldset>
  );
}
