# Size filter, favourites, data date

The mobile-first redesign answered "which ｉ郵箱 is near me". This adds "…with a free locker of
the size I need", and makes coming back fast.

Screenshots: headless Chromium at 390×844 (touch) and 1280×800, location fixed in 臺北市信義區,
dev server with live availability through the proxy.

## Before

| Nearby list | Box detail |
| --- | --- |
| ![](before-390-nearby.png) | ![](before-390-detail.png) |

To find the nearest box with a free 中箱 you opened boxes one by one.

## After

| First visit (no size, nothing fetched) | 中箱 chosen, 常用 with a retired box | Full list, nearest first |
| --- | --- | --- |
| ![](after-390-default.png) | ![](after-390-size-favourites.png) | ![](after-390-full-list.png) |

| 特大箱: boxes that have one move up | Detail: matching sizes, starred | Upstream failing for a district |
| --- | --- | --- |
| ![](after-390-xlarge-ranked.png) | ![](after-390-detail-starred.png) | ![](after-390-error.png) |

| Dark (小箱) | About: data date |
| --- | --- |
| ![](after-390-dark.png) | ![](after-390-about.png) |

![Desktop, 1280×800](after-1280-desktop.jpg)

| English (S/M/L/L+ from `t.sizes`, bilingual box names) | English desktop detail |
| --- | --- |
| ![](after-390-en.png) | ![](after-1280-en-detail.jpg) |

## Size need

Chips: 不限 · 小箱 · 中箱 · 大箱 · 特大箱 (English: Any · S · M · L · L+; each locale's names come
from `t.sizes`, the same labels as the detail card). Each is named after a catalogue compartment and counts every
compartment a parcel of that size fits into, **turned any way round** (sorted dimensions are
compared), so a bigger compartment always counts:

| Chip | Parcel up to (W×H×D cm) | Counts |
| --- | --- | --- |
| 小箱 (S) | 14×17×47 | 小箱, 中箱, 寬中箱, 大箱, 特大箱, 加大箱, 超大箱 (not 薄箱: 12 cm < 14 cm) |
| 中箱 (M) | 34×17×47 | 中箱 and up |
| 大箱 (L) | 34×27×47 | 大箱, 特大箱, 加大箱, 超大箱 |
| 特大箱 (L+) | 34×31×47 | 特大箱, 加大箱, 超大箱 |

The hint under the chips shows the dimensions so people can compare with their parcel, and says
larger lockers count too. The choice is kept in
`localStorage['ibox.sizeNeed']`.

With a size chosen, the list asks for live availability for the **8 nearest rows and up to 10
starred boxes**, shows "N 格" / 已滿 / 無此尺寸 per row (a skeleton while asking, "—" if it failed,
never blocking the list), and puts boxes with a free compartment of that size first, nearest
first within each part. The box detail highlights the matching sizes (符合).

## Being gentle with the upstream

`filterMapData2` is a government service. Measured on 2026-12-16:

| Request | Answer |
| --- | --- |
| by `ADMId` | 1 box, ~0.6 KB, ~0.4 s |
| by county + district (臺北市信義區) | all 24 boxes with `AdmssInfo`, ~14 KB, ~0.8 s |
| by county only | the whole county (臺北市: 363 boxes); never used |

So the list groups the boxes it needs by district: **one district request where it needs two or
more boxes there, a single-box request where it needs one** (`utils/availabilityPlan.ts`). At
most 3 requests are in flight; every box a district answer contains is cached, which also makes
opening one of them instant.

Rules:

- Nothing is fetched until a size is chosen (a first visit makes no availability request).
- Answers are cached per ADMId for 60 s, shared by the list and the detail.
- Requests go out when the set of asked-for boxes changes (after 400 ms of quiet, so panning or
  GPS updates don't fire a burst), when a box is opened, or on a tap on refresh. **No polling**:
  the clock only decides whether the refresh button is enabled.
- Refresh re-asks only for answers older than 60 s, and for failures.
- Leaving the list (opening a box, searching, clearing the size) aborts what's in flight.

Measured in the session above: choosing 中箱 near 信義區 with two starred boxes elsewhere made
**3 requests** (信義區, plus one box each in 大安區 and 南港區). Switching to 大箱, opening a box
from the list, and tapping refresh within the minute made **none**.

## Favourites (常用)

A star in the detail header. Starred ids live in `localStorage['ibox.favourites']` (a JSON array
of ADMIds, at most 50, kept in step across tabs). The 常用 section sits above the nearby list,
nearest first (free-first when a size is chosen). A starred box missing from the current data is
listed as 已停用 with a remove button instead of vanishing, since boxes can come back next month.

## Data date

`dump-data` now also copies `ibox-summary.json`; the about dialog shows its `lastUpdated` as
「位置資料更新於 2026-12-16」 (Taiwan time), and omits the line if the file is missing.

## Not done

- **Opening hours**: neither `ibox-boxes.json` nor the live `filterMapData2` response has any
  hours field (checked 2026-12-16), so there's nothing to show. `ADMLocation` sometimes hints at it
  (局屋內, B1), which the detail already shows.
- Size filter on the map pins (dim boxes without a free compartment): would need availability for
  every visible pin, far beyond the request budget above.
