# ibox-easymap

一個更好的 i郵箱地圖

## Project Status

🚧 **Work in Progress** - 開發中

## Features

- 📍 全台 i郵箱據點地圖顯示，定位後依距離列出附近的 i郵箱
- 🔍 依名稱、地址、縣市鄉鎮區搜尋
- 📦 即時查詢箱格可用數量
- 📏 選擇需要的箱格大小（小箱／中箱／大箱／特大箱），列表顯示附近 i郵箱的空格數，有空格的排前面
- ⭐ 常用 i郵箱：加星號後置頂顯示（只存在瀏覽器裡）
- 🌙 深色模式支援
- 📱 行動裝置優先的底部面板設計，可安裝為 PWA
- 🔎 每個縣市、鄉鎮區與每座 i郵箱都有免 JavaScript 的靜態頁面（例如 [/taipei/xinyi/](https://ibox.yukai.dev/taipei/xinyi/)），附 sitemap 與 [llms.txt](https://ibox.yukai.dev/llms.txt)，方便搜尋引擎與 AI 助理找到

## Tech Stack

- [Bun](https://bun.sh) - JavaScript runtime
- [React 19](https://react.dev) - UI framework
- [Vite 8](https://vite.dev) + [React Compiler](https://react.dev/learn/react-compiler) - Build tool
- [MapLibre GL](https://maplibre.org) - Map rendering
- [Tailwind CSS](https://tailwindcss.com) - Styling
- [Cloudflare Workers](https://workers.cloudflare.com) - API proxy

## Getting Started

安裝依賴：

```bash
bun install
```

啟動開發伺服器：

```bash
bun dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `bun dev` | 啟動開發伺服器 |
| `bun run build` | 建置生產版本並產生靜態 SEO 頁面與 sitemap（需先 `bun run dump-data`） |
| `bun run typecheck` / `lint` / `test` | 型別檢查、Biome lint、單元測試 |
| `bun run crawl` | 爬取 i郵箱資料 |
| `bun run update-data` | 更新據點資料 |
| `bun run deploy:worker` | 部署 Cloudflare Worker |

## Data Source

資料來源：中華郵政 i郵箱位置查詢系統
