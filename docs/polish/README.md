# Polish pass: before / after

Screenshots from the QA sweep (headless Chromium, mocked availability, geolocation in 信義區). "Before" is `main` at 1fc290b.

| Image | What it shows |
|---|---|
| `01-offline-ready.png` | "Offline ready": a card over the map → a 4 s toast |
| `02-update-prompt.png` | New version: the old card said 已可離線使用 next to 重新載入 when both fired → one compact row (zh-TW, th) |
| `03-install-prompt.png` | The Android install row (zh-TW, th) |
| `04-size-chips-360.png` | 360 px: 特大箱 cut off → all five chips fit |
| `05-detail-actions-360.png` | 360 px: "Official site" off-screen → icon only when the row is narrow |
| `06-thai-detail-360.png` | "i-Box" no longer breaks across lines; Thai "fits" tag |
| `07-thai-size-filter.png` | Thai size filter, hint and free counts translated |
| `08-toast-at-full.png` | Toast on the search field at full snap → bottom edge |
| `09-dark-group.png` | Dark mode: a same-spot group (zh-TW) and a Thai detail at 360 px |
