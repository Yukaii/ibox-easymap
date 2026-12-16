/**
 * Pure checks for the crawled box locations (crawler.ts). Dependency-free so it can be unit-tested.
 */

/** Bounding box for every place Chunghwa Post has lockers: Taiwan, Penghu, Kinmen, Matsu, Green Island, Orchid Island. */
export const TAIWAN_BOUNDS = { minLng: 118, maxLng: 123, minLat: 21, maxLat: 27 } as const;

/** Refuse to publish if the box count shrinks by more than this fraction versus the published file. */
export const MAX_SHRINK = 0.2;

export interface Coordinates {
  Longitude: string;
  Latitude: string;
}

export function isInTaiwan(lng: number, lat: number): boolean {
  const b = TAIWAN_BOUNDS;
  return lng >= b.minLng && lng <= b.maxLng && lat >= b.minLat && lat <= b.maxLat;
}

const parse = (box: Coordinates) => [Number.parseFloat(box.Longitude), Number.parseFloat(box.Latitude)] as const;

/**
 * Some source records have Latitude and Longitude swapped (e.g. Longitude "24.13", Latitude "120.65").
 * Returns the box with them swapped back when that puts it in Taiwan; otherwise returns it unchanged.
 */
export function fixSwappedCoordinates<T extends Coordinates>(box: T): { box: T; swapped: boolean } {
  const [lng, lat] = parse(box);
  if (isInTaiwan(lng, lat) || !isInTaiwan(lat, lng)) return { box, swapped: false };
  return { box: { ...box, Longitude: box.Latitude, Latitude: box.Longitude }, swapped: true };
}

/**
 * Problems that should stop the crawl from being published: no data, a big drop versus the
 * previously published count, or any box outside Taiwan (after swaps were fixed).
 */
export function validateBoxes(
  boxes: readonly (Coordinates & { ADMId: string; ADMName: string })[],
  previousCount: number | null,
): string[] {
  const errors: string[] = [];
  if (boxes.length === 0) errors.push('No boxes were crawled.');
  if (previousCount && boxes.length < previousCount * (1 - MAX_SHRINK)) {
    errors.push(
      `Box count dropped from ${previousCount} to ${boxes.length} (more than ${MAX_SHRINK * 100}%); refusing to overwrite.`,
    );
  }
  for (const box of boxes) {
    const [lng, lat] = parse(box);
    if (!isInTaiwan(lng, lat)) {
      errors.push(`${box.ADMId} ${box.ADMName}: coordinates (${box.Longitude}, ${box.Latitude}) are outside Taiwan.`);
    }
  }
  return errors;
}
