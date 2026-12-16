# ibox-easymap

一個更好的 i郵箱地圖

## Project Status

🚧 **Work in Progress** - 開發中

## Features

- 📍 全台 i郵箱據點地圖顯示
- 🔍 依名稱、地址搜尋郵箱
- 🏙️ 依縣市篩選
- 📦 即時查詢箱格可用數量
- 🌙 深色模式支援
- 📱 響應式設計，支援行動裝置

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
| `bun run build` | 建置生產版本（需先 `bun run dump-data`） |
| `bun run typecheck` / `lint` / `test` | 型別檢查、Biome lint、單元測試 |
| `bun run crawl` | 爬取 i郵箱資料 |
| `bun run update-data` | 更新據點資料 |
| `bun run deploy:worker` | 部署 Cloudflare Worker |

## Data Source

資料來源：中華郵政 i郵箱位置查詢系統
