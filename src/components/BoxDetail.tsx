import { ArrowLeft, ExternalLink, Navigation, Share2 } from 'lucide-react';
import type { Ref } from 'react';
import { strings } from '../strings';
import type { IBoxBoxLocation } from '../types';
import type { LngLat } from '../utils/geo';
import { appleDirectionsUrl, googleDirectionsUrl, isApplePlatform } from '../utils/links';

const OFFICIAL_URL = 'https://ezpost.post.gov.tw/ibox/index.html';

interface BoxDetailHeaderProps {
  box: IBoxBoxLocation;
  position: LngLat | null;
  meters?: number;
  headingRef?: Ref<HTMLHeadingElement>;
  onBack: () => void;
  onShare: () => void;
}

const secondaryButton =
  'flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-surface px-3.5 text-sm font-medium text-fg transition-colors hover:bg-line focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none';

/**
 * The open box's name, where it is, and what to do next. Sits in the sheet's header so the
 * actions are visible even at the half snap.
 */
export function BoxDetailHeader({ box, position, meters, headingRef, onBack, onShare }: BoxDetailHeaderProps) {
  const apple = isApplePlatform(navigator.userAgent);
  return (
    <div className="px-2 pb-3">
      <div className="flex items-start gap-1">
        <button
          type="button"
          onClick={onBack}
          aria-label={strings.detail.back}
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-fg transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1 pt-2 pr-2">
          <h2 ref={headingRef} tabIndex={-1} className="m-0 text-lg leading-snug font-bold text-fg outline-none">
            {box.ADMName}
          </h2>
          <p className="m-0 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-fg-muted">
            <span className="rounded-md bg-surface px-1.5 py-0.5 text-xs font-medium text-fg">{box.GenerationText}</span>
            {box.ADMLocation && <span>{box.ADMLocation}</span>}
            {meters !== undefined && <span className="tabular-nums">{strings.detail.fromYou(strings.distance(meters))}</span>}
          </p>
          <p className="m-0 mt-1 text-[13px] leading-snug text-fg-muted">{box.AllAddress}</p>
        </div>
      </div>

      <div className="mt-3 flex gap-2 px-2">
        {position && (
          <a
            href={googleDirectionsUrl(position)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-strong px-4 text-[15px] font-semibold text-white transition-colors hover:bg-brand-ink focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none"
          >
            <Navigation className="h-4 w-4" aria-hidden="true" />
            {strings.detail.navigate}
          </a>
        )}
        {position && apple && (
          <a href={appleDirectionsUrl(position, box.ADMName)} target="_blank" rel="noopener noreferrer" className={secondaryButton}>
            {strings.detail.appleMaps}
          </a>
        )}
        <button type="button" onClick={onShare} className={secondaryButton}>
          <Share2 className="h-4 w-4" aria-hidden="true" />
          <span className={apple ? 'sr-only' : ''}>{strings.detail.share}</span>
        </button>
        <a href={OFFICIAL_URL} target="_blank" rel="noopener noreferrer" className={secondaryButton}>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          <span className={apple ? 'sr-only' : ''}>{strings.detail.official}</span>
        </a>
      </div>
    </div>
  );
}
