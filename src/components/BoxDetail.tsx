import { ArrowLeft, ExternalLink, Navigation, Share2, Star } from 'lucide-react';
import type { Ref } from 'react';
import { useI18n } from '../i18n';
import { formatDistance } from '../i18n/format';
import { useBoxText } from '../i18n/useBoxText';
import type { IBoxBoxLocation } from '../types';
import { track, untrackedLink } from '../utils/analytics';
import type { LngLat } from '../utils/geo';
import { appleDirectionsUrl, googleDirectionsUrl, isApplePlatform } from '../utils/links';
import { BoxTextLines } from './BoxTextLines';

const OFFICIAL_URL = 'https://ezpost.post.gov.tw/ibox/index.html';

interface BoxDetailHeaderProps {
  box: IBoxBoxLocation;
  position: LngLat | null;
  meters?: number;
  headingRef?: Ref<HTMLHeadingElement>;
  onBack: () => void;
  onShare: () => void;
  starred: boolean;
  onToggleStar: () => void;
}

const secondaryButton =
  'flex h-11 min-w-11 grow cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-surface px-3.5 text-sm font-medium text-fg transition-colors hover:bg-line focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none';

/**
 * The open box's name, where it is, and what to do next. Sits in the sheet's header so the
 * actions are visible even at the half snap.
 */
export function BoxDetailHeader({ box, position, meters, headingRef, onBack, onShare, starred, onToggleStar }: BoxDetailHeaderProps) {
  const { locale, t } = useI18n();
  const text = useBoxText();
  const apple = isApplePlatform(navigator.userAgent);
  const location = text.box(box, 'location');
  return (
    <div className="px-2 pb-3">
      <div className="flex items-start gap-1">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.detail.back}
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-fg transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1 pt-2 pr-2">
          <h2 ref={headingRef} tabIndex={-1} className="m-0 text-lg leading-snug font-bold text-fg outline-none">
            <BoxTextLines value={text.box(box, 'name')} originalClassName="block text-[13px] leading-snug font-normal text-fg-muted" />
          </h2>
          <p className="m-0 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-fg-muted">
            {box.iBoxGeneration > 0 && (
              <span className="rounded-md bg-surface px-1.5 py-0.5 text-xs font-medium text-fg">{t.generation(box.iBoxGeneration)}</span>
            )}
            {box.ADMLocation && (
              // The Chinese original on hover/long-press; the address below carries it visibly
              <span lang={location.lang} title={location.original}>
                {location.text}
              </span>
            )}
            {meters !== undefined && <span className="tabular-nums">{t.detail.fromYou(formatDistance(meters, locale))}</span>}
          </p>
          <p className="m-0 mt-1 text-[13px] leading-snug text-fg-muted">
            <BoxTextLines value={text.box(box, 'address')} originalClassName="block text-xs leading-snug text-fg-muted/80" />
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleStar}
          aria-pressed={starred}
          aria-label={t.favourites.add}
          title={starred ? t.favourites.remove : t.favourites.add}
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-surface hover:text-fg focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none aria-pressed:text-amber-500"
        >
          <Star className={`h-5 w-5 ${starred ? 'fill-amber-400' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {/* A container: on narrow rows the official link shrinks to its icon. When even that doesn't fit
          (Apple Maps on a 320–375 px iPhone, 200% zoom), the secondary buttons wrap onto a line of
          their own and share it, rather than run off the edge: Directions takes nearly all the spare
          room, the group only what's left (none on one line, the whole line once wrapped). */}
      <div className="@container mt-3 flex flex-wrap gap-2 px-2">
        {position && (
          <a
            href={googleDirectionsUrl(position)}
            target="_blank"
            rel="noopener noreferrer"
            // The URL holds the box's coordinates: keep it from gtag.js's outbound-click events
            {...untrackedLink(() => track('directions', { provider: 'google' }))}
            className="flex h-11 shrink-0 grow-[999] items-center justify-center gap-2 rounded-xl bg-brand-strong px-4 text-[15px] font-semibold text-white transition-colors hover:bg-brand-ink focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none"
          >
            <Navigation className="h-4 w-4" aria-hidden="true" />
            {t.detail.navigate}
          </a>
        )}
        <div className="flex grow flex-wrap gap-2">
          {position && apple && (
            <a
              href={appleDirectionsUrl(position, box.ADMName)}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryButton}
              {...untrackedLink(() => track('directions', { provider: 'apple' }))}
            >
              {t.detail.appleMaps}
            </a>
          )}
          <button type="button" onClick={onShare} className={secondaryButton}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span className={apple ? 'sr-only' : ''}>{t.detail.share}</span>
          </button>
          <a
            href={OFFICIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={t.detail.official}
            className={secondaryButton}
            onClick={() => track('open_official')}
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span className={apple ? 'sr-only' : 'sr-only @[23rem]:not-sr-only'}>{t.detail.official}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
