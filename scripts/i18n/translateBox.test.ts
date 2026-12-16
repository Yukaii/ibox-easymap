import { describe, expect, test } from 'bun:test';
import type { IBoxBoxLocation } from '../../src/types';
import { expandBox, type StoredBox } from '../../src/utils/box';
import { loadPostTables } from './postTables';
import { buildNameDictionary, translateBoxAddress, translateBoxLocation, translateBoxName } from './translateBox';

// The real Chunghwa Post tables, and real names, locations and addresses from ibox-boxes.json
const tables = await loadPostTables();
const dictionary = buildNameDictionary(tables);

describe('box names', () => {
  test.each([
    ['南港玉成國小停車場ｉ郵箱', 'Nangang Yucheng Elementary School Parking Lot i-Box'],
    ['臺北永春郵局ｉ郵箱', 'Taipei Yongchun Post Office i-Box'],
    ['竹東郵局(C)ｉ郵箱', 'Zhudong Post Office (C) i-Box'],
    ['新店郵局2ｉ郵箱', 'Xindian Post Office 2 i-Box'],
    // Official road spellings, not Pinyin guesses
    ['五股中興路郵局ｉ郵箱', 'Wugu Zhongxing Rd. Post Office i-Box'],
    ['臺北開封街(B)ｉ郵箱', 'Taipei Kaifeng St. (B) i-Box'],
    ['北投光明路181號ｉ郵箱', 'Beitou No. 181, Guangming Rd. i-Box'],
    // Metro, landmarks and institutions with established English names
    ['北捷大直站ｉ郵箱', 'Taipei Metro Dazhi Station i-Box'],
    ['捷運南京復興站ｉ郵箱', 'MRT Nanjing Fuxing Station i-Box'],
    ['桃捷高鐵站ｉ郵箱', 'Taoyuan Metro HSR Station i-Box'],
    ['臺北榮民總醫院ｉ郵箱', 'Taipei Veterans General Hospital i-Box'],
    ['淡江大學商管學院ｉ郵箱', 'Tamkang University College of Business and Management i-Box'],
    // Chains keep their own English names
    ['南港全聯旗艦店ｉ郵箱', 'Nangang PX Mart Flagship Store i-Box'],
    ['木柵興隆社宅D1區ｉ郵箱', 'Muzha Xinglong Social Housing Zone D1 i-Box'],
  ])('%s', (name, english) => {
    expect(translateBoxName(name, dictionary)).toBe(english);
  });

  test('a place name is segmented as a whole, not by greedy longest match', () => {
    // 建國 is a road, but 永建國小 is 永建 + 國小; 外 belongs to 外雙溪, 厝 to 東勢厝
    expect(translateBoxName('文山永建國小停車場ｉ郵箱', dictionary)).toBe('Wenshan Yongjian Elementary School Parking Lot i-Box');
    expect(translateBoxName('士林外雙溪郵局ｉ郵箱', dictionary)).toBe('Shilin Waishuangxi Post Office i-Box');
    expect(translateBoxName('東勢厝郵局ｉ郵箱', dictionary)).toBe('Dongshicuo Post Office i-Box');
    // 站 inside a name isn't "Station": 高雄站後 is a neighbourhood
    expect(translateBoxName('高雄站後郵局(A)ｉ郵箱', dictionary)).toBe('Kaohsiung Zhanhou Post Office (A) i-Box');
    // A gate before 郵局 is the post office's name, not "West Gate Post Office"
    expect(translateBoxName('員林西門郵局ｉ郵箱', dictionary)).toBe('Yuanlin Ximen Post Office i-Box');
  });

  test('shop brands and descriptive names stay Chinese (no Pinyin guesses for brands)', () => {
    expect(translateBoxName('北投洗衣樂西安店ｉ郵箱', dictionary)).toBeNull();
    expect(translateBoxName('北海道生鮮超市路竹店ｉ郵箱', dictionary)).toBeNull();
    // Made of road names but never says what it is
    expect(translateBoxName('土城宏國學府ｉ郵箱', dictionary)).toBeNull();
    expect(translateBoxName('', dictionary)).toBeNull();
  });
});

describe('on-site locations', () => {
  test.each([
    ['大門左側', 'Left of the main entrance'],
    ['ATM自助服務區', 'ATM self-service area'],
    ['郵局騎樓', 'Post office arcade'],
    ['店內右側', 'Right side inside the store'],
    ['局內左側牆面', 'Wall on the left side inside the post office'],
    ['B1近2號出口', 'B1, near Exit 2'],
    ['鄰近出口1', 'Near Exit 1'],
    ['ATM與郵政信箱對面', 'Opposite the ATM and PO boxes'],
    ['右側入口', 'Right entrance'],
    ['全聯門口左側', 'Left of PX Mart entrance'],
    ['廟門口左側', 'Left of the temple entrance'],
    ['中山路、中正路路口', 'Junction of Zhongshan Rd. & Zhongzheng Rd.'],
    ['大門右側(派出所對面)', 'Right of the main entrance (opposite the police station)'],
  ])('%s', (location, english) => {
    expect(translateBoxLocation(location, dictionary)).toBe(english);
  });

  test('chains of positions and ambiguous phrases stay Chinese', () => {
    expect(translateBoxLocation('店內後方右側牆壁', dictionary)).toBeNull();
    expect(translateBoxLocation('近2號出口廁所前', dictionary)).toBeNull();
    expect(translateBoxLocation('詢問處右側(往出口1南港軟體園區)', dictionary)).toBeNull();
    expect(translateBoxLocation('', dictionary)).toBeNull();
  });
});

describe('addresses', () => {
  const address = (country: string, city: string, street: string) => translateBoxAddress({ country, city, address: street }, dictionary);

  test('Chunghwa Post order, smallest unit first, with the district and county', () => {
    expect(address('臺北市', '南港區', '昆陽街23號')).toBe('No. 23, Kunyang St., Nangang Dist., Taipei City');
    expect(address('臺北市', '中山區', '南京西路16號B1(近6號出口)')).toBe('B1, No. 16, Nanjing W. Rd. (near Exit 6), Zhongshan Dist., Taipei City');
    expect(address('新北市', '新莊區', '遠東路1號1F(園區公司專用)')).toBe('1F., No. 1, Yuandong Rd. (park tenants only), Xinzhuang Dist., New Taipei City');
  });

  test('number lists, ranges, buildings and zones', () => {
    expect(address('臺北市', '大安區', '忠孝東路3段150、152、154號')).toBe('Nos. 150, 152 & 154, Sec. 3, Zhongxiao E. Rd., Da’an Dist., Taipei City');
    expect(address('臺北市', '北投區', '磺港路269~271號')).toBe('Nos. 269–271, Huanggang Rd., Beitou Dist., Taipei City');
    expect(address('新北市', '林口區', '文化一路一段203號B區B4棟')).toBe('Bldg. B4, Zone B, No. 203, Sec. 1, Wenhua 1st Rd., Linkou Dist., New Taipei City');
  });

  test('rural addresses with a village and no road, and variant characters', () => {
    expect(address('臺東縣', '太麻里鄉', '金崙村323號')).toBe('No. 323, Jinlun Vil., Taimali Township, Taitung County');
    // 菓 is the post tables' 果
    expect(address('桃園市', '大園區', '菓林路99號')).toBe('No. 99, Guolin Rd., Dayuan Dist., Taoyuan City');
  });

  test('anything not understood stays Chinese', () => {
    expect(address('新竹縣', '竹北市', '光明六路東一段243~259號')).toBeNull();
    expect(address('臺北市', '文山區', '汀洲路4段88號(師大分部內)')).toBeNull();
  });
});

// Coverage over the published data, when `bun run dump-data` has put it in public/ (CI runs the
// tests before dumping, so this is skipped there; the dump step prints the same numbers).
const boxesFile = Bun.file(new URL('../../public/ibox-boxes.json', import.meta.url));
const boxes = (await boxesFile.exists()) ? ((await boxesFile.json()) as StoredBox[]).map(expandBox) : null;

test.skipIf(!boxes)('coverage over the real data', () => {
  const all = boxes!;
  const rate = (translate: (box: IBoxBoxLocation) => string | null) => all.filter((box) => translate(box)).length / all.length;
  const names = rate((box) => translateBoxName(box.ADMName, dictionary));
  const locations = rate((box) => translateBoxLocation(box.ADMLocation, dictionary));
  const addresses = rate((box) => translateBoxAddress(box, dictionary));
  console.log(`coverage: names ${(names * 100).toFixed(1)}%, locations ${(locations * 100).toFixed(1)}%, addresses ${(addresses * 100).toFixed(1)}%`);
  expect(addresses).toBeGreaterThan(0.97);
  expect(names).toBeGreaterThan(0.8);
  expect(locations).toBeGreaterThan(0.78);
});
