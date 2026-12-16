# MCP 目錄收錄作業指南

把 ｉ郵箱地圖的 MCP 伺服器（`dev.yukai/ibox-easymap`）上架到公開的 MCP 目錄。目的：讓 AI 助理找得到 i郵箱、帶來目錄的反向連結，以及從 AI 回答點進網站的流量（連結帶 `utm_source=mcp`）。

> 本文件只涵蓋準備工作。登入第三方帳號、付款、設定 DNS、按下送出，都由維護者本人完成；請照第 8 節的清單逐項處理。**先部署 Worker（`workers/mcp/README.md` 的 Deploy），確認端點正常，再送出任何目錄。**

## 0. 共同資訊

### 0.1 基本資料

| 欄位 | 值 |
|---|---|
| 識別代號 | `dev.yukai/ibox-easymap` |
| 顯示名稱 | ｉ郵箱地圖 / i-Box Map Taiwan |
| MCP 端點 | `https://mcp.ibox.yukai.dev/mcp`（Streamable HTTP、stateless） |
| 協定版本 | `2025-11-25`、`2025-06-18`、`2025-03-26` |
| 驗證 | 無（免金鑰、唯讀） |
| 網站 | https://ibox.yukai.dev |
| Server Card | https://mcp.ibox.yukai.dev/mcp/server-card |
| AI Catalog | https://ibox.yukai.dev/.well-known/ai-catalog.json |
| LLM 導覽 | https://ibox.yukai.dev/llms.txt（MCP 一節） |
| 原始碼 | https://github.com/Yukaii/ibox-easymap （`workers/mcp/`） |
| 版本 | `0.1.0`（`workers/mcp/src/server.ts`、`server.json`、`server-card.json` 三處一致） |
| Icon | https://ibox.yukai.dev/icons/icon-512.png |
| 隱私 | https://ibox.yukai.dev/privacy/ （MCP 一節：不記錄、不保存查詢、無分析） |

### 0.2 一句話描述

- **中文**：查詢全台約 2,300 座中華郵政ｉ郵箱：找附近、依地址或名稱搜尋，以及各尺寸箱格的即時空格。
- **English**: Find Chunghwa Post i-Box parcel lockers across Taiwan: nearest, search, and live free compartments.（= `server.json` 的 `description`，≤ 100 字元）

### 0.3 完整描述

- **中文**：ｉ郵箱地圖的 MCP 伺服器（非官方、唯讀、免金鑰）。資料來自中華郵政公開的 i郵箱查詢系統，據點每月更新，並附官方英文路名譯名。四個工具：`find_nearby_iboxes`（依座標，或中英文的地址、路名、行政區找最近的 i郵箱；可指定需要的箱格大小，即時檢查最近 8 座並把有空格的排前面）、`search_iboxes`（依名稱、地址、路名、縣市鄉鎮區搜尋）、`get_ibox`（單一 i郵箱的地址、位置說明、導航連結與箱格尺寸表）、`get_ibox_availability`（最多 10 座 i郵箱各尺寸的即時空格）。每筆結果都附 ibox.yukai.dev 上的說明頁與地圖連結。即時查詢有 60 秒快取與限流，保護中華郵政的服務。
- **English**: The MCP server for i-Box Map Taiwan (unofficial, read-only, no API key). Covers Chunghwa Post's ~2,300 ｉ郵箱 self-service parcel lockers from Chunghwa Post's public locker finder, refreshed monthly, with official English romanisation. Four tools: `find_nearby_iboxes` (nearest lockers to coordinates or to a Taiwan address, road or district in Chinese or English; with a parcel size it checks the nearest 8 live and lists those with room first), `search_iboxes` (by name, address, road, district or county), `get_ibox` (address, on-site location, directions and the compartment size table), `get_ibox_availability` (live free/total per compartment size for up to 10 lockers). Every result links to the locker's page and the live map on ibox.yukai.dev. Live lookups are cached 60 s and rate-limited to protect Chunghwa Post's service.

### 0.4 範例提示

- 「台北市大安區忠孝東路四段附近有 i郵箱嗎？」
- 「我要寄一個大箱的包裹，南港昆陽站附近哪個 i郵箱現在有空格？」
- "Is there an i-Box near Xinyi District, Taipei with a free medium locker?"
- "What's the address of i-Box 1000, and how do I get there?"

### 0.5 提交前的技術檢查（每次改版後重跑）

```bash
EP=https://mcp.ibox.yukai.dev/mcp
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')
# serverInfo.name 應為 dev.yukai/ibox-easymap
curl -s "${H[@]}" $EP -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"check","version":"1"}}}'
# 應有 4 個工具
curl -s "${H[@]}" $EP -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' | grep -o '"name":"[a-z_]*"'
curl -s https://mcp.ibox.yukai.dev/mcp/server-card
curl -s https://ibox.yukai.dev/.well-known/ai-catalog.json   # 需 deploy.yml 的 include-hidden-files
```

## 1. 官方 MCP Registry（registry.modelcontextprotocol.io）

名稱 `dev.yukai/*` 要以 DNS 或 HTTP 驗證 `yukai.dev`（GitHub 登入只能發布 `io.github.<帳號>/*`）。**若已為台灣垃圾車地圖（`dev.yukai/taiwan-garbage-truck-map`）做過 `yukai.dev` 的驗證，沿用同一把私鑰即可，不必再改 DNS。**

```bash
brew install mcp-publisher
mcp-publisher validate workers/mcp/server.json

# 第一次才需要：產生 Ed25519 金鑰，把 TXT 加到 yukai.dev 頂點（不是子網域）
openssl genpkey -algorithm Ed25519 -out mcp-registry-key.pem   # macOS 需 brew 的 openssl@3；.pem 不要 commit
PUBLIC_KEY="$(openssl pkey -in mcp-registry-key.pem -pubout -outform DER | tail -c 32 | base64)"
echo "yukai.dev. IN TXT \"v=MCPv1; k=ed25519; p=${PUBLIC_KEY}\""

PRIVATE_KEY="$(openssl pkey -in mcp-registry-key.pem -noout -text | grep -A3 'priv:' | tail -n +2 | tr -d ' :\n')"
mcp-publisher login dns --domain yukai.dev --private-key "$PRIVATE_KEY"
mcp-publisher publish workers/mcp/server.json
curl "https://registry.modelcontextprotocol.io/v0.1/servers/dev.yukai%2Fibox-easymap/versions/latest"
```

- 純遠端伺服器不需要 `packages`。`description` ≤ 100 字元，且與 server card 一致（測試會檢查）。
- 已發布的版本不能覆寫：改內容時同步升 `SERVER_VERSION`、`server.json`、`server-card.json`，部署後再發布。

## 2. Smithery

1. 登入 https://smithery.ai/new ，貼上 `https://mcp.ibox.yukai.dev/mcp`，Smithery 會掃描工具清單（公開、免驗證，可直接完成）。
2. 名稱、描述用 0.2／0.3 節；標籤建議 `taiwan`、`parcel-locker`、`logistics`、`maps`、`open-data`。namespace `yukai`、slug `ibox-easymap`。
3. 發布後完成 Settings → Verification。

遠端 URL 模式不需要 `smithery.yaml`。若掃描被擋，Worker 也在 `/.well-known/mcp/server-card.json` 提供同一份 server card。

## 3. Glama

- **Server（原始碼）**：https://glama.ai/mcp/servers → Add Server → `https://github.com/Yukaii/ibox-easymap`。repo 根目錄的 `glama.json` 讓你能認領這個項目。
- **Connector（端點）**：https://glama.ai/mcp/connectors → Add Server → `https://mcp.ibox.yukai.dev/mcp`。認領時取得 `glama_claim_…` 權杖，設為 Worker 的變數即可，不用改程式：

  ```bash
  cd workers/mcp && wrangler secret put GLAMA_CLAIM --env production   # 貼上權杖
  curl -s https://mcp.ibox.yukai.dev/.well-known/glama.json             # 應回傳 {"claim": ...}
  ```

- （選擇性）讓 Glama 網頁版 Inspector 能連線：`wrangler secret put MCP_ALLOWED_ORIGINS --env production`，填 `https://glama.ai`。

## 4. PulseMCP

https://www.pulsemcp.com/submit 若仍暫停收件，PulseMCP 會自動收錄官方 Registry 的項目，先完成第 1 節即可。恢復收件後再補表單。

## 5. mcp.so

https://mcp.so/submit?type=remote-server ：端點 `https://mcp.ibox.yukai.dev/mcp`、名稱 `i-Box Map Taiwan（ｉ郵箱地圖）`、描述用 0.3 節。這是付費提交（先前為一次性 US$39，送出前確認現價），是否上架由維護者決定。

## 6. awesome-remote-mcp-servers（punkpeye）

remote-only 伺服器要投 https://github.com/punkpeye/awesome-remote-mcp-servers （不是 awesome-mcp-servers）。前提：端點公開且能回應 `initialize`、已有 Glama Connector（條目要掛它的 badge）、先 star 該 repo。條目（名稱連到網站，描述 ≤ 120 字元、句點結尾）：

```markdown
- [i-Box Map Taiwan](https://ibox.yukai.dev) `https://mcp.ibox.yukai.dev/mcp`
  [![i-Box Map Taiwan MCP connector](https://glama.ai/mcp/connectors/dev.yukai/ibox-easymap/badges/score.svg)](https://glama.ai/mcp/connectors/dev.yukai/ibox-easymap)
  🔓 - Chunghwa Post i-Box parcel lockers across Taiwan: nearest, search, and live free compartments.
```

badge 網址請複製 Glama Connector 實際顯示的網址。PR 標題可加 `🤖🤖🤖`。

## 7. 其他

| 目錄 | 網址 | 備註 |
|---|---|---|
| MCP.Directory | https://mcp.directory/submit | 填 repo URL；已由官方 Registry 收錄的可用 email 認領 |
| Claude / ChatGPT 自訂 connector | 使用者端自行新增 | 不需維護者處理；可在網站或社群貼 0.1 的端點 |

## 8. 維護者待辦總表

- [ ] 部署：`bun run deploy:mcp`，跑 0.5 節的檢查；確認 `https://ibox.yukai.dev/.well-known/ai-catalog.json` 有內容（GitHub Pages 部署後）
- [ ] 官方 Registry：`mcp-publisher login dns` → `publish workers/mcp/server.json`
- [ ] Smithery：貼端點、填描述、Verification
- [ ] Glama：Server + Connector；`wrangler secret put GLAMA_CLAIM`
- [ ] PulseMCP：等 Registry 自動收錄
- [ ] mcp.so：決定是否付費提交
- [ ] awesome-remote-mcp-servers：取得 Glama badge 後開 PR
- [ ] 上架後在 Google Analytics 看 `utm_source=mcp` 的造訪（開啟 GA 後）
