# Mobile-first redesign: why and how

Status: implemented in the `feat/mobile-first-redesign` PR. Screenshots live in
[`docs/mobile-first/`](mobile-first/).

## Why

### Who uses this, and where

Almost everyone who opens ｉ郵箱地圖 is on a phone, usually outdoors or on the way somewhere,
holding the phone in one hand. They have one job:

> I need to send or collect a parcel. Which ｉ郵箱 near me has a free locker of the size I
> need, and how do I get there?

That breaks down into four questions, in order:

1. **Where am I, and what is near me?** Distance matters more than county or district.
2. **Does it have room?** Live free/total per locker size, read at a glance.
3. **How do I get there?** One tap into the phone's maps app.
4. **What if it's full?** Go back and try the next nearest one, quickly.

Desktop visitors exist (planning ahead, sharing a link), but they are the minority and they
have room to spare, so desktop is the enhancement, not the baseline.

### The current flow, step by step

Measured on the live app at 375×812 and 390×844 (headless Chromium, touch emulation).

| # | Step | What happens today |
| --- | --- | --- |
| 1 | Open the app | Whole-Taiwan map with five big clusters. No list, no "near me", nothing says what to do. The PWA "已可離線使用" toast covers the bottom fifth of the screen. |
| 2 | Find "near me" | The only location control is MapLibre's 29px geolocate button, top right, the furthest point from a right thumb. It asks for permission with no explanation. |
| 3 | Narrow down (alternative) | Tap the filter icon (top right), pick a county in a native `<select>`, pick a district in a second `<select>`, close the panel. 4–5 taps before anything is near you, and the panel covers the map controls while open. |
| 4 | Pick a box | Tap a 16px dot. Dots overlap at mid zooms; you tap clusters until they split. |
| 5 | Read availability | A MapLibre popup opens *above* the pin: on a 375px screen it fills ~45% of the map and hides every neighbouring box. |
| 6 | Compare | No distances and no list, so comparing means close popup → tap next dot → wait for the fetch, two taps and a round trip per box. |
| 7 | Go | "導航" opens Google Maps' web directions URL. |

**Taps to answer** "nearest box with a free M locker": 1 (locate) + permission + 2 per box
inspected. Finding the third-nearest suitable box takes ~7 taps, plus guessing which dot *is*
the third nearest. Through the county/region filters it's 9+.

![Initial view, 375×812](mobile-first/before-375-initial.png)
![Filters open, 390×844](mobile-first/before-390-filters.png)
![Box popup, 375×812](mobile-first/before-375-popup.png)
![Single result in dark mode, 390×844](mobile-first/before-390-popup-dark.png)

### Concrete problems

**Flow**

- **Location is an afterthought.** County/region dropdowns come before "near me", although
  the job starts from where you are. No list is ever sorted by distance, and no distance is shown.
- **No list at all.** The only way to see boxes is to tap dots on the map.
- **The popup covers the map.** On small screens it hides the pin, its neighbours and the
  route context; it can't be scrolled or resized.
- **No size awareness.** Availability is only visible one box at a time; you can't ask "which
  has a free 中箱" (that filter is a later PR, but the layout has to leave room for it).
- **Search is a plain filter** with no suggestions; a typo or 台/臺 mismatch gives an empty map
  with no explanation. In one dark-mode run, filtering to a single box didn't move the map at
  all (last screenshot above: the pin sits under the "TAIPEI" label).
- **Nothing is remembered.** A reload, or the OS killing the tab while you walk, loses the box
  you were looking at. There's no way to share a box.

**Ergonomics and platform**

- **Top-heavy.** Every control (filter, info, theme, zoom, locate) is in the top 120px, the
  hardest area to reach one-handed.
- **Tap targets.** MapLibre's controls are 34px, the popup close button 28px, dots 16px.
  Below the 44px minimum.
- **`user-scalable=no`** in the viewport meta blocks pinch-zoom of the UI for low-vision
  users (WCAG 1.4.4). iOS ignores it, Android honours it.
- **Viewport height.** The shell uses `h-screen` (100vh), which on mobile Safari includes the
  area behind the URL bar, so the bottom of the UI can sit off-screen.
- **iOS keyboard.** Focusing the search box pans the whole page up; the navbar scrolls away.
- **Safe areas.** Handled for the navbar's sides only; nothing at the bottom besides padding on
  `<main>` (which shifts the map instead of the controls).
- **Theme.** Dark/light is a two-state toggle that writes `localStorage.darkMode` on every
  load, which freezes the system theme from the first visit. The dark `theme-color` is
  `#111827` (gray-900) while the dark UI is black, so the status bar doesn't match. The
  manifest's `theme_color` is white in both.
- **Contrast.** Teal text uses `teal-600` on white (≈3.7:1), and the brand doc asks for
  `brand-strong` (4.8:1). Availability numbers use `yellow-600` on white (≈2.9:1).
- **Toasts collide.** The reload/offline toast and install prompt are fixed to the bottom,
  exactly where a bottom sheet goes.

## How

### Principles

1. **Answer first, map second.** The first screen tells you what's near you, not what Taiwan
   looks like.
2. **Thumb zone.** Everything frequent (search, locate, list, detail, navigate) lives in the
   bottom half. The top holds only the rare things (brand, menu).
3. **The map stays visible.** Detail never covers the pin; the camera moves so the pin sits
   in the uncovered part of the map.
4. **One surface.** A single bottom sheet holds search, the nearby list and the box detail.
   No popups, no modals over the map for the main flow.
5. **Desktop is the same sheet laid sideways**: a fixed left panel.

### Information architecture

```
AppShell
├── MapView                 full-bleed, always present
│   ├── box clusters / pins (selected pin highlighted)
│   ├── you-are-here dot + accuracy ring
│   └── LocateButton        floats above the sheet (mobile) / top-right (desktop)
├── TopBar                  brand chip · menu button (theme, about, share site)
└── Sheet (BottomSheet on mobile, side panel ≥ md)
    ├── SearchBar           always visible, with suggestions (areas + boxes)
    ├── Browse view
    │   ├── LocatePrompt    until located / when denied
    │   ├── area chip       when a county/district is chosen
    │   └── BoxList         nearest first (you), else nearest to the map centre
    └── Detail view
        ├── BoxDetail       name, place, address, generation, distance
        ├── actions         導航 · 分享 · 官網
        └── AvailabilityList  per size: name, cm, free/total, bar · refresh
```

County and region are no longer dropdowns: typing 「信義」 or 「臺北」 suggests
「臺北市信義區 · 32 個」, and choosing it scopes the list and fits the map, shown as a
removable chip. The same seam will take the size filter later.

### Flow

```
            ┌──────────────── first open ────────────────┐
            │ permission already granted? ──yes──► locate │
            │            │no                              │
            │  sheet (peek): search + "定位，找最近的ｉ郵箱" │
            └────────────┬───────────────────────────────┘
          tap locate     │          type in search
     ┌───────────────────┘                    └──────────────┐
     ▼                                                       ▼
 map flies to you, sheet → half,               suggestions: areas, boxes
 list sorted by distance                       pick area → chip + list + fit
     │ tap a row or a pin                      pick box  ──────────────┐
     ▼                                                                 ▼
 map eases so the pin sits above the sheet → Detail (half): actions visible,
 availability loads (skeleton → rows). Back gesture / Esc / ← returns to the
 list with the scroll position and focus where they were.
```

**Taps to answer** after the redesign: 1 (locate) + permission, and the list already shows the
nearest boxes with distances. Each box inspected is 1 tap in, 1 back. With location already
granted it's zero taps to a sorted list.

### Wireframes (375×812)

```
 Peek (first run)            Half (nearby list)          Half (detail)
┌─────────────────────┐     ┌─────────────────────┐     ┌─────────────────────┐
│[▣ ｉ郵箱地圖]    [≡] │     │[▣ ｉ郵箱地圖]    [≡] │     │[▣ ｉ郵箱地圖]    [≡] │
│                     │     │      ·  ●you        │     │                     │
│     map             │     │  ◉        ◉         │     │        ◉ ← pin      │
│        ◉   ◉        │     │     ◉       ◉       │     │                     │
│                     │     │                 [◎] │     │                 [◎] │
│                 [◎] │     ├────────  ─  ────────┤     ├────────  ─  ────────┤
│                     │     │ 🔍 搜尋地址、地名…   │     │ ← 臺北永春郵局ｉ郵箱  │
│                     │     │ 你附近的ｉ郵箱        │     │ 局屋內 · 三代櫃 · 350 m│
│                     │     │ 永春郵局       350 m │     │ 臺北市信義區忠孝東路… │
├────────  ─  ────────┤     │ 信義區 · 局屋內      │     │ [▶ 導航] [分享] [官網]│
│ 🔍 搜尋地址、地名…   │     │ 松山車站      620 m │     │ 即時箱格  51/60 可用 ↻│
│ [◎ 定位，找最近的…] │     │ 信義區 · 1F 大廳     │     │ 特大箱 34×31×47  6/6 ▇│
│ 或搜尋地址、縣市區  │     │ …                    │     │ 寬中箱 34×24×47 10/12▇│
└─────────────────────┘     └─────────────────────┘     └─────────────────────┘

 Full (search focused, keyboard up)    Desktop ≥ 768px
┌─────────────────────┐               ┌──────────┬──────────────────────────┐
│ 🔍 信義|          ✕ │               │ ▣ ｉ郵箱  │                     [≡]  │
│ 地區                 │               │ 🔍 搜尋…  │                     [+]  │
│  臺北市信義區   32 個│               │ 附近…     │        map          [-]  │
│  基隆市信義區   12 個│               │ ▸ 永春…   │                     [◎]  │
│ ｉ郵箱               │               │ ▸ 松山…   │                          │
│  信義郵局       1.2km│               │           │                          │
├─────────────────────┤               └──────────┴──────────────────────────┘
│      keyboard       │
└─────────────────────┘
```

### The sheet

- **Snap points:** *peek* (handle + search + one line, ~148px + safe area), *half* (50% of the
  visible height), *full* (visible height minus the top bar). The sheet's height is the full
  snap; position is a `translateY`, so dragging never re-lays out its content.
- **Dragging:** pointer events on the whole sheet with a 6px slop so taps still click. Release
  velocity is projected ~200ms ahead and the nearest snap to that point wins, so a flick moves
  one snap even if it's short.
- **Scroll handoff:** below *full* the content doesn't scroll and every drag moves the sheet.
  At *full* the list scrolls natively; pulling down when it's already at the top hands the
  gesture back to the sheet (a non-passive `touchmove` takes it over).
- **Motion:** 320ms `cubic-bezier(0.32, 0.72, 0, 1)`; instant under `prefers-reduced-motion`.
- **Accessibility:** the sheet is a labelled `<section>`; the handle is a button
  (`aria-expanded`, Enter cycles snaps, ↑/↓ move between them). Opening a box moves focus to
  its heading; closing returns focus to the row that opened it. Escape closes the detail, then
  clears the search. On Android, the back gesture closes the detail (one `history.pushState`
  per opened box, no URL change).
- **Keyboard:** focusing the search snaps to *full*. `useVisibleViewportHeight` sizes the shell
  to the visual viewport while a field has focus, so the sheet ends above the keyboard and iOS
  doesn't pan the page.
- **Library?** None. vaul is the obvious choice but pulls Radix Dialog semantics (modal,
  focus trap) that are wrong for a non-modal sheet beside a live map, and it's ~10 KB for
  ~200 lines we can own and tune.

### The camera

Every camera move (select box, locate, fit area) passes `padding` equal to the part of the
map covered by the sheet (bottom on mobile, left on desktop), so the target lands in the
visible part of the map. Zoom buttons are desktop-only; on touch, pinch is the zoom control
and the locate button floats just above the sheet, inside thumb reach.

### Box detail

- Name, place note (`ADMLocation`), full address, generation chip, distance from you.
- **Actions first** (visible at *half*): 導航 (primary), 分享, 官網.
  - 導航 uses Google Maps' universal directions link, which opens the Google Maps app on iOS
    and Android when installed and the web otherwise. On Apple devices a second link opens
    Apple Maps (`maps.apple.com/?daddr=`), which iOS routes to the Maps app.
  - 分享 uses the Web Share API with a `?box=<ADMId>` link, falling back to copying it.
- **Live availability:** per size, the name (特大箱…), dimensions in cm, *free / total* in
  large tabular numbers, a bar, and "已滿" when zero. A summary line, the time it was
  fetched ("剛剛更新", "3 分鐘前"), and a refresh button. Skeleton rows while loading; a retry on
  error; an "offline" message when `navigator.onLine` is false.
- Colours: free bars use the brand teal; low (≤ 20%) amber; full red. Text uses
  `brand-strong` / `amber-700` / `red-700` (≥ 4.5:1 on white) and the lighter shades in dark.

### State and URLs

- The selected box lives in `sessionStorage` (`ibox.selected`), so a reload or the OS
  restoring the tab reopens it; a fresh visit starts fresh. It's never written to the URL.
- A deliberate share link carries `?box=<ADMId>`; it's read once on load and removed with
  `history.replaceState`.
- Theme preference is `system | light | dark` in `localStorage.theme` (no key = system). The
  old `darkMode` key is kept only if it disagrees with the current system theme (so it was a
  real choice) and is then removed. An inline script applies the class before first paint.

### Platform details

- Viewport meta without `user-scalable=no`. MapLibre still handles pinch on the map itself.
- Shell height: `var(--app-height, 100dvh)`; `--app-height` follows the visual viewport while
  the keyboard is up.
- Safe areas: CSS variables `--safe-top/-bottom/-left/-right` from `env()`; the top bar, the
  sheet's bottom padding and the desktop panel use them.
- `theme-color` is set from the resolved theme: `#ffffff` light, `#000000` dark (the canvas
  colour). The manifest's `theme_color` stays light; a manifest has one.
- iOS 26–27 standalone PWAs blur the top edge of a fixed, non-scrolling page; the sibling
  app's `useIosPwaBlurWorkaround` is reused as is.
- The update and install toasts move to the top on mobile so they never sit on the sheet.

### Strings

All UI copy is in `src/strings.ts`: one typed object, functions for interpolation. The i18n
PR can turn it into per-locale message files without touching components.

### Component and hook breakdown

| File | Responsibility |
| --- | --- |
| `src/App.tsx` | AppShell: wires data, selection, location, theme; owns view state and the camera |
| `src/components/MapView.tsx` | MapLibre map, clusters, selected pin, you-are-here, camera API |
| `src/components/BottomSheet.tsx` | Sheet with snaps, drag, momentum, handoff; side panel on desktop |
| `src/components/SearchBar.tsx` | Combobox with area and box suggestions |
| `src/components/BoxList.tsx` | Nearby list rows, skeletons, empty states |
| `src/components/BoxDetail.tsx` | Detail header: name, place, distance, actions |
| `src/components/AvailabilityList.tsx` | Per-size availability, loading/error/offline |
| `src/components/Menu.tsx`, `AboutDialog.tsx`, `LocateButton.tsx`, `Toast.tsx` | Popover menu (theme, about, share site), native `<dialog>`, locate, status toast. The brand chip lives in `App.tsx` |
| `src/hooks/useBoxes.ts` | Load `ibox-boxes.json`, index by id, build the GeoJSON once (with a per-spot count) |
| `src/hooks/useGeolocation.ts` | Permission state, locate on demand, watch while located |
| `src/hooks/useAvailability.ts` | Fetch per box, refresh, fetched-at, offline |
| `src/hooks/useTheme.ts` | system/light/dark, `.dark` class, `theme-color` |
| `src/hooks/useVisibleViewportHeight.ts`, `useIosPwaBlurWorkaround.ts`, `useMediaQuery.ts` | Platform glue |
| `src/utils/geo.ts` | Coordinates, bounds, haversine, nearest-first, distance rounding (tested) |
| `src/utils/search.ts` | Normalisation (台/臺, full-width), matching, suggestions (tested) |
| `src/utils/boxSize.ts` | Locker size names, order, cm formatting, fill level (tested) |
| `src/utils/links.ts`, `selection.ts`, `theme.ts`, `sheet.ts`, `mapView.ts`, `box.ts`, `share.ts` | Directions/share URLs, session state, theme preference, snap physics, map style and accuracy ring, box helpers, Web Share fallback (tested where pure) |

### Boxes at the same spot

Several post offices have two to five lockers at identical coordinates (學甲郵局 A–D, 左營郵局
A–C…). They used to stay a "2" cluster at every zoom and couldn't be opened. Now each dot
carries how many boxes share its spot (drawn as a count badge), a tap on it lists them all in the
sheet, and so does a tap on a cluster at the maximum cluster zoom or one whose leaves all sit
within 5 m.

### Deferred to later PRs (with the seams left for them)

The size filter and favourites have since shipped; see [`features/README.md`](features/README.md).

- **i18n and map-label translation**: copy is already in `src/strings.ts`; map labels go
  through one `mapStyleUrl(theme)` function where a label-language step can slot in.
- **Size-availability filter** ("only boxes with a free 中箱"): the API can return a whole
  district's availability in one call (`fetchNearbyAvailability` in `src/api.ts`). The area
  chip row is where a size chip goes, and `BoxList` rows take an optional availability badge.
- **Favourites**: a star in `BoxDetail`'s action row and a section at the top of the browse
  view.
- **Install card for iOS and in-app browsers** (as in the sibling app): the current Android-only
  prompt stays, moved to the top.

## After

Same viewports, headless Chromium with touch emulation and a fixed location in 信義區.

| First open (not located) | Located: nearby list | Box detail |
| --- | --- | --- |
| ![](mobile-first/after-375-initial.png) | ![](mobile-first/after-390-nearby.png) | ![](mobile-first/after-375-detail.png) |

| Search suggestions (dark, keyboard up) | Detail (dark) | Same-spot group |
| --- | --- | --- |
| ![](mobile-first/after-375-search-dark.png) | ![](mobile-first/after-390-detail-dark.png) | ![](mobile-first/after-375-same-spot.png) |

![Desktop, 1280×800](mobile-first/after-1280-desktop.jpg)

Taps to the answer, from a cold start: one (locate) plus the permission prompt; zero when
the permission is already granted. One tap opens a box, back returns to the list where it was.
