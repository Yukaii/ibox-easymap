/**
 * Writes public/i18n/boxes.en.json: English for each box's name, on-site location and address, and
 * for the counties and districts, from Chunghwa Post's official road and district tables plus rules
 * (scripts/i18n/translateBox.ts). Anything not fully understood is left out, so the app shows the
 * Chinese. Run by scripts/dump-data.sh after public/ibox-boxes.json is in place.
 *
 *   bun run scripts/data/translate-boxes.ts [boxes.json] [out.json]
 */
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { BoxTranslations } from '../../src/i18n/boxTranslations';
import { expandBox, type StoredBox } from '../../src/utils/box';
import { loadPostTables } from '../i18n/postTables';
import { buildNameDictionary, translateBoxAddress, translateBoxLocation, translateBoxName } from '../i18n/translateBox';

const [input = 'public/ibox-boxes.json', output = 'public/i18n/boxes.en.json'] = process.argv.slice(2);

const boxes = ((await Bun.file(input).json()) as StoredBox[]).map(expandBox);
const tables = await loadPostTables();
const dictionary = buildNameDictionary(tables);

const out: BoxTranslations = { counties: {}, districts: {}, boxes: {} };
const counts = { name: 0, location: 0, address: 0 };

for (const box of boxes) {
  const county = tables.counties.get(box.country);
  if (county) out.counties[box.country] = county;
  const district = tables.districts.get(box.country + box.city);
  if (district) out.districts[box.country + box.city] = district;

  const entry: BoxTranslations['boxes'][string] = {};
  const name = translateBoxName(box.ADMName, dictionary);
  if (name) entry.name = name;
  const location = translateBoxLocation(box.ADMLocation, dictionary);
  if (location) entry.location = location;
  const address = translateBoxAddress(box, dictionary);
  if (address) entry.address = address;
  for (const key of ['name', 'location', 'address'] as const) if (entry[key]) counts[key]++;
  if (Object.keys(entry).length) out.boxes[box.ADMId] = entry;
}

await mkdir(dirname(output), { recursive: true });
await Bun.write(output, JSON.stringify(out));

const percent = (n: number) => `${n}/${boxes.length} (${((100 * n) / Math.max(1, boxes.length)).toFixed(1)}%)`;
console.log(
  `translate-boxes: names ${percent(counts.name)}, locations ${percent(counts.location)}, addresses ${percent(counts.address)}, ` +
    `counties ${Object.keys(out.counties).length}, districts ${Object.keys(out.districts).length} → ${output}`,
);
