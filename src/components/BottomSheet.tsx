import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../hooks/useMediaQuery';
import { useI18n } from '../i18n';
import { releaseVelocity, rubberBand, settleSnap } from '../utils/sheet';

export const SNAPS = ['peek', 'half', 'full'] as const;
export type Snap = (typeof SNAPS)[number];

/** Movement (px) before a touch counts as a drag rather than a tap. */
const SLOP = 6;
const EASE = 'transform 320ms cubic-bezier(0.32, 0.72, 0, 1)';

interface BottomSheetProps {
  /** Side panel beside the map instead of a sheet */
  desktop: boolean;
  snap: Snap;
  onSnapChange: (snap: Snap) => void;
  /** Always visible: the search bar, or the open box's title and actions */
  header: ReactNode;
  children: ReactNode;
  /** Floats above the sheet's top edge and moves with it (the locate button) */
  accessory?: ReactNode;
  /** Each snap's visible height, so the camera can aim at the part of the map a snap leaves visible */
  onHeightsChange?: (heights: Record<Snap, number>) => void;
  /** Lets the owner reset the scroll position (new list, new box) */
  scrollRef?: RefObject<HTMLDivElement | null>;
}

interface Gesture {
  startY: number;
  startHeight: number;
  samples: { t: number; y: number }[];
  /** undecided until it moves past the slop */
  mode: 'pending' | 'drag' | 'native';
  inScroller: boolean;
}

/**
 * The one surface for search, the nearby list and box detail. On phones a bottom sheet with three
 * snap points (peek / half / full) that follows the finger, settles with momentum and hands the
 * gesture over to the list when it can scroll; on wider screens a fixed panel on the left.
 */
export function BottomSheet({
  desktop,
  snap,
  onSnapChange,
  header,
  children,
  accessory,
  onHeightsChange,
  scrollRef: externalScrollRef,
}: BottomSheetProps) {
  const { t } = useI18n();
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const sheetRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const ownScrollRef = useRef<HTMLDivElement>(null);
  const scrollRef = externalScrollRef ?? ownScrollRef;
  const probeRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [metrics, setMetrics] = useState({ container: 0, header: 0, safeTop: 0, safeBottom: 0 });
  // A header taller than most of the sheet (a long box name at 200% zoom or large text) would leave
  // its actions and the list below out of reach: then it scrolls with the rest instead of staying put
  const tallHeader = metrics.container > 0 && metrics.header > (metrics.container - metrics.safeTop - 12) * 0.6;

  // Measure the space the sheet lives in, its header and the safe areas. The header element is a
  // new one when it moves in or out of the scroller (tallHeader), so observe that one then.
  // biome-ignore lint/correctness/useExhaustiveDependencies: tallHeader swaps the element headerRef points at
  useEffect(() => {
    if (desktop) return;
    const sheet = sheetRef.current;
    const container = sheet?.parentElement;
    const headerEl = headerRef.current;
    const probe = probeRef.current;
    if (!sheet || !container || !headerEl || !probe) return;
    const measure = () =>
      setMetrics({
        container: container.clientHeight,
        header: headerEl.offsetHeight,
        safeTop: (probe.children[0] as HTMLElement).offsetHeight,
        safeBottom: (probe.children[1] as HTMLElement).offsetHeight,
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(headerEl);
    observer.observe(probe);
    return () => observer.disconnect();
  }, [desktop, tallHeader]);

  /** The handle button's height (h-6): 24px, the smallest target WCAG 2.5.8 allows */
  const handleHeight = 24;
  const full = Math.max(0, metrics.container - metrics.safeTop - 12);
  const peek = Math.min(handleHeight + metrics.header + metrics.safeBottom + 8, full * 0.45);
  const half = Math.min(full, Math.max(peek + 96, Math.round(metrics.container * 0.5)));
  const heights = [peek, half, full];
  const visible = heights[SNAPS.indexOf(snap)];
  const offsetFor = (height: number) => full - height;

  useEffect(() => {
    if (!desktop && full > 0) onHeightsChange?.({ peek, half, full });
  }, [desktop, peek, half, full, onHeightsChange]);

  // Puts the sheet where React thinks it is; needed after a drag that settles on the same snap
  const applyOffset = (height: number, animate: boolean) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.style.transition = animate && !reducedMotion ? EASE : 'none';
    sheet.style.transform = `translateY(${offsetFor(height)}px)`;
  };

  const moveTo = (y: number) => {
    const g = gesture.current;
    if (!g) return;
    g.samples.push({ t: performance.now(), y });
    if (g.samples.length > 20) g.samples.shift();
    applyOffset(rubberBand(g.startHeight - (y - g.startY), peek, full), false);
  };

  const release = () => {
    const g = gesture.current;
    gesture.current = null;
    if (g?.mode !== 'drag') return;
    const last = g.samples[g.samples.length - 1];
    const height = g.startHeight - (last.y - g.startY);
    // Screen y grows downward, the sheet grows upward
    const velocity = -releaseVelocity(g.samples);
    const target = SNAPS[settleSnap(heights, height, velocity, SNAPS.indexOf(snap))];
    applyOffset(heights[SNAPS.indexOf(target)], true);
    if (target !== snap) onSnapChange(target);
    suppressNextClick();
  };

  // Touch: listeners are non-passive so a drag can cancel scrolling, and the list can hand a
  // pull-down at its top over to the sheet.
  useEffect(() => {
    const sheet = sheetRef.current;
    if (desktop || !sheet) return;

    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        gesture.current = null;
        return;
      }
      const y = event.touches[0].clientY;
      gesture.current = {
        startY: y,
        startHeight: visible,
        samples: [{ t: performance.now(), y }],
        mode: 'pending',
        inScroller: scrollRef.current?.contains(event.target as Node) ?? false,
      };
    };

    const onMove = (event: TouchEvent) => {
      const g = gesture.current;
      if (!g || g.mode === 'native') return;
      const y = event.touches[0].clientY;
      const dy = y - g.startY;
      const scroller = scrollRef.current;
      const listCanScroll = snap === 'full' && g.inScroller && scroller !== null;
      if (g.mode === 'pending') {
        // At full, the list scrolls unless it's at the top and the finger pulls down
        const pullDownAtTop = (scroller?.scrollTop ?? 0) <= 0 && dy > 0;
        if (listCanScroll && !pullDownAtTop) {
          if (Math.abs(dy) > SLOP) g.mode = 'native';
          return;
        }
        if (event.cancelable) event.preventDefault();
        if (Math.abs(dy) < SLOP) return;
        g.mode = 'drag';
        g.startY = y;
        g.samples = [{ t: performance.now(), y }];
      }
      if (event.cancelable) event.preventDefault();
      moveTo(y);
    };

    const onEnd = () => release();

    sheet.addEventListener('touchstart', onStart, { passive: true });
    sheet.addEventListener('touchmove', onMove, { passive: false });
    sheet.addEventListener('touchend', onEnd);
    sheet.addEventListener('touchcancel', onEnd);
    return () => {
      sheet.removeEventListener('touchstart', onStart);
      sheet.removeEventListener('touchmove', onMove);
      sheet.removeEventListener('touchend', onEnd);
      sheet.removeEventListener('touchcancel', onEnd);
    };
  });

  // Mouse and pen: drag by the handle or header (the wheel scrolls the list)
  const onPointerDown = (event: React.PointerEvent) => {
    if (desktop || event.pointerType === 'touch' || event.button !== 0) return;
    if ((event.target as HTMLElement).closest('input, textarea, select')) return;
    const startY = event.clientY;
    gesture.current = { startY, startHeight: visible, samples: [{ t: performance.now(), y: startY }], mode: 'pending', inScroller: false };
    const onMove = (e: PointerEvent) => {
      const g = gesture.current;
      if (!g) return;
      if (g.mode === 'pending') {
        if (Math.abs(e.clientY - g.startY) < SLOP) return;
        g.mode = 'drag';
      }
      moveTo(e.clientY);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      release();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const step = (direction: 1 | -1) => {
    const next = SNAPS[Math.min(SNAPS.length - 1, Math.max(0, SNAPS.indexOf(snap) + direction))];
    if (next !== snap) onSnapChange(next);
  };

  if (desktop) {
    return (
      <section
        aria-label={t.sheet.label}
        className="absolute z-20 flex w-[380px] flex-col overflow-hidden rounded-2xl border border-line bg-canvas/95 shadow-xl backdrop-blur-md"
        // Safe areas count on a phone in landscape (the notch side, the home indicator)
        style={{ top: 'calc(0.75rem + var(--safe-top))', bottom: 'calc(0.75rem + var(--safe-bottom))', left: 'calc(0.75rem + var(--safe-left))' }}
      >
        <div ref={headerRef} className="shrink-0">
          {header}
        </div>
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {children}
        </div>
      </section>
    );
  }

  const ready = metrics.container > 0;

  return (
    <section
      ref={sheetRef}
      aria-label={t.sheet.label}
      onPointerDown={onPointerDown}
      className="absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-2xl border-t border-line bg-canvas shadow-[0_-8px_30px_-12px_rgb(0_0_0/0.35)]"
      style={{
        height: ready ? full : undefined,
        transform: ready ? `translateY(${offsetFor(visible)}px)` : 'translateY(100%)',
        transition: reducedMotion ? 'none' : EASE,
        touchAction: snap === 'full' ? 'auto' : 'none',
        visibility: ready ? 'visible' : 'hidden',
      }}
    >
      {accessory && (
        <div
          className="pointer-events-none absolute right-3 bottom-full mb-3 transition-opacity duration-200"
          style={{ opacity: snap === 'full' ? 0 : 1, paddingRight: 'var(--safe-right)' }}
          aria-hidden={snap === 'full' || undefined}
        >
          <div className={snap === 'full' ? '' : 'pointer-events-auto'}>{accessory}</div>
        </div>
      )}
      <button
        type="button"
        aria-label={t.sheet.handle}
        aria-expanded={snap !== 'peek'}
        onClick={() => onSnapChange(snap === 'full' ? 'peek' : SNAPS[SNAPS.indexOf(snap) + 1])}
        onKeyDown={(event) => {
          if (event.key === 'ArrowUp') {
            event.preventDefault();
            step(1);
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            step(-1);
          }
        }}
        className="flex h-6 w-full shrink-0 cursor-grab touch-none items-center justify-center rounded-t-2xl outline-none focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:ring-inset active:cursor-grabbing"
      >
        <span className="h-1 w-9 rounded-full bg-fg-muted/40" />
      </button>
      {!tallHeader && (
        <div ref={headerRef} className="shrink-0 touch-none">
          {header}
        </div>
      )}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overscroll-contain"
        style={{
          overflowY: snap === 'full' ? 'auto' : 'hidden',
          touchAction: snap === 'full' ? 'pan-y' : 'none',
          paddingBottom: 'var(--safe-bottom)',
        }}
      >
        {tallHeader && <div ref={headerRef}>{header}</div>}
        {children}
      </div>
      <div ref={probeRef} aria-hidden="true" className="pointer-events-none invisible absolute h-0 w-0 overflow-hidden">
        <div style={{ height: 'var(--safe-top)' }} />
        <div style={{ height: 'var(--safe-bottom)' }} />
      </div>
    </section>
  );
}

/** A drag ends with a click on whatever was under the finger; swallow that one. */
function suppressNextClick() {
  const swallow = (event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
  };
  window.addEventListener('click', swallow, { capture: true, once: true });
  window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
}
