# ｉ郵箱地圖 (ibox-easymap)

Static React + Vite + MapLibre PWA that maps Chunghwa Post's ~2,300 ｉ郵箱 parcel lockers across Taiwan, with live per-size availability. Hosted on **GitHub Pages** at https://ibox.yukai.dev. Location data lives on the orphan `data` branch (`ibox-boxes.json`, `ibox-summary.json`); `main` holds code only. UI copy is Traditional Chinese (zh-TW).

## Commands

- `bun install` — install (lockfile is `bun.lock`; CI uses `--frozen-lockfile`; Bun is pinned in `packageManager` and the workflows)
- `bun run dev` — Vite dev server on :5173. `/api/ibox/*` is proxied to `ezpost.post.gov.tw/ibox/E_MAP/*`, so live availability works locally
- `bun run typecheck` — `tsc --noEmit` (TypeScript 7) over `src/`, `scripts/`, `crawler.ts` and `vite.config.ts`
- `bun run lint` — Biome (lint only; formatter off). Bug-class rules are errors; a11y and `any` are warnings to burn down
- `bun run test` — `bun test` over `src/` and `scripts/`
- `bun run build` — Vite production build into `dist/` (needs `public/ibox-boxes.json`: run `git fetch origin data:data && bun run dump-data` first)
- `COMPILER_REPORT=1 bun run build` — also lists which components/hooks React Compiler compiled or skipped, and why
- `bun run icons` — regenerate `public/icons/*.png` and `public/og-image.png` from `public/logo.svg`/`favicon.svg` (needs dumped data; see `docs/brand/README.md`)
- `bun run crawl` — run the crawler into the current directory; `bun run update-data` crawls into a local data-branch worktree (`bun run setup-data` creates it) and commits

## Data pipeline

- **Locations** (static, monthly): `crawler.ts` asks `GetCountriesAndCities`, then `filterMapData2` per county, and strips the live `AdmssInfo`. Before writing, `scripts/boxData.ts` (dependency-free, tested) swaps back records whose Latitude/Longitude are swapped at the source, and validation refuses to write if any county fails, the count drops more than 20% versus the existing file, or any box falls outside Taiwan (lng 118–123, lat 21–27). `bun run crawler.ts <dir>` writes into `<dir>`.
- **Publishing**: `.github/workflows/update-data.yml` (1st of each month, or manual) checks out `main` at the root and the `data` branch into `./data`, runs `bun run crawler.ts data`, commits only the two JSON files to `data` when they changed, then dispatches `deploy.yml` (pushes made with `GITHUB_TOKEN` don't trigger workflows themselves).
- **Into the app**: `bun run dump-data` (`scripts/dump-data.sh`) copies `ibox-boxes.json` from the data branch (or the `ibox-easymap-databranch` worktree) to `public/`, which is gitignored. The app fetches `/ibox-boxes.json` at startup.
- **Live availability**: clicking a box POSTs `filterMapData2` with its `ADMId` through `VITE_API_BASE_URL` (default `/api/ibox`, the dev proxy). Production uses the Cloudflare Worker in `workers/ibox-proxy.ts` (`ibox-api.yukai.dev`, CORS allowlist in the file), deployed by hand with `bun run deploy:worker`.

## Deploy

`.github/workflows/deploy.yml` runs on push to `main` and on dispatch: frozen install, dump data, build with `VITE_API_BASE_URL` from repo secrets/vars, publish `dist/` to Pages. `.github/workflows/ci.yml` runs typecheck, lint, test and build on every PR and push to `main`. Dependabot (`.github/dependabot.yml`) groups weekly bumps.

## Code map

- Design rationale and flow: `docs/mobile-first.md`. One surface (`components/BottomSheet.tsx`: a peek/half/full sheet on phones, a left panel ≥ 768px) holds search, the nearby list and the box detail; the map never shows popups.
- `src/main.tsx` mounts `App` plus the PWA prompts (`components/pwa/`, shown at the top so they never cover the sheet). `src/App.tsx` is the shell: it owns the list scope (nearby / area / search / same-spot group), the selected box, the sheet snap and the camera (every move passes padding for the part of the map the sheet or panel covers).
- `src/components/`: `MapView` (clusters, a per-spot count badge for boxes sharing coordinates, selected pin, you-are-here; exposes `focus`/`fit`), `SearchBar` (ARIA combobox; its listbox renders in the sheet body), `BoxList`, `BoxDetail`, `AvailabilityList`, `Menu` (native popover: theme, about, share), `AboutDialog` (native `<dialog>`), `LocateButton`, `Toast`.
- `src/hooks/`: `useBoxes`, `useGeolocation` (auto-starts only if permission is already granted, then watches), `useAvailability` (per-box 60 s cache, offline state), `useTheme` (system/light/dark, `.dark` class, `theme-color`), `useMediaQuery`, plus `useVisibleViewportHeight` and `useIosPwaBlurWorkaround` from the sibling taipei-trash app.
- `src/strings.ts` holds all UI copy (zh-TW); components read nothing else. The i18n PR turns it into per-locale messages.
- `src/utils/` holds the pure, tested logic: `boxSize.ts` (size order, 超大箱…小箱 labels, mm→cm, fill level), `geo.ts` (coordinates, bounds, haversine, nearest-first), `search.ts` (台/臺 and full-width folding, matching, area suggestions), `sheet.ts` (snap selection, rubber band, release velocity), `links.ts` (directions, `?box=` share links), `selection.ts`, `theme.ts`, `mapView.ts`.
- **URL and state**: the open box is kept in `sessionStorage` (`ibox.selected`), never in the URL; opening one pushes a history entry with no URL change so back closes it. Only a shared link carries `?box=<ADMId>`, read once on load and removed with `replaceState`. Theme preference is `localStorage.theme` (no key = system); the inline script in `index.html` applies the same rule as `utils/theme.ts` before paint, so change them together.
- `src/api.ts` talks to the availability API; `src/types.ts` mirrors the source's field names (`country` is the county, `city` the district).
- Basemap tiles are CARTO Positron / Dark Matter. Brand colours and the logo are documented in `docs/brand/README.md`.

## Conventions

- Bun for everything (install, scripts, tests); Vite for dev/build. No Node-only tooling.
- **React Compiler** runs on every component (Babel 7 via `@rolldown/plugin-babel`). It needs Babel 7: `babel-plugin-react-compiler` 1.0 mis-parses Babel 8's AST, so `@babel/core` stays on `^7` (Dependabot ignores its majors). It skips functions it can't analyze (e.g. `try`/`finally`, or `try` blocks with optional chaining): keep such async code in module-level helpers or promise chains, and check with `COMPILER_REPORT=1`.
- **maplibre-gl 6** no longer inlines its worker: `Map.tsx` registers the bundled worker with `setWorkerUrl(…?worker&url)`, and `vite.config.ts` excludes `maplibre-gl` from dep pre-bundling so dev serves the same copy. `getClusterExpansionZoom` returns a Promise.
- Put new pure logic in `src/utils/` (or `scripts/` for pipeline code) with a `*.test.ts` beside it, rather than inside components.
- Tailwind 4 through `@tailwindcss/vite`; the CSS entry is `src/index.css` (dark mode is the `.dark` class on `<html>`). Icons are `lucide-react` 1.x; use the canonical names (`LoaderCircle`, `Funnel`), not the deprecated aliases.
- Conventional commits.
