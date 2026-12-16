import type { BoxSize, IBoxBoxLocation } from '../types';

/**
 * How to ask the upstream for several boxes' availability with as few, as small requests as
 * possible. `filterMapData2` by county + district returns every box in that district with its
 * live `AdmssInfo` (臺北市信義區: 24 boxes, ~14 KB, one request), and by ADMId returns one box
 * (~0.6 KB). So: one district request where we need two or more of its boxes, a single-box
 * request where we need only one.
 */
export type AvailabilityRequest =
  | { kind: 'district'; county: string; district: string; ids: string[] }
  | { kind: 'box'; county: string; id: string };

type Locatable = Pick<IBoxBoxLocation, 'ADMId' | 'country' | 'city'>;

/** Requests covering every given box once, in the order their districts first appear. */
export function planRequests(boxes: readonly Locatable[]): AvailabilityRequest[] {
  const groups = new Map<string, { county: string; district: string; ids: string[] }>();
  for (const box of boxes) {
    const key = `${box.country}\u0000${box.city}`;
    const group = groups.get(key) ?? { county: box.country, district: box.city, ids: [] };
    if (!group.ids.includes(box.ADMId)) group.ids.push(box.ADMId);
    groups.set(key, group);
  }
  // Without a district, a "district" request would return the whole county: ask box by box
  return [...groups.values()].flatMap((group): AvailabilityRequest[] =>
    group.ids.length >= 2 && group.district
      ? [{ kind: 'district', ...group }]
      : group.ids.map((id) => ({ kind: 'box', county: group.county, id })),
  );
}

/** The box ids a request answers for. */
export const requestIds = (request: AvailabilityRequest) => (request.kind === 'box' ? [request.id] : request.ids);

/**
 * Runs `tasks` with at most `limit` in flight, in order, and settles every one (a failure
 * doesn't stop the rest). Tasks not yet started when `signal` aborts are skipped as rejected.
 */
export async function runLimited<T>(
  tasks: readonly (() => Promise<T>)[],
  limit: number,
  signal?: AbortSignal,
): Promise<PromiseSettledResult<T>[]> {
  const results: PromiseSettledResult<T>[] = new Array(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const index = next++;
      if (signal?.aborted) {
        results[index] = { status: 'rejected', reason: signal.reason };
        continue;
      }
      results[index] = await tasks[index]().then(
        (value): PromiseSettledResult<T> => ({ status: 'fulfilled', value }),
        (reason): PromiseSettledResult<T> => ({ status: 'rejected', reason }),
      );
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, tasks.length)) }, worker));
  return results;
}

/**
 * `filterMapData2`'s JSON body for a planned request: county + district, or county + one ADMId.
 * Never the county alone, which answers with every box in the county: shared by the app and the
 * MCP Worker so neither can send one.
 */
export function requestBody(request: AvailabilityRequest) {
  const blank = { address: '', Req_Origin: '', Req_Referer: '' };
  if (request.kind === 'district') {
    if (!request.county || !request.district) throw new Error('filterMapData2: a district request needs a county and a district');
    return { countryName: request.county, cityName: request.district, ADMId: '', ...blank };
  }
  if (!request.county || !request.id) throw new Error('filterMapData2: a box request needs a county and an ADMId');
  return { countryName: request.county, cityName: '', ADMId: request.id, ...blank };
}

/** ADMId → sizes from a `filterMapData2` answer; boxes without a sizes list are left out. Throws on a non-array. */
export function parseAnswers(data: unknown): Map<string, BoxSize[]> {
  if (!Array.isArray(data)) throw new Error('filterMapData2: unexpected response');
  const answers = new Map<string, BoxSize[]>();
  for (const box of data as { ADMId?: unknown; AdmssInfo?: unknown }[]) {
    if (typeof box?.ADMId === 'string' && box.ADMId && Array.isArray(box.AdmssInfo)) answers.set(box.ADMId, box.AdmssInfo as BoxSize[]);
  }
  return answers;
}
