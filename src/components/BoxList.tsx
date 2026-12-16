import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { shortBoxText } from '../i18n/boxTranslations';
import { formatDistance } from '../i18n/format';
import { useBoxText } from '../i18n/useBoxText';
import type { IBoxBoxLocation } from '../types';
import { BoxTextLines } from './BoxTextLines';

export interface BoxRow {
  box: IBoxBoxLocation;
  /** From the visitor, or from the map centre when not located */
  meters?: number;
}

interface BoxListProps {
  rows: BoxRow[];
  selectedId?: string | null;
  /** Shown under the distance, e.g. the free count for the chosen size */
  badge?: (box: IBoxBoxLocation) => ReactNode;
  onSelect: (box: IBoxBoxLocation) => void;
}

/** Boxes nearest first. Each row is a 56px+ target; `data-box-id` lets focus return to it. */
export function BoxList({ rows, selectedId, badge, onSelect }: BoxListProps) {
  const { locale } = useI18n();
  const text = useBoxText();
  return (
    <ul className="m-0 list-none px-2 py-1">
      {rows.map(({ box, meters }) => (
        <li key={box.ADMId}>
          <button
            type="button"
            data-box-id={box.ADMId}
            onClick={() => onSelect(box)}
            aria-current={box.ADMId === selectedId || undefined}
            className="grid min-h-14 w-full cursor-pointer grid-cols-[1fr_auto_auto] items-center gap-x-2 rounded-xl px-3 py-2.5 text-left transition-colors outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand-strong active:bg-surface aria-[current]:bg-surface"
          >
            <span className="min-w-0">
              <BoxTextLines
                value={shortBoxText(text.box(box, 'name'))}
                className="block truncate text-[15px] leading-snug font-semibold text-fg"
                originalClassName="block truncate text-xs leading-snug text-fg-muted"
              />
              <span className="mt-0.5 block truncate text-[13px] leading-snug text-fg-muted">
                <span lang={text.box(box, 'district').lang}>{text.box(box, 'district').text}</span>
                {' · '}
                <BoxLocation box={box} />
              </span>
            </span>
            <span className="flex flex-col items-end gap-1">
              {meters !== undefined && <span className="text-sm whitespace-nowrap text-fg tabular-nums">{formatDistance(meters, locale)}</span>}
              {badge?.(box)}
            </span>
            <ChevronRight className="h-4 w-4 text-fg-muted/70" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The on-site location, or the address when the box has none */
function BoxLocation({ box }: { box: IBoxBoxLocation }) {
  const text = useBoxText();
  const value = text.box(box, box.ADMLocation ? 'location' : 'address');
  return <span lang={value.lang}>{value.text}</span>;
}

export function BoxListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <ul className="m-0 list-none px-2 py-1" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
        <li key={i} className="flex min-h-14 items-center gap-3 px-3 py-2.5">
          <span className="flex-1 space-y-2">
            <span className="block h-3.5 w-2/3 animate-pulse rounded bg-surface" style={{ animationDelay: `${i * 80}ms` }} />
            <span className="block h-3 w-1/2 animate-pulse rounded bg-surface" style={{ animationDelay: `${i * 80 + 40}ms` }} />
          </span>
          <span className="h-3.5 w-12 animate-pulse rounded bg-surface" />
        </li>
      ))}
    </ul>
  );
}
