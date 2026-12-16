import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { expandBox } from '../../src/utils/box';
import { BOX_FIELDS, compactBoxes, serializeBoxes } from './compactBoxes';

const crawled = {
  ADMId: '1000',
  ADMName: '南港玉成國小停車場ｉ郵箱',
  ADMLocation: '停車場1號出口右側牆面',
  ADMAlias: '南港玉成國小停車場ｉ郵箱',
  country: '臺北市',
  city: '南港區',
  address: '昆陽街23號',
  Longitude: '121.592722',
  Latitude: '25.05333',
  zip: '115806',
  AllAddress: '臺北市南港區昆陽街23號',
  iBoxGeneration: 4,
  GenerationText: '四代櫃',
};

describe('compactBoxes', () => {
  test('keeps every field the app reads, in order, and drops the rest', () => {
    const [box] = compactBoxes([crawled]);
    expect(Object.keys(box)).toEqual(BOX_FIELDS.filter((field) => field !== 'AllAddress'));
    expect(box).not.toHaveProperty('ADMAlias');
    expect(box).not.toHaveProperty('GenerationText');
    expect(box.iBoxGeneration).toBe(4);
    expect(box.Longitude).toBe('121.592722');
  });

  test('leaves AllAddress out only when the app can rebuild it', () => {
    const [plain, unusual] = compactBoxes([crawled, { ...crawled, AllAddress: '臺北市南港區昆陽街23號1樓' }]);
    expect(plain).not.toHaveProperty('AllAddress');
    expect(unusual.AllAddress).toBe('臺北市南港區昆陽街23號1樓');
    const { ADMAlias, GenerationText, ...expected } = crawled;
    expect(expandBox(plain)).toEqual(expected);
    expect(expandBox(unusual).AllAddress).toBe('臺北市南港區昆陽街23號1樓');
  });

  test('drops fields the crawler adds later, and leaves missing ones out', () => {
    const [box] = compactBoxes([{ ADMId: '1', ADMName: 'x', AdmssInfo: [], extra: true }]);
    expect(box).toEqual({ ADMId: '1', ADMName: 'x' } as never);
  });

  test('serializes one box per line, and parses back to the same records', () => {
    const boxes = compactBoxes([crawled, { ...crawled, ADMId: '1001' }]);
    const text = serializeBoxes(boxes);
    expect(text.split('\n')).toHaveLength(5);
    expect(JSON.parse(text)).toEqual(boxes);
    expect(boxes.map(expandBox).map((box) => box.AllAddress)).toEqual([crawled.AllAddress, crawled.AllAddress]);
  });
});

// The real data, when dumped: every box keeps what search, the list and the detail read
const dumped = 'public/ibox-boxes.json';
describe.if(existsSync(dumped))('public/ibox-boxes.json', () => {
  test('is compact and complete', async () => {
    const boxes = (await Bun.file(dumped).json()) as Record<string, unknown>[];
    expect(boxes.length).toBeGreaterThan(1000);
    for (const box of boxes) {
      for (const key of Object.keys(box)) expect(BOX_FIELDS as readonly string[]).toContain(key);
      for (const key of ['ADMId', 'ADMName', 'country', 'city', 'Longitude', 'Latitude'] as const) expect(typeof box[key]).toBe('string');
    }
  });
});
