import { expect, test } from 'bun:test';
import { toJapaneseKanji } from '../../src/i18n/jpKanji';
import { buildTables, parseNumber, translateLocation } from './translateLocation';
import { romanize, translateVillage } from './translateNames';

// A small table in the post tables' format (Adapted from taipei-trash's tests)
const tables = buildTables(
  [
    ['中山北路一段', 'Sec. 1, Zhongshan N. Rd.'],
    ['中山北路二段', 'Sec. 2, Zhongshan N. Rd.'],
    ['天母西路', 'Tianmu W. Rd.'],
    ['天玉街', 'Tianyu St.'],
    ['民權路', 'Minquan Rd.'],
    ['大同路二段', 'Sec. 2, Datong Rd.'],
    ['果林路', 'Guolin Rd.'],
    ['大同路', 'Datong Rd.'],
  ],
  [
    { zh: '臺北市士林區', en: 'Shilin Dist., Taipei City' },
    { zh: '桃園市中壢區', en: 'Zhongli Dist., Taoyuan City' },
  ],
);

test('addresses follow Chunghwa Post order, smallest unit first', () => {
  expect(translateLocation('臺北市士林區中山北路7段42號前', tables).en).toBe('In front of No. 42, Sec. 7, Zhongshan N. Rd.');
  expect(translateLocation('天玉街38巷18弄6號對面', tables).en).toBe('Opposite No. 6, Aly. 18, Ln. 38, Tianyu St.');
  expect(translateLocation('中山北路二段168巷口', tables).en).toBe('At the entrance of Ln. 168, Sec. 2, Zhongshan N. Rd.');
  expect(translateLocation('桃園市中壢區民權路10號', tables).en).toBe('No. 10, Minquan Rd.');
});

test('floors, basements, buildings and zones', () => {
  expect(translateLocation('民權路10號1樓', tables).en).toBe('1F., No. 10, Minquan Rd.');
  expect(translateLocation('民權路10號B1', tables).en).toBe('B1, No. 10, Minquan Rd.');
  expect(translateLocation('民權路10號1F之1', tables).en).toBe('1F.-1, No. 10, Minquan Rd.');
  expect(translateLocation('民權路3-2號H棟1樓', tables).en).toBe('1F., Bldg. H, No. 3-2, Minquan Rd.');
  expect(translateLocation('民權路439號北棟1樓', tables).en).toBe('1F., North Bldg., No. 439, Minquan Rd.');
});

test('house number lists and ranges', () => {
  expect(translateLocation('民權路148、150號', tables).en).toBe('Nos. 148 & 150, Minquan Rd.');
  expect(translateLocation('民權路135.137號', tables).en).toBe('Nos. 135 & 137, Minquan Rd.');
  expect(translateLocation('民權路27-1號及27-2號', tables).en).toBe('Nos. 27-1 & 27-2, Minquan Rd.');
  expect(translateLocation('民權路269~271號', tables).en).toBe('Nos. 269–271, Minquan Rd.');
  expect(translateLocation('民權路34至38號', tables).en).toBe('Nos. 34–38, Minquan Rd.');
});

test('a village and neighbourhood before the road, or instead of one', () => {
  expect(translateLocation('大同里大同路二段182號', tables).en).toBe('No. 182, Sec. 2, Datong Rd., Datong Vil.');
  expect(translateLocation('東山里2鄰民權路5號', tables).en).toBe('No. 5, Minquan Rd., Neighborhood 2, Dongshan Vil.');
  expect(translateLocation('東山村323號', tables).en).toBe('No. 323, Dongshan Vil.');
});

test('variant characters and bopomofo typed for 一', () => {
  expect(translateLocation('菓林路99號', tables).en).toBe('No. 99, Guolin Rd.');
  expect(translateLocation('中山北路ㄧ段5號', tables).en).toBe('No. 5, Sec. 1, Zhongshan N. Rd.');
});

test('junctions and corners', () => {
  expect(translateLocation('天母西路與民權路口', tables).en).toBe('Junction of Tianmu W. Rd. & Minquan Rd.');
  expect(translateLocation('天母西路及民權路轉角處', tables).en).toBe('Corner of Tianmu W. Rd. & Minquan Rd.');
});

test('notes are translated when the caller can, else kept in Chinese', () => {
  expect(translateLocation('民權路10號(社區專用)', tables).en).toBe('No. 10, Minquan Rd. (社區專用)');
  expect(translateLocation('民權路10號(社區專用)', tables, { note: () => 'residents only' }).en).toBe('No. 10, Minquan Rd. (residents only)');
});

test('anything not fully understood stays Chinese', () => {
  expect(translateLocation('國立中央大學內', tables).en).toBeNull();
  expect(translateLocation('天母西路48號財福大樓', tables).en).toBeNull();
});

test('Chinese numerals, villages and Pinyin', () => {
  expect(parseNumber('七')).toBe(7);
  expect(parseNumber('十二')).toBe(12);
  expect(parseNumber('二十')).toBe(20);
  expect(translateVillage('東山里', tables)?.en).toBe('Dongshan Vil.');
  expect(romanize('長安')).toBe("Chang'an");
});

test('Japanese kanji forms', () => {
  expect(toJapaneseKanji('臺北市士林區天母西路87號前')).toBe('台北市士林区天母西路87号前');
});
