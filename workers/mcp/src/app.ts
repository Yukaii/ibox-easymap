import catalog from '../../../public/.well-known/ai-catalog.json';
import card from '../server-card.json';
import { type DataLoader, type Fetch, loadDataset } from './data';
import { clientKey, type RateLimiter, Semaphore, WindowLimiter } from './limits';
import { type LiveDeps, MAX_PARALLEL } from './live';
import { handleMessage, PROTOCOL_VERSIONS } from './server';
import type { ToolContext } from './tools';

/**
 * The MCP Worker (mcp.ibox.yukai.dev), separate from the app's availability proxy (ibox-proxy.ts)
 * so a fault here can't touch the app. Routes: POST /mcp (MCP, Streamable HTTP, stateless),
 * /mcp/server-card, /.well-known/ai-catalog.json, and / (a pointer to the docs).
 *
 * Privacy: nothing is logged (no console calls; observability is off in wrangler.toml), no query
 * is stored, there are no analytics. The rate limiters see only a truncated hash of the client IP.
 */
export interface Env {
  /** Where the box data is read from; defaults to the live site. */
  SITE_ORIGIN?: string;
  /** Comma-separated browser origins allowed to call /mcp (native clients send no Origin). */
  MCP_ALLOWED_ORIGINS?: string;
  /** Glama's connector claim token (glama_claim_…), served at /.well-known/glama.json when set. */
  GLAMA_CLAIM?: string;
  /** Per client, every /mcp request (wrangler.toml: 60 per 60 s). */
  MCP_LIMITER?: RateLimiter;
  /** Per client, tool calls that need Chunghwa Post (10 per 60 s). */
  LIVE_LIMITER?: RateLimiter;
  /** All clients together, requests to Chunghwa Post (60 per 60 s per Cloudflare location). */
  UPSTREAM_LIMITER?: RateLimiter;
}

interface Context {
  waitUntil(promise: Promise<unknown>): void;
}

export const SITE = 'https://ibox.yukai.dev';
export const MAX_BODY_BYTES = 64 * 1024;
const MAX_BATCH = 10;

// Stand-ins when a binding is missing (local runs): per isolate, same numbers as wrangler.toml
const fallback = {
  mcp: new WindowLimiter(60, 60_000),
  live: new WindowLimiter(10, 60_000),
  upstream: new WindowLimiter(60, 60_000),
};
const semaphore = new Semaphore(MAX_PARALLEL);

const CORS = {
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
};

const json = (body: unknown, init: ResponseInit = {}, type = 'application/json') =>
  new Response(JSON.stringify(body), { ...init, headers: { 'Content-Type': `${type}; charset=utf-8`, ...init.headers } });

const rpcError = (status: number, code: number, message: string, headers: HeadersInit = {}) =>
  json({ jsonrpc: '2.0', id: null, error: { code, message } }, { status, headers });

const defaultCache = (): Cache | null => (globalThis as { caches?: { default?: Cache } }).caches?.default ?? null;

export interface Deps {
  fetch: Fetch;
  cache: Cache | null;
  now: () => number;
}

export async function handle(request: Request, env: Env, ctx: Context, deps: Deps = { fetch: (input, init) => fetch(input, init), cache: defaultCache(), now: Date.now }): Promise<Response> {
  const url = new URL(request.url);
  const origin = request.headers.get('Origin');
  const allowed = new Set((env.MCP_ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean));

  if (url.pathname === '/mcp/server-card' || url.pathname === '/.well-known/mcp/server-card.json') {
    return json(card, { headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600' } }, 'application/mcp-server-card+json');
  }
  if (url.pathname === '/.well-known/ai-catalog.json') {
    return json(catalog, { headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600' } });
  }
  if (url.pathname === '/.well-known/glama.json' && env.GLAMA_CLAIM) {
    return json({ $schema: 'https://glama.ai/mcp/schemas/connector.json', claim: env.GLAMA_CLAIM });
  }
  if (url.pathname === '/' && request.method === 'GET') {
    return new Response(
      `i-Box Map Taiwan MCP server (read-only, no auth).\nEndpoint: ${url.origin}/mcp (Streamable HTTP, POST)\nServer card: ${url.origin}/mcp/server-card\nGuide: ${SITE}/llms.txt\nSite: ${SITE}\n`,
      { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } },
    );
  }
  if (url.pathname !== '/mcp' && url.pathname !== '/mcp/') return new Response('Not found', { status: 404 });

  // MCP spec: validate Origin (DNS rebinding). Native clients send none.
  if (origin && !allowed.has(origin)) return new Response('Forbidden origin', { status: 403 });
  const cors: Record<string, string> = origin ? { ...CORS, 'Access-Control-Allow-Origin': origin } : {};
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  // Stateless: no server-to-client stream (GET) and no sessions to end (DELETE)
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { ...cors, Allow: 'POST, OPTIONS' } });

  const version = request.headers.get('MCP-Protocol-Version');
  if (version && !(PROTOCOL_VERSIONS as readonly string[]).includes(version)) {
    return rpcError(400, -32600, `Unsupported MCP-Protocol-Version ${version}; supported: ${PROTOCOL_VERSIONS.join(', ')}`, cors);
  }

  const key = await clientKey(request);
  if (!(await (env.MCP_LIMITER ?? fallback.mcp).limit({ key })).success) {
    return rpcError(429, -32000, 'Rate limited: at most 60 requests per minute. Try again shortly.', { ...cors, 'Retry-After': '60' });
  }

  const length = Number(request.headers.get('Content-Length') ?? 0);
  if (length > MAX_BODY_BYTES) return rpcError(413, -32600, 'Request too large', cors);
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return rpcError(413, -32600, 'Request too large', cors);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return rpcError(400, -32700, 'Parse error', cors);
  }

  const siteOrigin = env.SITE_ORIGIN || SITE;
  const loader: DataLoader = { fetch: deps.fetch, cache: deps.cache, origin: siteOrigin, now: deps.now, waitUntil: (p) => ctx.waitUntil(p) };
  let liveDeps: LiveDeps | undefined;
  const tools: ToolContext = {
    data: () => loadDataset(loader),
    live: () =>
      (liveDeps ??= {
        fetch: deps.fetch,
        cache: deps.cache,
        cacheOrigin: url.origin,
        now: deps.now,
        waitUntil: (p) => ctx.waitUntil(p),
        clientLimiter: env.LIVE_LIMITER ?? fallback.live,
        clientKey: key,
        upstreamLimiter: env.UPSTREAM_LIMITER ?? fallback.upstream,
        semaphore,
      }),
  };

  if (Array.isArray(body)) {
    if (body.length === 0 || body.length > MAX_BATCH) return rpcError(400, -32600, `A batch holds 1 to ${MAX_BATCH} messages`, cors);
    const replies = (await Promise.all(body.map((message) => handleMessage(message, tools)))).filter((reply) => reply !== null);
    return replies.length === 0 ? new Response(null, { status: 202, headers: cors }) : json(replies, { headers: cors });
  }
  const reply = await handleMessage(body, tools);
  return reply === null ? new Response(null, { status: 202, headers: cors }) : json(reply, { headers: cors });
}
