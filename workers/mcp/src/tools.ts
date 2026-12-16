import type { IBoxBoxLocation } from '../../../src/types';
import { type LngLat, nearestFirst } from '../../../src/utils/geo';
import { appleDirectionsUrl, googleDirectionsUrl } from '../../../src/utils/links';
import { positionOf } from '../../../src/utils/box';
import { areaLabel } from '../../../src/utils/search';
import { sizeKey } from '../../../src/utils/boxSize';
import { availabilityFor, freeFirst, NEED_REFERENCE, SIZE_NEEDS, type SizeNeed } from '../../../src/utils/sizeNeed';
import { en } from '../../../src/i18n/messages/en';
import { zhTW } from '../../../src/i18n/messages/zh-TW';
import type { Dataset } from './data';
import { areaUrl } from './links';
import { type LiveAnswer, type LiveDeps, liveAvailability } from './live';
import { type BoxResult, boxResult, geocode, nearestBoxes, searchPlace, sizeCatalogue, sizeRows } from './query';
import type { JsonSchema } from './schema';

export interface ToolContext {
  data: () => Promise<Dataset>;
  live: () => LiveDeps;
}

export interface ToolResult {
  content: { type: 'text'; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

export interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: JsonSchema;
  annotations: Record<string, boolean>;
  run: (args: Record<string, unknown>, ctx: ToolContext) => Promise<ToolResult>;
}

export const ok = (text: string, structuredContent: Record<string, unknown>): ToolResult => ({ content: [{ type: 'text', text }], structuredContent });
export const fail = (text: string): ToolResult => ({ isError: true, content: [{ type: 'text', text }] });

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const live = { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: true };

/** Live lookups a find_nearby_iboxes call may make for a size, like the app's list (8 nearest). */
export const NEARBY_LIVE_MAX = 8;
export const AVAILABILITY_MAX_IDS = 10;

const ID_PATTERN = '^[0-9A-Za-z_-]{1,16}$';
const idSchema: JsonSchema = { type: 'string', pattern: ID_PATTERN, description: 'Box ADMId, e.g. "1000"' };
const sizeSchema: JsonSchema = {
  type: 'string',
  enum: SIZE_NEEDS,
  description: 'Smallest compartment the parcel needs: small 小箱 14×17×47 cm, medium 中箱 34×17×47, large 大箱 34×27×47, xlarge 特大箱 34×31×47. Bigger compartments count too.',
};
const latSchema: JsonSchema = { type: 'number', minimum: 21, maximum: 27, description: 'WGS84 latitude' };
const lngSchema: JsonSchema = { type: 'number', minimum: 118, maximum: 123, description: 'WGS84 longitude' };

// ── Text ─────────────────────────────────────────────────────────────────────

const distanceText = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} km`);
const needLabel = (need: SizeNeed) => {
  const key = sizeKey(NEED_REFERENCE[need]) as keyof typeof zhTW.sizes;
  return `${zhTW.sizes[key]}/${en.sizes[key]} or bigger`;
};

/** One compact line per box: id, name (English), address, on-site spot, distance, link. */
export function boxLine(box: BoxResult, extra?: string): string {
  const name = box.nameEn ? `${box.name} (${box.nameEn})` : box.name;
  const parts = [box.address, box.location, box.distanceM === undefined ? undefined : distanceText(box.distanceM), extra].filter(Boolean);
  return `- [${box.id}] ${name} · ${parts.join(' · ')} · ${box.url}`;
}

const timeText = (at: number) =>
  new Date(at).toLocaleTimeString('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit' });

function liveSummary(answer: LiveAnswer, need?: SizeNeed): { fields: Record<string, unknown>; text: string } {
  if (!answer.ok) return { fields: { liveError: answer.error }, text: `live: ${answer.error}` };
  const fits = need ? availabilityFor(answer.sizes, need) : undefined;
  const sizes = sizeRows(answer.sizes);
  const sizeText = sizes.map((s) => `${s.name}/${s.nameEn} ${s.free}/${s.total}`).join(', ') || 'no compartments reported';
  const asOf = new Date(answer.fetchedAt).toISOString();
  return {
    fields: { asOf, ...(fits ? { fits } : {}), sizes },
    text: `${fits ? `${fits.free}/${fits.total} free for ${need} · ` : ''}free/total: ${sizeText} (as of ${timeText(answer.fetchedAt)} Taipei)`,
  };
}

// ── Tools ────────────────────────────────────────────────────────────────────

const findNearby: Tool = {
  name: 'find_nearby_iboxes',
  title: 'Find i-Box parcel lockers near a place',
  description:
    'Nearest Chunghwa Post ｉ郵箱 (i-Box) parcel lockers in Taiwan, nearest first, with distance and links. Give lat+lng, or `place`: a Taiwan address, road, district, county or box name in Chinese or English (matched against the locker data; no geocoder, so landmarks may not resolve). With `size`, also checks live free compartments for the nearest 8 and lists boxes with room first.',
  inputSchema: {
    type: 'object',
    properties: {
      lat: latSchema,
      lng: lngSchema,
      place: { type: 'string', minLength: 1, maxLength: 120, description: 'e.g. "台北市大安區忠孝東路四段", "Xinyi District, Taipei"' },
      limit: { type: 'integer', minimum: 1, maximum: 20, default: 5 },
      size: sizeSchema,
    },
    additionalProperties: false,
  },
  annotations: { ...live },
  async run(args, ctx) {
    const { lat, lng, place, limit, size } = args as { lat?: number; lng?: number; place?: string; limit: number; size?: SizeNeed };
    if ((lat === undefined) !== (lng === undefined)) return fail('Give both lat and lng, or a place instead.');
    if (lat === undefined && !place) return fail('Give lat and lng, or a place (a Taiwan address, road, district or county).');
    const data = await ctx.data();

    let origin: LngLat;
    let originInfo: Record<string, unknown>;
    let header: string;
    if (lat !== undefined && lng !== undefined) {
      origin = [lng, lat];
      originInfo = { lat, lng, from: 'coordinates' };
      header = `Nearest i-Box lockers to ${lat},${lng}`;
    } else {
      const found = geocode(data, place!);
      if (found.kind === 'not-found') {
        return fail(`Could not place "${place}" from the locker data (it knows Taiwan counties, districts, roads and locker names, not landmarks). Pass lat and lng, or name a road or district.`);
      }
      if (found.kind === 'ambiguous') {
        const candidates = found.candidates.map(({ area, count }) => ({ county: area.county, district: area.district, boxes: count, url: areaUrl(area.county, area.district) }));
        const lines = candidates.map((c) => `- ${c.county}${c.district ?? ''}: ${c.boxes} locker(s)`);
        return ok(`"${place}" matches several areas (${found.label}). Ask which one, or retry with a district or road:\n${lines.join('\n')}`, {
          origin: null,
          ambiguous: true,
          candidates,
          boxes: [],
        });
      }
      origin = found.position;
      originInfo = { lat: Math.round(origin[1] * 1e6) / 1e6, lng: Math.round(origin[0] * 1e6) / 1e6, from: 'place', matched: found.label, precision: found.precision };
      header = `Nearest i-Box lockers to ${found.label} (approximate centre of ${found.count} matching locker(s)${found.broadened ? '; part of the address was dropped to find it' : ''})`;
    }

    let boxes = nearestBoxes(data, origin, limit).map(({ item, meters }) => ({ box: item, result: boxResult(item, data, meters) }));
    if (!size) {
      return ok(`${header}:\n${boxes.map(({ result }) => boxLine(result)).join('\n')}`, { origin: originInfo, boxes: boxes.map(({ result }) => result) });
    }

    const checked = boxes.slice(0, NEARBY_LIVE_MAX);
    const answers = await liveAvailability(checked.map(({ box }) => box), ctx.live());
    const byId = new Map(answers.map((answer) => [answer.id, answer]));
    const fitsOf = (id: string) => {
      const answer = byId.get(id);
      return answer?.ok ? availabilityFor(answer.sizes, size).free : undefined;
    };
    boxes = [...freeFirst(checked, ({ box }) => fitsOf(box.ADMId)), ...boxes.slice(NEARBY_LIVE_MAX)];
    const results = boxes.map(({ box, result }) => {
      const answer = byId.get(box.ADMId);
      if (!answer) return { result, text: 'live: not checked' };
      if (!answer.ok) return { result: { ...result, liveError: answer.error }, text: `live: ${answer.error}` };
      const fits = availabilityFor(answer.sizes, size);
      return { result: { ...result, fits, asOf: new Date(answer.fetchedAt).toISOString() }, text: `${fits.free}/${fits.total} free` };
    });
    const free = results.filter(({ result }) => ((result as { fits?: { free: number } }).fits?.free ?? 0) > 0).length;
    return ok(
      `${header}, for ${needLabel(size)} (${free} of ${checked.length} checked have room; free/total of compartments that fit):\n${results.map(({ result, text }) => boxLine(result, text)).join('\n')}`,
      { origin: originInfo, size, boxes: results.map(({ result }) => result) },
    );
  },
};

const search: Tool = {
  name: 'search_iboxes',
  title: 'Search i-Box parcel lockers',
  description:
    'Search Taiwan ｉ郵箱 (i-Box) lockers by name, address, road, district or county, in Traditional Chinese or English (台/臺 and full-width folded). County and district names filter; other words must all appear. Falls back to dropping the house number, 弄 and 巷 when nothing matches. With lat+lng, results are nearest first.',
  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', minLength: 1, maxLength: 100, description: 'e.g. "信義區 松仁路", "Banqiao", "南港高工"' },
      limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
      lat: latSchema,
      lng: lngSchema,
    },
    required: ['query'],
    additionalProperties: false,
  },
  annotations: { ...readOnly },
  async run(args, ctx) {
    const { query, limit, lat, lng } = args as { query: string; limit: number; lat?: number; lng?: number };
    if ((lat === undefined) !== (lng === undefined)) return fail('Give both lat and lng to sort by distance, or neither.');
    const data = await ctx.data();
    const match = searchPlace(data, query);
    const ranked =
      lat !== undefined && lng !== undefined
        ? nearestFirst(match.boxes, [lng, lat], positionOf).map(({ item, meters }) => boxResult(item, data, meters))
        : match.boxes.map((box) => boxResult(box, data));
    const boxes = ranked.slice(0, limit);
    const areas = match.areas.map((area) => ({ ...area, url: areaUrl(area.county, area.district) }));
    const notes: string[] = [];
    if (match.broadened && match.boxes.length > 0) notes.push(match.searched ? `No exact match; searched "${match.searched}" instead.` : `No exact match; showing all of ${match.areas.map(areaLabel).join('/')}.`);
    if (areas.length > 0 && areas.length <= 3) notes.push(`Area page(s): ${areas.map((a) => a.url).filter(Boolean).join(' ')}`);
    const header = match.boxes.length === 0 ? `No i-Box matches "${query}".` : `${match.boxes.length} i-Box match(es) for "${query}"${boxes.length < match.boxes.length ? `, showing ${boxes.length}` : ''}.`;
    return ok([header, ...notes, ...boxes.map((box) => boxLine(box))].join('\n'), {
      query,
      areas,
      searched: match.searched,
      broadened: match.broadened,
      total: match.boxes.length,
      boxes,
    });
  },
};

const getBox: Tool = {
  name: 'get_ibox',
  title: 'Get one i-Box locker',
  description:
    'Details of one ｉ郵箱 by ADMId: name, address, on-site location, coordinates, cabinet generation, directions links, the static page and the app link, and the compartment size catalogue. Which sizes this box has and how many are free: get_ibox_availability.',
  inputSchema: { type: 'object', properties: { id: idSchema }, required: ['id'], additionalProperties: false },
  annotations: { ...readOnly },
  async run(args, ctx) {
    const { id } = args as { id: string };
    const data = await ctx.data();
    const box = data.byId.get(id);
    if (!box) return fail(`No i-Box with id "${id}". Ids come from find_nearby_iboxes or search_iboxes.`);
    const result = boxResult(box, data);
    const position = positionOf(box);
    const directions = position ? { google: googleDirectionsUrl(position), apple: appleDirectionsUrl(position, box.ADMName) } : undefined;
    const sizes = sizeCatalogue();
    const lines = [
      `[${result.id}] ${result.name}${result.nameEn ? ` (${result.nameEn})` : ''}`,
      `Address: ${result.address}${result.addressEn ? ` (${result.addressEn})` : ''}`,
      ...(result.location ? [`On site: ${result.location}${result.locationEn ? ` (${result.locationEn})` : ''}`] : []),
      `Position: ${result.lat},${result.lng}${result.generation ? ` · generation ${result.generation} cabinet` : ''}`,
      `Page: ${result.url}`,
      `Live availability in the app: ${result.appUrl}`,
      ...(directions ? [`Directions: ${directions.google}`] : []),
      `Compartment sizes in the network (W×H×D cm; this box has some of them, see get_ibox_availability): ${sizes.map((s) => `${s.name}/${s.nameEn} ${s.cm}`).join(', ')}`,
      'Opening hours are not published in the data; many lockers are indoors and follow the building’s hours.',
    ];
    return ok(lines.join('\n'), { box: result, ...(directions ? { directions } : {}), sizeCatalogue: sizes, dataUpdated: data.updated });
  },
};

const getAvailability: Tool = {
  name: 'get_ibox_availability',
  title: 'Live free compartments at i-Box lockers',
  description: `Live free/total compartments per size from Chunghwa Post, for one box (\`id\`) or up to ${AVAILABILITY_MAX_IDS} (\`ids\`). Answers are cached 60 s and rate-limited per client to protect the service: don't poll. With \`size\`, also totals the compartments a parcel of that size fits.`,
  inputSchema: {
    type: 'object',
    properties: {
      id: idSchema,
      ids: { type: 'array', items: idSchema, minItems: 1, maxItems: AVAILABILITY_MAX_IDS },
      size: sizeSchema,
    },
    additionalProperties: false,
  },
  annotations: { ...live },
  async run(args, ctx) {
    const { id, ids, size } = args as { id?: string; ids?: string[]; size?: SizeNeed };
    const wanted = [...new Set([...(id ? [id] : []), ...(ids ?? [])])];
    if (wanted.length === 0) return fail('Give `id` (one ADMId) or `ids` (up to 10).');
    if (wanted.length > AVAILABILITY_MAX_IDS) return fail(`At most ${AVAILABILITY_MAX_IDS} boxes per call.`);
    const data = await ctx.data();
    const known: IBoxBoxLocation[] = [];
    const unknown: string[] = [];
    for (const each of wanted) {
      const box = data.byId.get(each);
      if (box) known.push(box);
      else unknown.push(each);
    }
    const answers = known.length > 0 ? await liveAvailability(known, ctx.live()) : [];
    const boxes = known.map((box, index) => {
      const result = boxResult(box, data);
      const { fields, text } = liveSummary(answers[index], size);
      return { result: { id: result.id, name: result.name, ...(result.nameEn ? { nameEn: result.nameEn } : {}), url: result.url, appUrl: result.appUrl, ...fields }, text };
    });
    const lines = boxes.map(({ result, text }) => `- [${result.id}] ${result.name} · ${text} · ${result.appUrl}`);
    for (const each of unknown) lines.push(`- [${each}] no such i-Box id`);
    const allFailed = answers.length > 0 && answers.every((answer) => !answer.ok);
    const result = ok(`Live availability${size ? ` (fits = ${needLabel(size)})` : ''}:\n${lines.join('\n')}`, {
      ...(size ? { size } : {}),
      boxes: boxes.map(({ result }) => result),
      ...(unknown.length > 0 ? { unknownIds: unknown } : {}),
    });
    return known.length === 0 || allFailed ? { ...result, isError: true } : result;
  },
};

export const TOOLS: readonly Tool[] = [findNearby, search, getBox, getAvailability];
