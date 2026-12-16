# ｉ郵箱地圖 MCP server

A read-only [Model Context Protocol](https://modelcontextprotocol.io) server for Chunghwa Post's ｉ郵箱 (i-Box) parcel lockers, so AI assistants can answer "where's an i郵箱 near X?" and "does it have a free large compartment?" and link people to [ibox.yukai.dev](https://ibox.yukai.dev).

- Endpoint: `https://mcp.ibox.yukai.dev/mcp` (Streamable HTTP, stateless, no auth)
- Server card: `https://mcp.ibox.yukai.dev/mcp/server-card`
- Guide for assistants: the MCP section of [llms.txt](https://ibox.yukai.dev/llms.txt)

```json
{ "mcpServers": { "ibox-easymap": { "url": "https://mcp.ibox.yukai.dev/mcp" } } }
```

| Tool | What it does |
|---|---|
| `find_nearby_iboxes` | Nearest lockers to `lat`/`lng` or a `place` (Taiwan address, road, district, county; Chinese or English). With `size`, checks the nearest 8 live and puts those with room first. |
| `search_iboxes` | Search by name, address, road, district or county. |
| `get_ibox` | One locker: address, on-site location, directions, size catalogue. |
| `get_ibox_availability` | Live free/total per compartment size for 1–10 lockers. |

## Layout

- `src/index.ts`: the Worker entry (default export only). `src/app.ts`: routing, Origin check, rate limit, body limits.
- `src/server.ts`: JSON-RPC (initialize, ping, tools/list, tools/call), server name, version and instructions.
- `src/tools.ts`: the four tools. `src/query.ts`: place reading, search, geocoding from the box data, result shapes. `src/live.ts`: Chunghwa Post requests, 60 s cache, limits. `src/data.ts`: the box data from the site. `src/schema.ts`: JSON Schema + validator. `src/limits.ts`: rate limiters and the concurrency cap. `src/links.ts`: links back to the site.
- `server.json` (MCP Registry) and `server-card.json`: keep `name`, `version` and `description` in step with `src/server.ts` (tests check).
- Tests: `bun run test:mcp` (fixtures in `test/fixtures/` are real boxes; Chunghwa Post, the Cache API and the rate limiters are mocked).

## Run locally

```bash
bun run dev:mcp     # wrangler dev on http://localhost:8787/mcp
```

Then e.g. `npx @modelcontextprotocol/inspector` with URL `http://localhost:8787/mcp` (transport: Streamable HTTP), or POST JSON-RPC with curl. `get_ibox_availability` asks Chunghwa Post for real: keep it to a few calls.

## Deploy (by hand)

The Worker is `ibox-mcp`, separate from `ibox-proxy` (`../wrangler.toml`), on its own subdomain so a bug can't affect the app's live availability, and so `/mcp` is a clean, stable URL for directory listings.

1. `wrangler login` (or `CLOUDFLARE_API_TOKEN` with Workers Scripts:Edit and Workers Routes / DNS:Edit on the `yukai.dev` zone).
2. `bun run deploy:mcp` (`wrangler deploy --env production`). This creates the Worker, the three Rate Limiting bindings (`MCP_LIMITER`, `LIVE_LIMITER`, `UPSTREAM_LIMITER`; nothing to create beforehand, the `namespace_id`s 41001–41003 only need to be unused in the account) and the custom domain `mcp.ibox.yukai.dev` (Cloudflare adds the DNS record and certificate, as for `ibox-api.yukai.dev`).
3. Check: `curl -s https://mcp.ibox.yukai.dev/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`.
4. In the dashboard, Workers & Pages → ibox-mcp → Settings → Observability: confirm logs are off (wrangler.toml sets `observability.enabled = false`).

Optional vars: `SITE_ORIGIN` (default `https://ibox.yukai.dev`), `MCP_ALLOWED_ORIGINS` (comma-separated browser origins; native clients send no `Origin`).

## Protecting Chunghwa Post's service

Same budget as the app (`AGENTS.md`): live lookups only for boxes a call names, batched by district (never a whole county), answers cached 60 s per box in the Cache API and shared by every client, at most 3 upstream requests in flight per isolate with an 8 s timeout, and Workers Rate Limiting: 60 requests/min per client, 10 live-lookup calls/min per client (cached answers still returned), 60 upstream requests/min across all clients (counted per Cloudflare location). Nothing polls.

## Privacy

Logs nothing (no `console` calls, observability off), stores no queries, no analytics, no cookies. Rate limits are keyed by a truncated SHA-256 of the client IP, never stored. Chunghwa Post only ever sees box IDs or a county + district. Described on [/privacy/](https://ibox.yukai.dev/privacy/).
