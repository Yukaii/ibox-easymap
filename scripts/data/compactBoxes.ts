/**
 * The box file the app downloads at startup, cut down to what it reads. The data branch keeps the
 * crawler's full records; `dump-data` writes this compact copy to public/ (scripts/data/compact-boxes.ts).
 */
import type { IBoxBoxLocation } from '../../src/types';
import { fullAddress, type StoredBox } from '../../src/utils/box';

/**
 * Every field of `IBoxBoxLocation`, in the source's order. Fields not listed (ADMAlias, always the
 * same as ADMName; GenerationText, which iBoxGeneration already says) are dropped, and AllAddress
 * when it's just county + district + address (the app's `expandBox` puts it back). Adding a field
 * to `IBoxBoxLocation` without listing it here is a type error, so nothing the app reads goes missing.
 */
export const BOX_FIELDS = [
  'ADMId',
  'ADMName',
  'ADMLocation',
  'country',
  'city',
  'address',
  'Longitude',
  'Latitude',
  'zip',
  'AllAddress',
  'iBoxGeneration',
] as const satisfies readonly (keyof IBoxBoxLocation)[];

type Unlisted = Exclude<keyof IBoxBoxLocation, (typeof BOX_FIELDS)[number]>;
const everyFieldListed: [Unlisted] extends [never] ? true : Unlisted = true;
void everyFieldListed;

/** The listed fields of each record, in that order; absent fields stay absent. */
export function compactBoxes(records: readonly Record<string, unknown>[]): StoredBox[] {
  return records.map((record) => {
    const box: Record<string, unknown> = {};
    for (const field of BOX_FIELDS) if (record[field] !== undefined) box[field] = record[field];
    if (box.AllAddress === fullAddress(box as StoredBox)) delete box.AllAddress;
    return box as unknown as StoredBox;
  });
}

/** One line per box: small, still diffable and greppable */
export function serializeBoxes(boxes: readonly StoredBox[]): string {
  return `[\n${boxes.map((box) => JSON.stringify(box)).join(',\n')}\n]\n`;
}
