import { CircleAlert, LocateFixed, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PaddingOptions } from 'react-map-gl/maplibre';
import { AboutDialog } from './components/AboutDialog';
import { AvailabilityBadge } from './components/AvailabilityBadge';
import { AvailabilityList } from './components/AvailabilityList';
import { BottomSheet, type Snap } from './components/BottomSheet';
import { BoxDetailHeader } from './components/BoxDetail';
import { BoxList, BoxListSkeleton, type BoxRow } from './components/BoxList';
import { FavouritesSection } from './components/FavouritesSection';
import { LocateButton } from './components/LocateButton';
import type { MapViewHandle, MapViewState } from './components/MapView';
import { MENU_BUTTON_ID, Menu } from './components/Menu';
import { SearchBar, type SearchOption, SearchSuggestions } from './components/SearchBar';
import { SizeFilter } from './components/SizeFilter';
import { InstallPrompt } from './components/pwa/InstallPrompt';
import { ReloadPrompt } from './components/pwa/ReloadPrompt';
import { Toast } from './components/Toast';
import { useAvailability } from './hooks/useAvailability';
import { useBoxes } from './hooks/useBoxes';
import { useFavourites } from './hooks/useFavourites';
import { useGeolocation } from './hooks/useGeolocation';
import { useIosPwaBlurWorkaround } from './hooks/useIosPwaBlurWorkaround';
import { useListAvailability } from './hooks/useListAvailability';
import { DESKTOP_QUERY, useMediaQuery } from './hooks/useMediaQuery';
import { useSafeInsets } from './hooks/useSafeInsets';
import { useSizeNeed } from './hooks/useSizeNeed';
import { useTheme } from './hooks/useTheme';
import { useVisibleViewportHeight } from './hooks/useVisibleViewportHeight';
import { explicitLocale, useI18n } from './i18n';
import { useBoxText } from './i18n/useBoxText';
import { incomingLink } from './lib/incomingLink';
import { Logo } from './Logo';
import type { IBoxBoxLocation } from './types';
import { resultBucket, track } from './utils/analytics';
import { positionOf } from './utils/box';
import { boundsOf, contains, type LngLat, nearestFirst } from './utils/geo';
import { boxShareUrl } from './utils/links';
import { cameraPadding, PANEL_WIDTH } from './utils/mapView';
import { type Area, inArea, searchBoxes, suggestAreas } from './utils/search';
import { readSelectedBox, writeSelectedBox } from './utils/selection';
import { availabilityFor, freeFirst, type SizeNeed } from './utils/sizeNeed';
import { shareOrCopy } from './utils/share';

/**
 * MapLibre is most of the JavaScript: load it after the shell has painted (`mapMounted`), so the
 * search field and the list don't wait for it (camera moves asked for meanwhile run once it loads).
 */
const MapView = lazy(() => import('./components/MapView').then((module) => ({ default: module.MapView })));

/** What the browse list shows */
type Scope = { kind: 'nearby' } | { kind: 'area'; area: Area } | { kind: 'search'; query: string } | { kind: 'group'; ids: string[] };

const NEARBY_ROWS = 50;
const MAX_ROWS = 200;
/** Below this zoom the map shows too much of Taiwan for "near the map centre" to mean anything */
const NEARBY_MIN_ZOOM = 11;
const BOX_SUGGESTIONS = 6;
/** With a size chosen, live free counts for this many nearest rows (and the starred boxes) */
const AVAILABILITY_ROWS = 8;
const AVAILABILITY_FAVOURITES = 10;

/**
 * A shared link's `?box=` is read once, before anything renders, and removed from the address
 * (see lib/incomingLink.ts); after that the open box lives in sessionStorage only.
 */
const INITIAL_BOX = (() => {
  const { boxId } = incomingLink();
  if (!boxId) return readSelectedBox();
  writeSelectedBox(boxId);
  return boxId;
})();

/** A shared link's box, counted as `select_box` once the data shows it exists */
let sharedBoxToCount = incomingLink().boxId;

type SelectSource = 'map' | 'list' | 'search' | 'favourites';

/** History entries pushed when a box opens, so the back gesture closes it */
const isDetailEntry = () => (window.history.state as { iboxDetail?: boolean } | null)?.iboxDetail === true;

export function App() {
  useVisibleViewportHeight();
  useIosPwaBlurWorkaround();
  const theme = useTheme();
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const { state: data, retry } = useBoxes();
  const geo = useGeolocation();
  const insets = useSafeInsets();
  const [need, setNeed] = useSizeNeed();
  const favourites = useFavourites();
  const { t, boxTranslations } = useI18n();
  const text = useBoxText();

  const mapRef = useRef<MapViewHandle | null>(null);
  /** A camera move asked for before the lazily loaded map mounted; the map runs it once it's there */
  const pendingCamera = useRef<((map: MapViewHandle) => void) | null>(null);
  const aboutRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  /** The row under the search field (scope, count, clear); focus lands here when the scope changes */
  const listHeadRef = useRef<HTMLDivElement>(null);
  const moveFocusToListHead = useRef(false);
  /**
   * Where to put the list's scroll and focus back when the detail closes; `suggestions`: the box was
   * opened from the search suggestions, which come back with it
   */
  const restore = useRef<{ scrollTop: number; boxId: string; suggestions: boolean } | null>(null);
  const moveFocusToDetail = useRef(false);
  const cameraHandled = useRef(false);
  const toastTimer = useRef(0);
  /** A tap on "locate me" is waiting for its outcome (the `locate` event) */
  const locateAsked = useRef(false);

  const [snap, setSnap] = useState<Snap>('peek');
  const [sheetHeights, setSheetHeights] = useState<Record<Snap, number> | null>(null);
  const [view, setView] = useState<MapViewState | null>(null);
  const [scope, setScope] = useState<Scope>({ kind: 'nearby' });
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectedId, setSelectedId] = useState<string | null>(INITIAL_BOX);
  const [toast, setToast] = useState<string | null>(null);
  /** The map mounts (and its chunk starts loading) once the shell has painted: search and list first */
  const [mapMounted, setMapMounted] = useState(false);

  useEffect(() => {
    let timer = 0;
    const frame = window.requestAnimationFrame(() => {
      timer = window.setTimeout(() => setMapMounted(true), 0);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);

  const ready = data.status === 'ready' ? data : null;
  const selected = (selectedId && ready?.byId.get(selectedId)) || null;
  const selectedPosition = selected ? positionOf(selected) : null;
  const origin: LngLat | null = geo.position ?? view?.center ?? null;

  // ── camera ──────────────────────────────────────────────────────────────────
  const camera = (move: (map: MapViewHandle) => void) => {
    if (mapRef.current) move(mapRef.current);
    else pendingCamera.current = move;
  };

  const paddingFor = (target: Snap): PaddingOptions => {
    const covered = sheetHeights ? Math.min(sheetHeights[target], sheetHeights.half) : 0;
    return cameraPadding({ desktop, covered, insets });
  };

  const fitBoxes = (boxes: IBoxBoxLocation[], target: Snap) => {
    const bounds = boundsOf(boxes.flatMap((box): LngLat[] => { const p = positionOf(box); return p ? [p] : []; }));
    if (bounds) camera((map) => map.fit(bounds, paddingFor(target)));
  };

  // ── selection ───────────────────────────────────────────────────────────────
  const openBox = (box: IBoxBoxLocation, source: SelectSource) => {
    track('select_box', { source });
    if (!selected) restore.current = { scrollTop: scrollRef.current?.scrollTop ?? 0, boxId: box.ADMId, suggestions: suggesting };
    if (isDetailEntry()) window.history.replaceState({ iboxDetail: true }, '');
    else window.history.pushState({ iboxDetail: true }, '');
    moveFocusToDetail.current = true;
    cameraHandled.current = true;
    setSelectedId(box.ADMId);
    setSearching(false);
    searchRef.current?.blur();
    if (!desktop) setSnap('half');
    const position = positionOf(box);
    if (position) camera((map) => map.focus(position, { padding: paddingFor('half') }));
  };

  /** The detail closes: back to where it was opened from (the suggestions come back at full) */
  const onBoxClosed = () => {
    setSelectedId(null);
    if (restore.current?.suggestions) {
      setSearching(true);
      if (!desktop) setSnap('full');
    }
  };

  /** Back, Escape or ←: the history entry's popstate does the closing */
  const closeBox = () => {
    if (isDetailEntry()) window.history.back();
    else onBoxClosed();
  };

  /** Leaving the detail for another view (an area, a group): no back entry to pop */
  const dropBox = () => {
    if (isDetailEntry()) window.history.replaceState(null, '');
    restore.current = null;
    setSelectedId(null);
  };

  useEffect(() => {
    const onPopState = () => onBoxClosed();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  });

  useEffect(() => writeSelectedBox(selectedId), [selectedId]);

  // An id from a stale session or a bad link: forget it
  useEffect(() => {
    if (ready && selectedId && !ready.byId.has(selectedId)) setSelectedId(null);
  }, [ready, selectedId]);

  useEffect(() => {
    if (!ready || !sharedBoxToCount) return;
    if (ready.byId.has(sharedBoxToCount)) track('select_box', { source: 'shared_link' });
    sharedBoxToCount = null;
  }, [ready]);

  // The outcome of a tap on "locate me" (not the silent start when permission was already granted)
  useEffect(() => {
    if (!locateAsked.current || geo.status === 'locating' || geo.status === 'idle') return;
    locateAsked.current = false;
    track('locate', { result: geo.status === 'located' ? 'granted' : geo.status === 'denied' ? 'denied' : 'error' });
  }, [geo.status]);

  // Restored selection (reload or shared link): open it once the data and sheet are measured
  useEffect(() => {
    if (cameraHandled.current || !selected || !selectedPosition || (!desktop && !sheetHeights)) return;
    cameraHandled.current = true;
    if (!desktop) setSnap('half');
    camera((map) => map.focus(selectedPosition, { padding: paddingFor('half') }));
  });

  // First fix without a tap (permission already granted): show where the visitor is
  useEffect(() => {
    const position = geo.position;
    if (cameraHandled.current || !position || (!desktop && !sheetHeights)) return;
    cameraHandled.current = true;
    if (!desktop) setSnap('half');
    camera((map) => map.focus(position, { padding: paddingFor('half'), minZoom: 14 }));
  });

  // Focus follows the view: into the detail when it opens, back to the row when it closes
  useLayoutEffect(() => {
    if (selected && moveFocusToDetail.current) {
      moveFocusToDetail.current = false;
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
      headingRef.current?.focus({ preventScroll: true });
    } else if (!selected && restore.current) {
      const { scrollTop, boxId, suggestions } = restore.current;
      restore.current = null;
      if (scrollRef.current) scrollRef.current.scrollTop = scrollTop;
      // The box's row, or its suggestion. Never the search field: focus there from a back gesture
      // would raise a phone's keyboard (and reopen the suggestions); the list's heading row, or the
      // suggestions' first option, keeps keyboard and screen-reader users in the same place.
      const row =
        scrollRef.current?.querySelector<HTMLElement>(`[data-box-id="${CSS.escape(boxId)}"]`) ??
        (suggestions ? scrollRef.current?.querySelector<HTMLElement>('[role="option"]') : listHeadRef.current);
      row?.focus({ preventScroll: true });
    }
  }, [selected]);

  useLayoutEffect(() => {
    if (!moveFocusToListHead.current || !listHeadRef.current) return;
    moveFocusToListHead.current = false;
    listHeadRef.current.focus({ preventScroll: true });
  });

  // ── browse list ─────────────────────────────────────────────────────────────
  const rank = (boxes: IBoxBoxLocation[], limit: number): BoxRow[] =>
    origin
      ? nearestFirst(boxes, origin, positionOf, limit).map(({ item, meters }) => ({ box: item, meters: geo.position ? meters : undefined }))
      : boxes.slice(0, limit).map((box) => ({ box }));

  let rows: BoxRow[] = [];
  let total = 0;
  let listNote: 'tooMany' | 'empty' | null = null;
  if (ready) {
    if (scope.kind === 'nearby') {
      if (geo.position) {
        rows = rank(ready.boxes, NEARBY_ROWS);
        total = ready.boxes.length;
      } else if (!view || view.zoom < NEARBY_MIN_ZOOM) {
        listNote = 'tooMany';
      } else {
        const inView = ready.boxes.filter((box) => {
          const position = positionOf(box);
          return position !== null && contains(view.bounds, position);
        });
        rows = rank(inView, NEARBY_ROWS);
        total = inView.length;
        if (inView.length === 0) listNote = 'empty';
      }
    } else {
      const matches =
        scope.kind === 'area'
          ? ready.boxes.filter((box) => inArea(box, scope.area))
          : scope.kind === 'search'
            ? searchBoxes(ready.boxes, scope.query, undefined, boxTranslations)
            : scope.ids.flatMap((id) => ready.byId.get(id) ?? []);
      rows = rank(matches, MAX_ROWS);
      total = matches.length;
    }
  }

  const scopeLabel =
    scope.kind === 'area'
      ? text.area(scope.area).text
      : scope.kind === 'search'
        ? t.search.resultsFor(scope.query)
        : scope.kind === 'group'
          ? t.list.atSamePlace(scope.ids.length)
          : null;

  const showScope = (next: Scope, boxes: IBoxBoxLocation[]) => {
    dropBox();
    setScope(next);
    setSearching(false);
    // Off the field (closes the phone's keyboard) and onto the new list's heading, not into the void
    searchRef.current?.blur();
    moveFocusToListHead.current = true;
    if (!desktop) setSnap('half');
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    fitBoxes(boxes, 'half');
  };

  const clearScope = () => {
    // The clear button goes away with the scope: keep focus in the same place
    moveFocusToListHead.current = true;
    setScope({ kind: 'nearby' });
    if (scope.kind === 'search') setQuery('');
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  // ── search ──────────────────────────────────────────────────────────────────
  const trimmed = query.trim();
  const suggesting = searching && trimmed.length > 0 && ready !== null;
  let options: SearchOption[] = [];
  let allMatches: IBoxBoxLocation[] = [];
  if (suggesting && ready) {
    allMatches = searchBoxes(ready.boxes, trimmed, undefined, boxTranslations);
    const boxRows = rank(allMatches, BOX_SUGGESTIONS);
    options = [
      ...suggestAreas(ready.boxes, trimmed, 4, boxTranslations).map((s): SearchOption => ({ kind: 'area', area: s.area, count: s.count })),
      ...boxRows.map((row): SearchOption => ({ kind: 'box', box: row.box, meters: row.meters })),
      ...(allMatches.length > BOX_SUGGESTIONS ? [{ kind: 'all', count: allMatches.length } as const] : []),
    ];
  }

  const pick = (option: SearchOption) => {
    if (!ready) return;
    // How well search worked, never what was typed (utils/analytics.ts)
    track('search', { results: resultBucket(option.kind === 'area' ? option.count : allMatches.length), choice: option.kind });
    if (option.kind === 'box') {
      openBox(option.box, 'search');
    } else if (option.kind === 'area') {
      setQuery('');
      showScope({ kind: 'area', area: option.area }, ready.boxes.filter((box) => inArea(box, option.area)));
    } else {
      showScope({ kind: 'search', query: trimmed }, allMatches);
    }
  };

  const submitSearch = () => {
    if (activeIndex >= 0 && options[activeIndex]) pick(options[activeIndex]);
    else if (allMatches.length === 1) {
      track('search', { results: '1', choice: 'box' });
      openBox(allMatches[0], 'search');
    } else if (allMatches.length > 0) pick({ kind: 'all', count: allMatches.length });
    else if (trimmed) track('search', { results: '0', choice: 'none' });
  };

  // ── size filter and favourites ──────────────────────────────────────────────
  const browsing = ready !== null && !selected && !suggesting;
  const favouriteRows = ready && scope.kind === 'nearby' ? rank(favourites.ids.flatMap((id) => ready.byId.get(id) ?? []), favourites.ids.length) : [];
  const retiredFavourites = ready && scope.kind === 'nearby' ? favourites.ids.filter((id) => !ready.byId.has(id)) : [];
  const asked = [...favouriteRows.slice(0, AVAILABILITY_FAVOURITES), ...rows.slice(0, AVAILABILITY_ROWS)].map((row) => row.box);
  const askedIds = new Set(asked.map((box) => box.ADMId));
  const listAvailability = useListAvailability(asked, browsing && need !== null);
  const freeOf = (row: BoxRow, size: SizeNeed) => {
    const state = listAvailability.get(row.box.ADMId);
    return state.status === 'error' || !state.sizes ? undefined : availabilityFor(state.sizes, size).free;
  };
  // Boxes with a free locker of that size first, nearest first within each part. Rows past the
  // asked ones take part when a district answer already covered them.
  const sortedRows = need ? freeFirst(rows, (row) => freeOf(row, need)) : rows;
  const sortedFavourites = need ? freeFirst(favouriteRows, (row) => freeOf(row, need)) : favouriteRows;
  const badge = need
    ? (box: IBoxBoxLocation) => {
        const state = listAvailability.get(box.ADMId);
        // Not asked and not covered by a district answer: no badge rather than an endless skeleton
        if (!askedIds.has(box.ADMId) && state.status !== 'ready') return null;
        return <AvailabilityBadge state={state} need={need} />;
      }
    : undefined;

  // ── actions ─────────────────────────────────────────────────────────────────
  const showToast = (message: string, duration = 2500) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(null), duration);
  };

  const share = (contentType: 'box' | 'site', data: { title: string; text?: string; url: string }) => {
    shareOrCopy(data).then((result) => {
      if (result === 'shared' || result === 'copied') track('share', { content_type: contentType, method: result === 'shared' ? 'share_sheet' : 'copy' });
      if (result === 'copied') showToast(t.detail.linkCopied);
      else if (result === 'failed') showToast(t.detail.copyFailed);
    });
  };

  const locate = () => {
    if (geo.status !== 'located') locateAsked.current = true;
    cameraHandled.current = true;
    if (!selected) {
      setScope({ kind: 'nearby' });
      if (!desktop && snap === 'peek') setSnap('half');
    }
    const target = selected || desktop || snap !== 'peek' ? snap : 'half';
    geo.locate((position) => camera((map) => map.focus(position, { padding: paddingFor(target), minZoom: 14 })));
  };

  // Escape steps back one level: suggestions, then the box, then the scope, then the sheet
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.querySelector(':popover-open') || aboutRef.current?.open) return;
      // Open suggestions close with focus kept in the field (the combobox pattern; typing reopens
      // them). With none open, Escape leaves the field.
      if (suggesting) {
        setSearching(false);
        // From an option (after back from a box): onto the list's heading, not into the void
        if (document.activeElement?.closest('[role="listbox"]')) moveFocusToListHead.current = true;
      } else if (searching) {
        setSearching(false);
        searchRef.current?.blur();
      } else if (selected) closeBox();
      else if (scope.kind !== 'nearby') clearScope();
      else if (!desktop && snap !== 'peek') setSnap('peek');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // ── render ──────────────────────────────────────────────────────────────────
  const selectedMeters = geo.position && selectedPosition ? nearestFirst([selectedPosition], geo.position, (p) => p)[0]?.meters : undefined;

  const header = selected ? (
    <BoxDetailHeader
      box={selected}
      position={selectedPosition}
      meters={selectedMeters}
      headingRef={headingRef}
      onBack={closeBox}
      starred={favourites.has(selected.ADMId)}
      onToggleStar={() => {
        const added = favourites.toggle(selected.ADMId);
        track('favourite', { action: added ? 'add' : 'remove' });
        showToast(added ? t.favourites.added : t.favourites.removed);
      }}
      onShare={() => {
        // The box as the sharer sees it; the link names a language only if they chose one
        const name = text.box(selected, 'name').text;
        share('box', {
          title: name,
          text: t.detail.shareText(name, text.box(selected, 'address').text),
          url: boxShareUrl(window.location.href, selected.ADMId, explicitLocale()),
        });
      }}
    />
  ) : (
    <div className={desktop ? 'pt-3' : ''}>
      {desktop && (
        <div className="flex items-center gap-2 px-4 pb-3">
          <Logo size={28} />
          <h1 className="m-0 text-lg font-bold text-fg">{t.appName}</h1>
        </div>
      )}
      <SearchBar
        value={query}
        inputRef={searchRef}
        expanded={suggesting}
        activeIndex={activeIndex}
        optionCount={options.length}
        onChange={(value) => {
          setQuery(value);
          setSearching(true);
          setActiveIndex(-1);
        }}
        onFocus={() => {
          setSearching(true);
          setActiveIndex(-1);
          if (!desktop) setSnap('full');
        }}
        onActiveIndexChange={setActiveIndex}
        onSubmit={submitSearch}
        onClear={() => {
          setQuery('');
          setActiveIndex(-1);
          if (scope.kind === 'search') setScope({ kind: 'nearby' });
          searchRef.current?.focus();
        }}
      />
      {!suggesting && (
        <div ref={listHeadRef} tabIndex={-1} className="flex min-h-11 items-center gap-2 px-4 pb-2 outline-none">
          {scopeLabel ? (
            <>
              <h2 className="m-0 min-w-0 flex-1 truncate text-[15px] font-semibold text-fg">{scopeLabel}</h2>
              <span className="text-sm text-fg-muted tabular-nums">{t.list.count(total)}</span>
              <button
                type="button"
                onClick={clearScope}
                aria-label={t.list.clearArea(scopeLabel)}
                className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-fg-muted hover:bg-surface hover:text-fg focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none"
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </>
          ) : geo.status === 'located' ? (
            <h2 className="m-0 text-[15px] font-semibold text-fg">{t.list.nearYou}</h2>
          ) : geo.status === 'denied' || geo.status === 'unavailable' ? (
            <p className="m-0 flex items-start gap-2 text-[13px] leading-snug text-fg-muted">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {geo.status === 'denied' ? t.locate.denied : t.locate.unavailable}
            </p>
          ) : (
            <button
              type="button"
              onClick={locate}
              disabled={geo.status === 'locating'}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-strong text-[15px] font-semibold text-white transition-colors hover:bg-brand-ink focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none disabled:opacity-80"
            >
              <LocateFixed className="h-[18px] w-[18px]" aria-hidden="true" />
              {geo.status === 'locating' ? t.locate.locating : t.locate.cta}
            </button>
          )}
        </div>
      )}
    </div>
  );

  let body: React.ReactNode;
  if (suggesting) {
    body = <SearchSuggestions query={query} options={options} activeIndex={activeIndex} onPick={pick} />;
  } else if (selected) {
    body = <BoxAvailability key={selected.ADMId} box={selected} need={need} />;
  } else if (data.status === 'loading') {
    body = <BoxListSkeleton />;
  } else if (data.status === 'error') {
    body = (
      <div className="flex flex-col items-center px-6 py-8 text-center">
        <p className="m-0 text-[15px] text-fg">{t.list.loadError}</p>
        <button
          type="button"
          onClick={retry}
          className="mt-3 h-11 cursor-pointer rounded-xl bg-surface px-5 text-[15px] font-medium text-fg hover:bg-line"
        >
          {t.list.retry}
        </button>
      </div>
    );
  } else {
    body = (
      <>
        {scope.kind === 'nearby' && geo.status !== 'located' && (
          <p className="m-0 px-5 pt-1 pb-2 text-[13px] text-fg-muted">
            {listNote === 'tooMany' ? t.list.tooMany : rows.length > 0 ? t.list.nearMap : t.locate.hint}
          </p>
        )}
        <SizeFilter
          need={need}
          onChange={(next) => {
            track('size_filter', { size: next ?? 'any' });
            setNeed(next);
          }}
          updatedAt={listAvailability.updatedAt}
          loading={listAvailability.loading}
          canRefresh={listAvailability.canRefresh}
          onRefresh={listAvailability.refresh}
        />
        {(sortedFavourites.length > 0 || retiredFavourites.length > 0) && (
          <>
            <FavouritesSection
              rows={sortedFavourites}
              retired={retiredFavourites}
              badge={badge}
              onSelect={(box) => openBox(box, 'favourites')}
              onRemove={(id) => {
                track('favourite', { action: 'remove' });
                favourites.remove(id);
              }}
            />
            {rows.length > 0 && <h3 className="m-0 px-5 pt-2 text-[13px] font-semibold text-fg-muted">{t.favourites.nearby}</h3>}
          </>
        )}
        {listNote === 'empty' && <p className="m-0 px-5 py-6 text-center text-sm text-fg-muted">{t.list.emptyView}</p>}
        <BoxList rows={sortedRows} badge={badge} onSelect={(box) => openBox(box, 'list')} />
        {total > rows.length && rows.length > 0 && (
          <p className="m-0 px-5 pt-1 pb-4 text-center text-xs text-fg-muted">{t.list.truncated(rows.length, total)}</p>
        )}
      </>
    );
  }

  return (
    <div className="app-shell relative w-full overflow-hidden bg-canvas">
      {/* Top: the rare things. Brand on phones (the panel carries it on desktop), the menu everywhere.
          The DOM order is the Tab order: header, then the sheet or panel (the task), then the map */}
      <header
        // At full the sheet covers the map and is the whole task: the top bar steps aside
        inert={!desktop && snap === 'full'}
        className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 px-3 transition-opacity duration-200 ${!desktop && snap === 'full' ? 'opacity-0' : ''}`}
        style={{ paddingTop: 'calc(var(--safe-top) + 0.5rem)', paddingLeft: 'calc(0.75rem + var(--safe-left))', paddingRight: 'calc(0.75rem + var(--safe-right))' }}
      >
        {!desktop ? (
          <h1 className="pointer-events-auto m-0 flex h-11 items-center gap-2 rounded-full border border-line bg-canvas/95 pr-4 pl-2 text-base font-bold text-fg shadow-md backdrop-blur-md">
            <Logo size={26} />
            {t.appName}
          </h1>
        ) : (
          <span />
        )}
        <div className="pointer-events-auto">
          <Menu
            theme={theme.preference}
            onThemeChange={theme.setPreference}
            onAbout={() => aboutRef.current?.showModal()}
            onShareSite={() => share('site', { title: t.share.siteTitle, text: t.share.siteText, url: `${window.location.origin}/` })}
          />
        </div>
      </header>

      <BottomSheet
        desktop={desktop}
        snap={snap}
        onSnapChange={setSnap}
        onHeightsChange={setSheetHeights}
        header={header}
        scrollRef={scrollRef}
        accessory={desktop ? undefined : <LocateButton status={geo.status} onClick={locate} />}
      >
        {body}
      </BottomSheet>

      {mapMounted && (
        <Suspense fallback={null}>
          <MapView
            ref={(handle) => {
              mapRef.current = handle;
              if (handle && pendingCamera.current) {
                pendingCamera.current(handle);
                pendingCamera.current = null;
              }
            }}
            dark={theme.dark}
            desktop={desktop}
            geojson={ready?.geojson ?? null}
            selected={selected && selectedPosition ? { id: selected.ADMId, position: selectedPosition } : null}
            user={geo.position ? { position: geo.position, accuracy: geo.accuracy } : null}
            padding={paddingFor(snap)}
            onSelectBox={(id) => {
              const box = ready?.byId.get(id);
              if (box) openBox(box, 'map');
            }}
            onSelectGroup={(ids) => {
              const boxes = ids.flatMap((id) => ready?.byId.get(id) ?? []);
              if (boxes.length === 1) openBox(boxes[0], 'map');
              else if (boxes.length > 1) showScope({ kind: 'group', ids }, boxes);
            }}
            onViewChange={setView}
          />
        </Suspense>
      )}

      {desktop && (
        <div className="absolute right-3 z-10" style={{ bottom: 'calc(2.5rem + var(--safe-bottom))', marginRight: 'var(--safe-right)' }}>
          <LocateButton status={geo.status} onClick={locate} />
        </div>
      )}

      <AboutDialog ref={aboutRef} returnFocusId={MENU_BUTTON_ID} />

      {/* Notices: under the top bar, clear of the menu and the map's (i) on phones, beside the panel
          on desktop. At full the sheet covers everything: prompts wait, and toasts move to the
          bottom edge rather than land on the search field or the box header. */}
      <div
        className="pointer-events-none absolute z-40 flex flex-col items-center gap-2"
        style={
          desktop
            ? { top: 'calc(var(--safe-top) + 0.75rem)', left: `calc(var(--safe-left) + ${PANEL_WIDTH + 36}px)`, right: 'calc(4rem + var(--safe-right))' }
            : snap === 'full'
              ? { bottom: 'calc(var(--safe-bottom) + 1.5rem)', left: 'calc(0.75rem + var(--safe-left))', right: 'calc(0.75rem + var(--safe-right))' }
              : { top: 'calc(var(--safe-top) + 4rem)', left: 'calc(0.75rem + var(--safe-left))', right: 'calc(2.75rem + var(--safe-right))' }
        }
      >
        <Toast message={toast} />
        <ReloadPrompt hidden={!desktop && snap === 'full'} onOfflineReady={(message) => showToast(message, 4000)} />
        <InstallPrompt hidden={!desktop && snap === 'full'} />
      </div>
    </div>
  );
}

/** Keyed by box in App, so each box starts from its own cached answer */
function BoxAvailability({ box, need }: { box: IBoxBoxLocation; need: SizeNeed | null }) {
  const availability = useAvailability(box);
  return <AvailabilityList state={availability} onRefresh={availability.refresh} need={need} />;
}

export default App;
