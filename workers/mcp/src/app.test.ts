import { beforeEach, describe, expect, test } from 'bun:test';
import catalog from '../../../public/.well-known/ai-catalog.json';
import card from '../server-card.json';
import manifest from '../server.json';
import { countingLimiter, fakeFetch, memoryCache, STORED, TRANSLATIONS } from '../test/helpers';
import { type Env, handle } from './app';
import { resetDataset } from './data';
import { INSTRUCTIONS, PROTOCOL_VERSIONS, SERVER_NAME, SERVER_VERSION } from './server';

const site = { '/ibox-boxes.json': STORED, '/i18n/boxes.en.json': TRANSLATIONS, '/ibox-summary.json': { lastUpdated: '2026-12-16T06:49:23.609Z' } };

let fake = fakeFetch({ site });
let env: Env = {};
let now = 1_000_000;
beforeEach(() => {
  resetDataset();
  fake = fakeFetch({ site });
  // Fresh limiters per test (the module's fallbacks are shared across tests)
  env = { MCP_LIMITER: countingLimiter(), LIVE_LIMITER: countingLimiter(), UPSTREAM_LIMITER: countingLimiter() };
  now += 120_000;
});

const ctx = { waitUntil: () => undefined };

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://mcp.ibox.yukai.dev/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'cf-connecting-ip': '198.51.100.1', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const send = (request: Request) => handle(request, env, ctx, { fetch: fake.fetch, cache: memoryCache(), now: () => now });

async function rpc(method: string, params: Record<string, unknown> = {}) {
  const response = await send(post({ jsonrpc: '2.0', id: 1, method, params }));
  // biome-ignore lint/suspicious/noExplicitAny: tool results are checked field by field
  return { status: response.status, body: (await response.json()) as { result?: any; error?: { code: number; message: string } } };
}

const call = async (name: string, args: Record<string, unknown>) => (await rpc('tools/call', { name, arguments: args })).body.result;

describe('protocol', () => {
  test('initialize negotiates the version and matches the manifests', async () => {
    const { status, body } = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
    expect(status).toBe(200);
    expect(body.result.protocolVersion).toBe('2025-06-18');
    expect(body.result.capabilities).toEqual({ tools: { listChanged: false } });
    expect(body.result.serverInfo).toMatchObject({ name: SERVER_NAME, version: SERVER_VERSION });
    expect(body.result.instructions).toBe(INSTRUCTIONS);
    const unknown = await rpc('initialize', { protocolVersion: '1999-01-01' });
    expect(unknown.body.result.protocolVersion).toBe(PROTOCOL_VERSIONS[0]);
  });

  test('server.json, the server card and the AI catalog agree', async () => {
    for (const doc of [manifest, card]) {
      expect(doc).toMatchObject({ name: SERVER_NAME, version: SERVER_VERSION, description: manifest.description });
    }
    expect(manifest.description.length).toBeLessThanOrEqual(100);
    expect(card.remotes[0].supportedProtocolVersions).toEqual([...PROTOCOL_VERSIONS]);
    expect(card.remotes[0].url).toBe(manifest.remotes[0].url);
    expect(catalog.entries[0].url).toBe(manifest._meta['io.modelcontextprotocol.registry/publisher-provided'][SERVER_NAME].serverCard);
    const { body } = await rpc('tools/list');
    const names = body.result.tools.map((tool: { name: string }) => tool.name);
    expect(manifest._meta['io.modelcontextprotocol.registry/publisher-provided'][SERVER_NAME].tools).toEqual(names);
    const llms = await Bun.file(new URL('../../../public/llms.txt', import.meta.url)).text();
    for (const name of names) expect(llms).toContain(`\`${name}\``);
    expect(llms).toContain(manifest.remotes[0].url);
  });

  test('tools/list: read-only annotations and closed input schemas', async () => {
    const { body } = await rpc('tools/list');
    for (const tool of body.result.tools) {
      expect(tool.annotations.readOnlyHint).toBe(true);
      expect(tool.inputSchema.type).toBe('object');
      expect(tool.inputSchema.additionalProperties).toBe(false);
    }
  });

  test('ping, unknown methods, unknown tools, invalid messages', async () => {
    expect((await rpc('ping')).body.result).toEqual({});
    expect((await rpc('resources/list')).body.error?.code).toBe(-32601);
    expect((await rpc('tools/call', { name: 'nope' })).body.error?.code).toBe(-32602);
    const invalid = await send(post({ id: 3, method: 7 }));
    expect(((await invalid.json()) as { error: { code: number } }).error.code).toBe(-32600);
    const parse = await send(post('{not json'));
    expect(parse.status).toBe(400);
  });

  test('notifications get 202 and no body; batches are answered together', async () => {
    const note = await send(post({ jsonrpc: '2.0', method: 'notifications/initialized' }));
    expect(note.status).toBe(202);
    expect(await note.text()).toBe('');
    const batch = await send(post([{ jsonrpc: '2.0', id: 1, method: 'ping' }, { jsonrpc: '2.0', method: 'notifications/initialized' }, { jsonrpc: '2.0', id: 2, method: 'ping' }]));
    expect(((await batch.json()) as { id: number }[]).map((reply) => reply.id)).toEqual([1, 2]);
  });
});

describe('HTTP', () => {
  test('GET and DELETE are 405 (stateless, no stream)', async () => {
    for (const method of ['GET', 'DELETE']) {
      const response = await send(new Request('https://mcp.ibox.yukai.dev/mcp', { method }));
      expect(response.status).toBe(405);
    }
  });

  test('browser origins are refused unless allowed', async () => {
    expect((await send(post({ jsonrpc: '2.0', id: 1, method: 'ping' }, { Origin: 'https://evil.example' }))).status).toBe(403);
    env.MCP_ALLOWED_ORIGINS = 'https://ok.example';
    const allowed = await send(post({ jsonrpc: '2.0', id: 1, method: 'ping' }, { Origin: 'https://ok.example' }));
    expect(allowed.status).toBe(200);
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe('https://ok.example');
  });

  test('an unsupported MCP-Protocol-Version header is 400', async () => {
    expect((await send(post({ jsonrpc: '2.0', id: 1, method: 'ping' }, { 'MCP-Protocol-Version': '2024-11-05' }))).status).toBe(400);
  });

  test('rate limited per client with 429 and Retry-After, keyed by a hash of the IP', async () => {
    const limiter = countingLimiter(2);
    env.MCP_LIMITER = limiter;
    const ping = () => send(post({ jsonrpc: '2.0', id: 1, method: 'ping' }));
    expect((await ping()).status).toBe(200);
    expect((await ping()).status).toBe(200);
    const limited = await ping();
    expect(limited.status).toBe(429);
    expect(limited.headers.get('Retry-After')).toBe('60');
    expect(limiter.keys[0]).not.toContain('198.51');
  });

  test('oversized bodies are refused', async () => {
    expect((await send(post({ jsonrpc: '2.0', id: 1, method: 'ping', params: { pad: 'x'.repeat(70_000) } }))).status).toBe(413);
  });

  test('server card, AI catalog and the landing text', async () => {
    const cardResponse = await send(new Request('https://mcp.ibox.yukai.dev/mcp/server-card'));
    expect(cardResponse.headers.get('Content-Type')).toContain('application/mcp-server-card+json');
    expect(await cardResponse.json()).toEqual(card);
    expect(await (await send(new Request('https://mcp.ibox.yukai.dev/.well-known/ai-catalog.json'))).json()).toEqual(catalog);
    expect(await (await send(new Request('https://mcp.ibox.yukai.dev/'))).text()).toContain('/mcp');
    expect((await send(new Request('https://mcp.ibox.yukai.dev/other'))).status).toBe(404);
    expect((await send(new Request('https://mcp.ibox.yukai.dev/.well-known/glama.json'))).status).toBe(404);
    env.GLAMA_CLAIM = 'glama_claim_test';
    expect(await (await send(new Request('https://mcp.ibox.yukai.dev/.well-known/glama.json'))).json()).toMatchObject({ claim: 'glama_claim_test' });
  });
});

describe('tools', () => {
  test('find_nearby_iboxes by coordinates: nearest first with links, no live calls', async () => {
    const result = await call('find_nearby_iboxes', { lat: 25.05333, lng: 121.592722, limit: 2 });
    expect(result.structuredContent.boxes.map((box: { id: string }) => box.id)).toEqual(['1000', '1331']);
    expect(result.content[0].text).toContain('https://ibox.yukai.dev/box/1000/?utm_source=mcp');
    expect(fake.calls).toHaveLength(0);
  });

  test('find_nearby_iboxes by place text', async () => {
    const result = await call('find_nearby_iboxes', { place: '台北市大安區忠孝東路四段216巷', limit: 3 });
    expect(result.structuredContent.origin).toMatchObject({ from: 'place', precision: 'street' });
    expect(result.structuredContent.boxes[0].district).toBe('大安區');
  });

  test('find_nearby_iboxes: ambiguous places list candidates; unknown ones are an error', async () => {
    const ambiguous = await call('find_nearby_iboxes', { place: '信義區' });
    expect(ambiguous.isError).toBeUndefined();
    expect(ambiguous.structuredContent.candidates.map((c: { county: string }) => c.county)).toEqual(['臺北市', '基隆市']);
    expect(ambiguous.structuredContent.candidates[0].url).toBe('https://ibox.yukai.dev/taipei/xinyi/?utm_source=mcp');
    const unknown = await call('find_nearby_iboxes', { place: 'asdfgh' });
    expect(unknown.isError).toBe(true);
    expect(unknown.content[0].text).toContain('lat and lng');
  });

  test('find_nearby_iboxes: argument checks', async () => {
    expect((await call('find_nearby_iboxes', { lat: 25 })).content[0].text).toContain('both lat and lng');
    expect((await call('find_nearby_iboxes', {})).isError).toBe(true);
    expect((await call('find_nearby_iboxes', { lat: 35, lng: 121 })).content[0].text).toContain('at most 27');
    expect((await call('find_nearby_iboxes', { lat: 25, lng: 121.5, limit: 50 })).content[0].text).toContain('at most 20');
  });

  test('find_nearby_iboxes with a size: live for the nearest 8 only, boxes with room first', async () => {
    const result = await call('find_nearby_iboxes', { lat: 25.05333, lng: 121.592722, limit: 10, size: 'large' });
    const boxes = result.structuredContent.boxes as { id: string; fits?: { free: number } }[];
    expect(boxes).toHaveLength(10);
    expect(boxes.filter((box) => box.fits)).toHaveLength(8);
    const firstFull = boxes.findIndex((box) => (box.fits?.free ?? 0) === 0);
    expect(boxes.slice(firstFull).every((box) => (box.fits?.free ?? 0) === 0)).toBe(true);
    // Never a whole county (fakeFetch throws on one); 南港's six boxes came in one district request
    expect(fake.calls.filter((c) => c.cityName === '南港區')).toHaveLength(1);
    expect(fake.calls.length).toBeLessThan(8);
  });

  test('search_iboxes: Chinese and English, area pages, distance order', async () => {
    const english = await call('search_iboxes', { query: 'Banqiao' });
    expect(english.structuredContent.total).toBe(2);
    expect(english.structuredContent.areas[0].url).toBe('https://ibox.yukai.dev/new-taipei/banqiao/?utm_source=mcp');
    const near = await call('search_iboxes', { query: '臺北市', lat: 25.05333, lng: 121.592722, limit: 2 });
    expect(near.structuredContent.boxes[0].id).toBe('1000');
    expect(near.structuredContent.total).toBe(12);
    const none = await call('search_iboxes', { query: 'zzzz' });
    expect(none.content[0].text).toContain('No i-Box matches');
  });

  test('get_ibox: details, directions, size catalogue; unknown ids are an error', async () => {
    const result = await call('get_ibox', { id: '1000' });
    expect(result.structuredContent.box.appUrl).toBe('https://ibox.yukai.dev/?box=1000&utm_source=mcp');
    expect(result.structuredContent.directions.google).toContain('destination=25.05333,121.592722');
    expect(result.structuredContent.sizeCatalogue).toHaveLength(8);
    expect(result.structuredContent.dataUpdated).toBe('2026-12-16T06:49:23.609Z');
    expect(result.content[0].text).toContain('Opening hours are not published');
    expect((await call('get_ibox', { id: '99999' })).isError).toBe(true);
    expect((await call('get_ibox', { id: '../x' })).content[0].text).toContain('unexpected format');
  });

  test('get_ibox_availability: one request per district, fits for a size, unknown ids listed', async () => {
    const result = await call('get_ibox_availability', { ids: ['1000', '1001', '99999'], size: 'medium' });
    expect(fake.calls).toEqual([expect.objectContaining({ countryName: '臺北市', cityName: '南港區', ADMId: '' })]);
    const [box] = result.structuredContent.boxes;
    expect(box).toMatchObject({ id: '1000', fits: { free: 10, total: 18 }, url: 'https://ibox.yukai.dev/box/1000/?utm_source=mcp' });
    expect(box.sizes.map((s: { name: string }) => s.name)).toEqual(['大箱', '中箱', '小箱']);
    expect(result.structuredContent.unknownIds).toEqual(['99999']);
    expect(result.content[0].text).toContain('no such i-Box id');
  });

  test('get_ibox_availability: limits and validation', async () => {
    expect((await call('get_ibox_availability', {})).isError).toBe(true);
    const many = Array.from({ length: 11 }, (_, i) => String(1000 + i));
    expect((await call('get_ibox_availability', { ids: many })).content[0].text).toContain('at most 10');
    env.LIVE_LIMITER = countingLimiter(0);
    const limited = await call('get_ibox_availability', { id: '696' });
    expect(limited.isError).toBe(true);
    expect(limited.content[0].text).toContain('Rate limited');
    expect(fake.calls).toHaveLength(0);
  });

  test('when the data can’t load, a generic tool error (nothing leaked)', async () => {
    fake = fakeFetch({ site: {} });
    const result = await call('search_iboxes', { query: '南港' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).not.toContain('HTTP');
  });
});
