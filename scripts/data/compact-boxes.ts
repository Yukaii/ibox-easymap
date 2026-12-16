/**
 * Rewrites the dumped box file (public/ibox-boxes.json) with only the fields the app reads, one box
 * per line (scripts/data/compactBoxes.ts). Run by scripts/dump-data.sh right after the copy.
 *
 *   bun run scripts/data/compact-boxes.ts [boxes.json]
 */
import { compactBoxes, serializeBoxes } from './compactBoxes';

const [file = 'public/ibox-boxes.json'] = process.argv.slice(2);
const before = Bun.file(file).size;
const records = (await Bun.file(file).json()) as Record<string, unknown>[];
await Bun.write(file, serializeBoxes(compactBoxes(records)));
const after = Bun.file(file).size;
console.log(`compact-boxes: ${records.length} boxes, ${Math.round(before / 1024)} KB → ${Math.round(after / 1024)} KB`);
