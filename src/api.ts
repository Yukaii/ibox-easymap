import type { BoxSize, IBoxBoxLocation } from './types';
import type { AvailabilityRequest } from './utils/availabilityPlan';
import { expandBox, type StoredBox } from './utils/box';

// Use proxy in development, configurable URL for production
// Set VITE_API_BASE_URL in GitHub secrets/variables for production deployment
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/ibox';

interface FilterMapResponse {
  ADMId: string;
  ADMName: string;
  AdmssInfo: BoxSize[] | null;
  [key: string]: unknown;
}

declare global {
  interface Window {
    /** The box data's download, started by index.html's inline script; taken once */
    __iboxBoxes?: Promise<Response | null>;
  }
}

function takeEarlyBoxes(): Promise<Response | null> {
  const early = window.__iboxBoxes ?? Promise.resolve(null);
  window.__iboxBoxes = undefined;
  return early;
}

/**
 * Fetch the static box locations dumped from the data branch (`public/ibox-boxes.json`): the
 * download index.html already started the first time, a new one on a retry.
 */
export async function fetchBoxLocations(): Promise<IBoxBoxLocation[]> {
  const response = (await takeEarlyBoxes()) ?? (await fetch('/ibox-boxes.json'));
  if (!response.ok) throw new Error(`Failed to load box locations: HTTP ${response.status}`);
  const boxes = (await response.json()) as StoredBox[];
  return boxes.map(expandBox);
}

/** `lastUpdated` (ISO 8601) from `ibox-summary.json`, copied next to the boxes by dump-data. Optional. */
export function fetchDataUpdated(): Promise<string | null> {
  return fetch('/ibox-summary.json')
    .then((response) => (response.ok ? response.json() : null))
    .then((summary: { lastUpdated?: unknown } | null) => (typeof summary?.lastUpdated === 'string' ? summary.lastUpdated : null))
    .catch(() => null);
}

async function filterMapData(body: { countryName: string; cityName: string; ADMId: string }, signal?: AbortSignal) {
  const response = await fetch(`${API_BASE}/filterMapData2`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, address: '', Req_Origin: '', Req_Referer: '' }),
    signal,
  });
  if (!response.ok) throw new Error(`filterMapData2: HTTP ${response.status}`);
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error('filterMapData2: unexpected response');
  return data as FilterMapResponse[];
}

/**
 * Live availability for one planned request (a whole district, or one box), as ADMId → sizes.
 * A district answer includes every box in it, not just the ones asked for; callers cache them
 * all. Throws on network or HTTP errors and on abort.
 */
export async function fetchAvailability(request: AvailabilityRequest, signal?: AbortSignal): Promise<Map<string, BoxSize[]>> {
  const data = await filterMapData(
    request.kind === 'district'
      ? { countryName: request.county, cityName: request.district, ADMId: '' }
      : { countryName: request.county, cityName: '', ADMId: request.id },
    signal,
  );
  const answers = new Map<string, BoxSize[]>();
  for (const box of data) if (box.ADMId && Array.isArray(box.AdmssInfo)) answers.set(box.ADMId, box.AdmssInfo);
  return answers;
}

/** Fetch availability for a single box by ADMId, or null on any failure. */
export async function fetchBoxAvailability(admId: string, countryName: string): Promise<BoxSize[] | null> {
  try {
    const answers = await fetchAvailability({ kind: 'box', county: countryName, id: admId });
    return answers.get(admId) ?? null;
  } catch (error) {
    console.error('Error fetching box availability:', error);
    return null;
  }
}
