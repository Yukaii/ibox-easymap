# QA round 2: WebKit, safe areas, accessibility, performance

The polish pass (#7) covered Chromium at three sizes. This round covers what it left out: the iOS
Safari engine, notch and home-indicator insets, accessibility beyond looks, and load performance.
"Before" is `main` at 4a1b231.

## How it was tested

A Playwright harness in a scratch directory outside the repo (not a dependency), against
`vite preview` of the production build, with `/api/ibox/*` answered by a deterministic mock (no
traffic to the government API) and geolocation fixed in 臺北市信義區.

- **WebKit** (Playwright WebKit 27.2) with the iPhone 13 and iPhone SE descriptors (touch, DPR 3/2),
  zh-TW and en, light and dark: open → locate → 中箱 → drag the sheet through half/full/peek and pull
  down from the list's top → top box → share → star → history back → search with a simulated
  on-screen keyboard (`visualViewport.height` reduced by 40%) → same-spot group → menu → about.
  WebKit rejects synthetic `Touch` objects, so drags are events carrying `touches[].clientY`.
- **Safe areas**: the `--safe-*` variables the app reads set to iPhone values (portrait top 47,
  bottom 34; landscape left/right 47, bottom 21), with and without `navigator.standalone` (the
  `ios-standalone` PWA path), then every visible control and text block checked against the bands.
- **Accessibility**: axe-core 4.14 injected on the initial list, 中箱 list, detail, open
  suggestions, menu, about dialog and same-spot group; phone and desktop; light and dark; Chromium
  and WebKit. Plus a keyboard-only walk, `prefers-reduced-motion`, 200% zoom (195×422 and
  640×400) and 320 px in zh-TW, en and th.
- **Performance**: Lighthouse 13.8 mobile (simulated Moto G Power: 4× CPU, 150 ms RTT, 1.6 Mbps),
  median of 3, `--lang=zh-TW`, on `vite preview` and on a gzip static server like GitHub Pages
  (`vite preview` doesn't compress JSON).

## Performance

| | Before | After |
| --- | --- | --- |
| Lighthouse performance (Pages-like gzip) | 69 (65–81) | **98** (94–98) |
| Lighthouse performance (`vite preview`) | 82 (79–83) | **98** |
| LCP, simulated | 5.20 s (4.92–5.26) | **2.41 s** |
| LCP, observed (unthrottled) | ~480 ms | **~100–160 ms** |
| LCP element | the "已可離線使用" toast | the search field |
| TBT | 479 ms (129–588) | **45 ms** (26–182) |
| FCP | 0.92 s | **0.75 s** |
| CLS | 0.010 | **0** |
| Speed Index | 2.10 s | 2.02 s (1.99 s on `vite preview`, was 1.73: the map now paints after the list) |
| Entry JS (before anything paints) | 1,499 KB / 432 KB gzip | **349 KB / 114 KB gzip** |
| Entry CSS | 103 KB / 17 KB gzip | **33 KB / 7 KB gzip** |
| Map chunk (after first paint) | in the entry | 1,150 KB / 317 KB gzip JS, 71 KB / 10 KB gzip CSS |
| `ibox-boxes.json` | 1,065 KB / 120 KB gzip | **580 KB / 94 KB gzip** |
| `ibox-boxes.json` parse (+ adapter), 6× CPU | ~5 ms | ~5 ms (no change: the win is transfer) |
| Lighthouse accessibility | 96 | **100** |
| Service worker precache | 3,179 KiB | 2,709 KiB |

Total JavaScript downloaded is unchanged: the map still loads, just after the shell has painted.

## Found and fixed

| # | Area | Found | Fixed |
| --- | --- | --- | --- |
| 1 | Performance | A first visit's LCP was the "已可離線使用" toast, painted when the service worker finished precaching ~3 MB, so Lighthouse put LCP at ~5 s | "Ready offline" waits for the first interaction, like the update and install prompts already did |
| 2 | Performance | MapLibre (1.1 MB) was in the entry chunk: 1.5 MB / 432 KB gzip to parse before the search field could paint | `MapView` and MapLibre's CSS load lazily and mount after the first paint; camera moves asked for before the map loads are kept and run on load |
| 3 | Performance | MapLibre opens a compact attribution by itself when its text arrives; it showed until the map was idle (also visible in WebKit) and became the LCP once #2 landed | The auto-opened text stays hidden by CSS until `MapView` closes it; the (i) behaves as before afterwards ([06](06-first-paint-attribution.png)) |
| 4 | Performance | `ibox-boxes.json` was pretty-printed, with `ADMAlias` (always = `ADMName`), `GenerationText` (unused) and `AllAddress` (always county + district + address) | `dump-data` writes a compact file (`scripts/data/compactBoxes.ts`, tested; a field missing from its list is a type error); `expandBox` rebuilds `AllAddress`. Every record round-trips to the same values |
| 5 | Performance | The box data download only started after the app's script had run | An inline script starts it with the page and `fetchBoxLocations` takes it over. `<link rel=preload as=fetch>` was tried first: **Safari fetched the file twice** |
| 6 | Performance | No early connection to CARTO (style, sprites, glyphs, tiles) | `preconnect` to both CARTO hosts |
| 7 | All engines (found in the WebKit walk) | Reopening a box from the session (reload, shared `?box=` link) with location already allowed: the camera stayed on the visitor, not the box, because the move ran before MapLibre existed and was dropped | Fixed by #2's queued camera moves ([04](04-restored-box-camera.png)) |
| 8 | WebKit / iOS | On 320 px iPhones (SE, or any SE/mini with Display Zoom) the detail actions (Directions · Apple Maps · Share · Official) overflowed by 19–59 px in en, id, vi, th, fil, hiding the official link; en and fil overflowed by 2–4 px at 375 px. Apple Maps only shows on Apple platforms, so #7's Android check couldn't see it | The row wraps: Directions takes the first line, the other buttons share the second, only when they don't fit ([01](01-actions-320-en.png)); 0 of 24 device × locale cases overflow now |
| 9 | 200% zoom | The same row ran off screen at 195 px in every locale and on Android too | Fixed by #8 |
| 10 | 200% zoom | The box header (name, place, address, actions) sits above the sheet's scrolling list; taller than the screen, its actions and the availability below were unreachable | When the header would take over 60% of the full sheet it scrolls with the list ([05](05-zoom-200-detail.png)) |
| 11 | 200% zoom | Thai: the availability title was squeezed to a syllable per line, and each size's dimensions ran into the fill bar | The count and refresh wrap under the title; below 17rem the bar steps aside (the numbers say the same) |
| 12 | Safe areas | Landscape phone: the menu popover was taller than the 390 px screen and couldn't scroll, so the lower languages and both links were unreachable | `max-height` within the insets and scrolls ([02](02-landscape-menu.png)) |
| 13 | Safe areas | Landscape phone: the side panel ignored the top and bottom insets, rows ran under the home indicator | Panel inset by `--safe-top`/`--safe-bottom` ([03](03-landscape-panel.png)) |
| 14 | Safe areas | Landscape phone: the bottom-right attribution sat under the notch and home indicator; the desktop locate button ignored the bottom inset | Both offset by the insets |
| 15 | Accessibility (serious) | List badge "N 格": `brand-strong` on the 15% brand tint, 4.2:1 | `brand-ink` in light mode ([07](07-contrast-badges.png)) |
| 16 | Accessibility (serious) | `fg-muted` on `surface` and on the "符合" rows: 4.3:1 (menu theme buttons, size dimensions) | `--fg-muted` #737373 → #6b6b6b: 4.9:1 on both, 5.3:1 on white |
| 17 | Accessibility (serious) | Dark mode, desktop: the attribution line was near-white links on MapLibre's white, 1.04:1 | The full attribution uses the page colours, like the compact one |
| 18 | Accessibility (moderate) | Two landmarks named "地圖": our wrapper and MapLibre's canvas region | The wrapper is a plain `div` |
| 19 | Accessibility (moderate) | The phone's brand heading and the menu were outside any landmark | The top bar is a `<header>` |
| 20 | Accessibility | Sheet handle 20 px tall (Lighthouse target-size, WCAG 2.5.8) | 24 px |
| 21 | Keyboard | Focus fell to `<body>` after choosing an area or "all results" with Enter, after Escape cleared an area, and after the clear (×) button | Focus moves to the list's heading row (the scope, count and clear button) |
| 22 | Keyboard | Escape in the search field blurred it (focus to `<body>`) instead of closing the suggestions | Escape closes open suggestions and keeps focus (combobox pattern); the next Escape leaves the field |
| 23 | Keyboard (WebKit) | Closing the about dialog left focus on `<body>`: it was opened from a menu item that's hidden by then, and in Safari a tapped button never had focus | Focus goes back to the menu button, in either order WebKit drops the dialog's focus |
| 24 | Keyboard | Desktop Tab order: map canvas, zoom, attribution, menu, locate, then the search field (7th) | DOM order header → panel/sheet → map: menu, then search (2nd), the list, then the map |

## Checked, no change needed

- WebKit sizing: the shell equals the viewport (`100dvh`); with the simulated keyboard `--app-height`
  follows `visualViewport` and the search field stays at 37–85 px inside the visible 341–398 px, with
  no page scroll.
- WebKit sheet: drags settle on peek/half/full; at full a pull-down from the list's top hands over to
  the sheet; the handle's arrow keys and Enter step through the snaps.
- WebKit native `<dialog>` (modal, Escape, backdrop tap) and `popover` (light dismiss, Escape);
  `-webkit-backdrop-filter` is emitted for the blurred chrome; history back closes the box and returns
  focus to its row; share uses `navigator.share`.
- Thai and CJK in WebKit: `lang` on `<html>` and on box text, system font stack, no missing glyphs.
- Portrait insets: header, menu, notices, attribution and the sheet's full snap clear the notch; the
  list's bottom padding clears the home indicator. At half and peek, rows below the fold reach the
  bottom band, as clipped content (not controls), like any sheet.
- `prefers-reduced-motion`: no sheet transition, no running animations, camera moves without easing.
- Offline: after the service worker takes control, an offline reload shows the list, the map and
  MapLibre's CSS from the precache.

## Not fixed (follow-ups)

- **A `bun run perf` script**: it would need Lighthouse and a Chrome as dev dependencies; the harness
  stays outside the repo as asked. The numbers above are reproducible with Lighthouse 13.8 against
  `vite preview`.
- **Real touch scrolling on iOS**: headless WebKit takes synthetic touch events but can't run native
  momentum scrolling, so the list-to-sheet handoff mid-fling needs a device check.
- **Back from a box opened from the suggestions** returns to the suggestions at full with the field
  focused (by design: that's where the box was opened from). On Android, the programmatic focus can
  raise the keyboard; worth a device check.
- **Camera padding in landscape** ignores `--safe-left`, so a focused box centres ~35 px closer to
  the panel than intended. Cosmetic.
- **`display-mode: standalone`** was only exercised through WebKit's `navigator.standalone`
  (`ios-standalone` class, top cap); Chromium's display-mode emulation wasn't run.
