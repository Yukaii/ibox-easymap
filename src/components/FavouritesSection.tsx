import { Star, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import type { IBoxBoxLocation } from '../types';
import { BoxList, type BoxRow } from './BoxList';

interface FavouritesSectionProps {
  rows: BoxRow[];
  /** Starred ids no longer in the data */
  retired: string[];
  badge?: (box: IBoxBoxLocation) => ReactNode;
  onSelect: (box: IBoxBoxLocation) => void;
  onRemove: (id: string) => void;
}

/**
 * 常用: starred boxes above the nearby list (the same rows, and bilingual box text, as the list),
 * plus any that have left the data, which can only be removed.
 */
export function FavouritesSection({ rows, retired, badge, onSelect, onRemove }: FavouritesSectionProps) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="favourites-title" className="pb-1">
      <h3 id="favourites-title" className="m-0 flex items-center gap-1.5 px-5 pt-1 text-[13px] font-semibold text-fg-muted">
        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
        {t.favourites.title}
      </h3>
      <BoxList rows={rows} badge={badge} onSelect={onSelect} />
      {retired.length > 0 && (
        <ul className="m-0 list-none px-2 pb-1">
          {retired.map((id) => {
            const name = t.favourites.retiredName(id);
            return (
              <li key={id} className="flex min-h-14 items-center gap-2 rounded-xl py-1.5 pr-1 pl-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] leading-snug font-semibold text-fg-muted">{name}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-fg-muted">
                    <span className="mr-1.5 rounded-md bg-surface px-1.5 py-0.5 text-xs font-medium text-fg">{t.favourites.retired}</span>
                    {t.favourites.retiredHint}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(id)}
                  aria-label={t.favourites.removeRetired(name)}
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-surface hover:text-fg focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none"
                >
                  <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
