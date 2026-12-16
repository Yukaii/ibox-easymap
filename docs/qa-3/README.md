# QA round 3: the round-2 follow-ups that don't need a device

Round 2 (#8) left five follow-ups. This round fixes the ones that can be fixed and checked without a
phone: landscape camera padding, back to the suggestions raising the keyboard, `display-mode:
standalone`, and the head and manifest. "Before" is `main` at edfc947 (rebased onto #9 afterwards; the probes and checks were rerun).

## How it was tested

The round-2 harness (Playwright, a scratch directory outside the repo, not a dependency) against a
gzip static server of each build, with `/api/ibox/*` answered by a deterministic mock (no traffic to
the government API) and geolocation in 臺北市信義區.

- **Camera**: a box restored from the session, then the selected pin found in a screenshot (its
  colour, outside the panel or sheet) and compared with the centre of the uncovered map. Insets set
  through the `--safe-*` variables: iPhone landscape (left/right 47, bottom 21), a one-sided cutout
  (left 70, as on many Android phones), none, and iPhone portrait (top 47, bottom 34).
- **Back from a suggestion**: Pixel 7 (Chromium, touch). Type, tap a box suggestion, history back,
  then check what has focus and what shows; then ↓, Enter, back, Escape.
- **Standalone**: Chromium 160 ignores `display-mode` in CDP `Emulation.setEmulatedMedia`, and a
  `PWA.install` + `PWA.launch` window still reports `browser` in headless mode. The app reads
  `display-mode` only through `matchMedia` (no CSS `@media (display-mode)`), so a `matchMedia` shim
  in an init script exercises the same paths. Pixel 7, portrait (top 32, bottom 24) and landscape
  (cutout left 32), with a synthetic `beforeinstallprompt` (headless Chromium never fires one).
- **Manifest**: Chrome's own view through CDP: `Page.getAppManifest` (parse errors),
  `Page.getInstallabilityErrors` in a persistent profile, the Issues panel's `Audits` events.
- **Regressions**: axe-core 4.14 (Chromium and WebKit; phone and desktop; light and dark; initial,
  中箱, detail, suggestions, **back to the suggestions**, menu, about, same-spot group), the
  keyboard walk, reduced motion and 200% zoom from round 2.

## Found and fixed

| # | Area | Found | Fixed |
| --- | --- | --- | --- |
| 1 | Camera, landscape | With a one-sided cutout (left 70) a focused box sat 36 px towards the panel; with an iPhone's equal insets x happened to be right, but the box sat 10 px low (the home indicator wasn't counted) | Camera padding comes from `cameraPadding` (`utils/mapView.ts`, tested) with the insets in pixels (`useSafeInsets`): the panel starts after the left inset, the far side and bottom count theirs. Off by ≤ 1 px in all four cases ([01](01-landscape-camera.png)) |
| 2 | Camera, portrait | The top bar's padding ignored the notch: a focused box sat 24 px above the middle of the visible map on notched iPhones | Same function: top bar below `--safe-top` ([02](02-portrait-camera.png)) |
| 3 | Notices, landscape | Beside the panel, the toast and prompts ignored the left inset (the panel moved, they didn't) | Offset by `--safe-left` like the panel |
| 4 | Back to the suggestions | A box opened from a suggestion that isn't in the nearby list closed by focusing the search field, which reopened the suggestions **and raised the on-screen keyboard** (Android; iOS when focus follows a gesture). A box that was in the list closed to the list instead: the same action had two outcomes | Back always returns to the suggestions (full sheet), with focus on the box's option, never in a text input ([03](03-back-to-suggestions.png)). Options take ↑/↓ (between options), Enter and Space; Escape from an option closes the suggestions onto the list's heading row. See "Why the option" below |
| 5 | Back from a map pin | The same fallback (search field when the box's row isn't in the list, e.g. a pin tapped while the list says "zoom in") would raise the keyboard and jump the sheet to full | Falls back to the list's heading row (found by reading the code; not reproduced in the harness) |
| 6 | Standalone | The installed Android app was locked to portrait (`orientation: portrait-primary`), so phones and tablets never got the landscape panel round 2 fixed | No orientation lock |
| 7 | Head | Chrome deprecates `apple-mobile-web-app-capable` alone | `mobile-web-app-capable` added; the Apple tag stays for iOS before 16.4 |
| 8 | Head | `msapplication-TileColor` (Windows 8 tiles, no tile image, unused); `twitter:title/description/image` duplicated `og:*` (X falls back to them) | Removed; `twitter:card` stays |
| 9 | Head | No canonical URL; SVG-only favicon (Safari before 26 shows none) | `<link rel="canonical">` to `/`; PNG icon after the SVG |
| 10 | Manifest | No `id` (identity followed `start_url`), relative `start_url`/`scope`, no `categories`, no `screenshots` (Android shows the plain install dialog, desktop Chrome no preview) | `id: '/'` (resolves to the same id existing installs have), `/` for start and scope, `categories`, `dir`, two narrow and one wide WebP screenshot (`public/screenshots/`, 72–129 KB, taken from the app with mocked availability, not precached). Chrome: no manifest errors, no installability errors, all three fetch |
| 11 | DevTools Issues | "A form field element should have an id or name attribute": the search field | `name="q"` |

### Why the option, not the field or the clear button

Back is a history gesture, not a request to type, so focus can't go into the text input (the
keyboard comes up with it on Android, and a screen reader announces an edit field). The option of the
box you came from is where you were: a screen reader announces it with its name and position in the
list, Enter reopens it, ↑/↓ move to its neighbours, Shift+Tab reaches the field when you do want to
type again. The clear button or the list heading would say nothing about the suggestions on screen,
and the listbox as a whole isn't focusable in the combobox pattern (its options are, via
`aria-activedescendant` from the field). Pointer users see the option highlighted, keyboard users
also get the focus ring.

## Checked, no change needed

- **Standalone** (portrait and landscape): the install row never shows (it does in a browser tab with
  the same synthetic event); the top bar clears the inset (40 = 32 + 8); the panel and menu clear
  the landscape cutout; `ios-standalone` stays off outside iOS; no console errors.
- axe: no violations in any state, both engines, including back to the suggestions. The keyboard
  walk is the same as round 2's line for line; reduced motion and 200% zoom unchanged.
- Lint 0, React Compiler 38 compiled / 0 skipped, 206 tests, build and prerender.

## Not fixed (follow-ups, need a device)

- **The keyboard on back**: no programmatic focus into a text input is left on history navigation;
  whether Android Chrome and iOS Safari keep the keyboard down (and TalkBack/VoiceOver announce the
  option) needs a phone.
- **Real standalone**: the harness shims `matchMedia`; an installed app on Android (status bar
  colour from `theme-color`, the landscape panel now that the lock is gone, the richer install sheet
  with the screenshots) and on iOS needs a device.
- Carried over from round 2: native momentum scrolling on iOS (the list-to-sheet handoff mid-fling).
