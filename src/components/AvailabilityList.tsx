import { CircleAlert, RefreshCw, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AvailabilityState } from '../hooks/useAvailability';
import { useI18n } from '../i18n';
import { formatMinutesAgo } from '../i18n/format';
import { type Fill, fillLevel, formatSizeCm, sizeKey, sizeName, totalAvailability } from '../utils/boxSize';
import { matchesNeed, type SizeNeed } from '../utils/sizeNeed';

const BAR: Record<Fill, string> = { free: 'bg-brand', low: 'bg-amber-500', full: 'bg-red-500' };
const TEXT: Record<Fill, string> = {
  free: 'text-brand-strong dark:text-brand',
  low: 'text-amber-700 dark:text-amber-400',
  full: 'text-red-700 dark:text-red-400',
};

/** Minutes since `time`, re-rendered every 30 s so "3 minutes ago" stays true. */
function useMinutesSince(time: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return time === null ? null : Math.max(0, Math.floor((now - time) / 60_000));
}

interface AvailabilityListProps {
  state: AvailabilityState;
  onRefresh: () => void;
  /** Highlights the sizes a parcel of this need fits into */
  need?: SizeNeed | null;
}

export function AvailabilityList({ state, onRefresh, need }: AvailabilityListProps) {
  const { locale, t } = useI18n();
  const minutes = useMinutesSince(state.fetchedAt);
  const sizes = state.sizes;
  const loading = state.status === 'loading';
  const summary = sizes ? totalAvailability(sizes) : null;

  return (
    <section aria-labelledby="availability-title" aria-busy={loading} className="px-4 pt-3 pb-4">
      {/* Very narrow (200% zoom): the count and refresh wrap under the title rather than squeeze it
          to a syllable per line */}
      <div className="flex flex-wrap items-center gap-x-2">
        <div className="min-w-[8em] flex-1">
          <h3 id="availability-title" className="m-0 text-[15px] font-semibold text-fg">
            {t.availability.title}
          </h3>
          <p className="m-0 mt-0.5 text-xs text-fg-muted" aria-live="polite">
            {loading
              ? t.availability.loading
              : minutes === null
                ? ' '
                : minutes === 0
                  ? t.availability.updatedJustNow
                  : t.availability.updatedAgo(formatMinutesAgo(minutes, locale))}
          </p>
        </div>
        {summary && summary.total > 0 && (
          <span className={`ml-auto text-sm font-semibold whitespace-nowrap tabular-nums ${TEXT[fillLevel(summary.free, summary.total)]}`}>
            {t.availability.summary(summary.free, summary.total)}
          </span>
        )}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label={t.availability.refresh}
          className="-mr-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-surface hover:text-fg focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none disabled:cursor-default"
        >
          <RefreshCw className={`h-[18px] w-[18px] ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {(state.status === 'error' || state.status === 'offline') && (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-surface px-3 py-2.5 text-sm text-fg">
          {state.status === 'offline' ? (
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" aria-hidden="true" />
          ) : (
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
          )}
          <p className="m-0 flex-1">{state.status === 'offline' ? t.availability.offline : t.availability.error}</p>
          {state.status === 'error' && (
            <button
              type="button"
              onClick={onRefresh}
              className="-my-1 shrink-0 cursor-pointer rounded-lg px-2 py-1 font-medium text-brand-strong hover:underline dark:text-brand"
            >
              {t.availability.retry}
            </button>
          )}
        </div>
      )}

      {sizes === null && loading && (
        <ul className="m-0 mt-2 list-none p-0" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="flex h-12 items-center gap-3">
              <span className="h-3.5 w-24 animate-pulse rounded bg-surface" style={{ animationDelay: `${i * 80}ms` }} />
              <span className="h-2 flex-1 animate-pulse rounded-full bg-surface" style={{ animationDelay: `${i * 80}ms` }} />
              <span className="h-4 w-10 animate-pulse rounded bg-surface" />
            </li>
          ))}
        </ul>
      )}

      {sizes && sizes.length === 0 && <p className="m-0 mt-3 text-sm text-fg-muted">{t.availability.empty}</p>}

      {sizes && sizes.length > 0 && (
        // A container: below 17rem (200% zoom on a phone) the bar steps aside so the size text fits;
        // the numbers carry the same information
        <ul className={`@container m-0 mt-1 list-none p-0 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {sizes.map((size) => {
            const fill = fillLevel(size.FreeCount, size.TotalCount);
            const label = sizeName(size, t.sizes) ?? t.availability.unnamedSize;
            const percent = size.TotalCount > 0 ? (size.FreeCount / size.TotalCount) * 100 : 0;
            const matches = need ? matchesNeed(size, need) : false;
            return (
              <li
                key={sizeKey(size)}
                className={`grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center @[17rem]:grid-cols-[minmax(0,1fr)_4.5rem_auto] gap-x-3 border-b border-line py-2 last:border-b-0 ${matches ? '-mx-2 rounded-lg border-transparent bg-brand/10 px-2' : ''}`}
                aria-label={`${t.availability.sizeRow(label, size.FreeCount, size.TotalCount)}${matches ? ` (${t.sizeNeed.matches})` : ''}`}
              >
                <span className="min-w-0" aria-hidden="true">
                  <span className="flex items-center gap-1.5 text-[15px] font-medium text-fg">
                    {label}
                    {matches && (
                      <span className="rounded bg-brand-strong px-1 py-px text-[10px] leading-tight font-semibold text-white">{t.sizeNeed.matches}</span>
                    )}
                  </span>
                  <span className="block text-xs text-fg-muted tabular-nums">{formatSizeCm(size)} cm</span>
                </span>
                <span className="hidden h-2 overflow-hidden rounded-full bg-surface @[17rem]:block" aria-hidden="true">
                  <span className={`block h-full rounded-full ${BAR[fill]}`} style={{ width: `${percent}%` }} />
                </span>
                <span className="min-w-16 text-right tabular-nums" aria-hidden="true">
                  {fill === 'full' ? (
                    <span className={`text-sm font-semibold ${TEXT.full}`}>{t.availability.full}</span>
                  ) : (
                    <>
                      <span className={`text-lg leading-none font-bold ${TEXT[fill]}`}>{size.FreeCount}</span>
                      <span className="text-sm text-fg-muted"> / {size.TotalCount}</span>
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
