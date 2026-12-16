import { validate } from './schema';
import { fail, TOOLS, type ToolContext } from './tools';

/**
 * A stateless MCP server over Streamable HTTP: one JSON-RPC message (or a batch, for 2025-03-26
 * clients) per POST, answered with plain JSON. Only `tools` are offered, nothing is ever pushed to
 * the client, so there are no sessions and no SSE stream. Hand-rolled rather than the official SDK:
 * four read-only tools need initialize, ping, tools/list and tools/call, and this keeps the Worker
 * free of dependencies (no zod, no Node shims) with one schema definition for listing and checking.
 */
export const SERVER_NAME = 'dev.yukai/ibox-easymap';
export const SERVER_TITLE = 'i-Box Map Taiwan';
export const SERVER_VERSION = '0.1.0';
/** Newest first; an unknown requested version gets the newest. */
export const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'] as const;

export const INSTRUCTIONS =
  'Chunghwa Post ｉ郵箱 (i-Box) self-service parcel lockers across Taiwan (~2,300; locations refreshed monthly). ' +
  'Use find_nearby_iboxes with lat/lng or a place (Taiwan address, road, district, county; Chinese or English), or search_iboxes by name/address. ' +
  'get_ibox gives one locker’s details; get_ibox_availability gives live free compartments per size (call it only when the user asks about free space; it is rate-limited, never poll). ' +
  'Size needs: small 小箱, medium 中箱, large 大箱, xlarge 特大箱; bigger compartments count. ' +
  'Share each result’s `url` (static page) or `appUrl` (map with live availability). Opening hours are not in the data. Unofficial; not affiliated with Chunghwa Post.';

type Id = string | number | null;
interface Rpc {
  jsonrpc: '2.0';
  id?: Id;
  method: string;
  params?: Record<string, unknown>;
}

const error = (id: Id, code: number, message: string) => ({ jsonrpc: '2.0' as const, id, error: { code, message } });
const result = (id: Id, value: unknown) => ({ jsonrpc: '2.0' as const, id, result: value });

function isRpc(value: unknown): value is Rpc {
  const message = value as Rpc | null;
  return typeof message === 'object' && message !== null && message.jsonrpc === '2.0' && typeof message.method === 'string';
}

/** The answer to one message, or null for a notification (or a client's response, which we never ask for). */
export async function handleMessage(message: unknown, ctx: ToolContext): Promise<object | null> {
  if (!isRpc(message)) {
    const id = (message as { id?: Id } | null)?.id;
    // A response from the client (we send no requests) is acknowledged without a reply
    if (typeof message === 'object' && message !== null && 'result' in message) return null;
    return error(typeof id === 'string' || typeof id === 'number' ? id : null, -32600, 'Invalid request');
  }
  if (!('id' in message) || message.id === undefined) return null;
  const id = message.id;
  const params = (typeof message.params === 'object' && message.params) || {};

  switch (message.method) {
    case 'initialize': {
      const requested = params.protocolVersion;
      const protocolVersion = (PROTOCOL_VERSIONS as readonly unknown[]).includes(requested) ? requested : PROTOCOL_VERSIONS[0];
      return result(id, {
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVER_NAME, title: SERVER_TITLE, version: SERVER_VERSION, websiteUrl: 'https://ibox.yukai.dev' },
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping':
      return result(id, {});
    case 'tools/list':
      return result(id, {
        tools: TOOLS.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations: { title, ...annotations } })),
      });
    case 'tools/call': {
      const tool = TOOLS.find((each) => each.name === params.name);
      if (!tool) return error(id, -32602, `Unknown tool: ${String(params.name)}. Tools: ${TOOLS.map((each) => each.name).join(', ')}`);
      // Bad arguments are a tool error, so the model sees what to fix (MCP 2025-11-25)
      const args = validate(tool.inputSchema, params.arguments ?? {});
      if (!args.ok) return result(id, fail(`Invalid arguments: ${args.error}`));
      try {
        return result(id, await tool.run(args.value as Record<string, unknown>, ctx));
      } catch {
        // Nothing about the call is logged; the client gets a generic answer
        return result(id, fail('The i-Box data could not be loaded right now. Try again shortly.'));
      }
    }
    default:
      return error(id, -32601, `Method not found: ${message.method}`);
  }
}
