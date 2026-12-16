/**
 * English for ｉ郵箱 box names (南港玉成國小停車場ｉ郵箱 → Nangang Yucheng Elementary School Parking
 * Lot i-Box) and their on-site locations (大門左側 → Left of the main entrance).
 *
 * Rule-based only, never machine translation: a name is split into known parts (official road and
 * district spellings from Chunghwa Post's tables, a glossary of place types such as 國小 and 公園,
 * known brands and landmarks). Pinyin is used only for a short proper name directly before a place
 * type (玉成國小 → Yucheng Elementary School), where it can only be a name. Anything else, such as
 * shop names or descriptions, leaves the whole name in Chinese.
 */
import { normalise, parseNumber, type PostTables, translateLocation } from './translateLocation';
import { bareRoadName, placeName } from './translateNames';

interface Entry {
  en: string;
  /** A place type: a short unknown proper name may come right before it (玉成 + 國小). */
  head?: boolean;
  /** A common noun (place or shop type), not a name: lower case with "the" inside a location. */
  generic?: boolean;
  /** type: glossary (place types, brands, landmarks); region: county or district; road: road name. */
  source: 'type' | 'region' | 'road';
}

/**
 * Place types and other words in box names. `*` marks a head: a place type a proper name can come
 * right before (玉成國小). Shop types (超市, 店, 洗衣店) aren't heads: what comes before them is a
 * brand, which Pinyin would garble (北海道生鮮超市 isn't "Beihai Daoshengxian"); `+` marks them as
 * common nouns all the same, written in lower case inside a location (藥局停車場 → the pharmacy parking lot).
 */
const GLOSSARY_SOURCE: Record<string, string> = {
  // Post offices
  '郵局*': 'Post Office', '郵務大樓*': 'Postal Building', '郵務中心*': 'Postal Center', '郵務股': 'Postal Section',
  '代辦所*': 'Postal Agency', '取件': 'Pickup', '自助郵局*': 'Self-service Post Office', '郵政*': 'Post', 總公司: 'Headquarters',
  // Schools
  '國小*': 'Elementary School', '國民小學*': 'Elementary School', '國中*': 'Junior High School', '國民中學*': 'Junior High School',
  '高中*': 'Senior High School', '中學*': 'High School', '高工*': 'Industrial Vocational High School', '高商*': 'Commercial Vocational High School',
  '工商*': 'Vocational High School', '高農*': 'Agricultural Vocational High School', '大學*': 'University', '科大*': 'University of Science and Technology',
  '科技大學*': 'University of Science and Technology', '學院*': 'College', '管理學院*': 'College of Management', '商管學院*': 'College of Business and Management',
  '校區*': 'Campus', '分部*': 'Branch Campus', '學生宿舍*': 'Student Dormitory', '宿舍*': 'Dormitory', '學餐*': 'Student Cafeteria', '幼兒園*': 'Kindergarten',
  '圖書館*': 'Library', '智慧圖書館*': 'Smart Library', '分館*': 'Branch', '長青大學*': 'Senior Citizens University', 國立: 'National', 市立: 'Municipal', 私立: 'Private',
  // Public places
  '公園*': 'Park', '歷史公園*': 'Historical Park', '主題公園*': 'Theme Park', '停車場*': 'Parking Lot', '立體停車場*': 'Parking Garage', '市場*': 'Market',
  '公有市場*': 'Public Market', '夜市*': 'Night Market', '商場*': 'Mall', '地下街*': 'Underground Mall', '游泳池*': 'Swimming Pool', '體育館*': 'Gymnasium',
  '運動中心*': 'Sports Center', '國民運動中心*': 'Sports Center', '網球中心*': 'Tennis Center', '活動中心*': 'Activity Center', '市民活動中心*': 'Civic Activity Center',
  '區民活動中心*': 'Civic Activity Center', '里民活動中心*': 'Village Activity Center', '社區活動中心*': 'Community Activity Center', '社區中心*': 'Community Center',
  '服務中心*': 'Service Center', '文化中心*': 'Cultural Center', '中心*': 'Center', '區公所*': 'District Office', '鄉公所*': 'Township Office', '鎮公所*': 'Township Office',
  '市公所*': 'City Office', '公所*': 'Township Office', '市政府*': 'City Government', '縣政府*': 'County Government', '戶政事務所*': 'Household Registration Office',
  '辦公處*': 'Office', '辦公室*': 'Office', '里*': 'Vil.', '村*': 'Vil.', '醫院*': 'Hospital', '總醫院*': 'General Hospital', '紀念醫院*': 'Memorial Hospital', '診所*': 'Clinic',
  '衛生所*': 'Health Center', '火車站*': 'Railway Station', '車站*': 'Station', '站*': 'Station', '高鐵站*': 'HSR Station', '轉運站*': 'Bus Station', '客運站*': 'Bus Station',
  '機場*': 'Airport', '碼頭*': 'Pier', '宮*': 'Temple', '廟*': 'Temple', '寺*': 'Temple', '祖師廟*': 'Zushi Temple', '福德宮*': 'Fude Temple', '天后宮*': 'Tianhou Temple',
  '媽祖廟*': 'Mazu Temple', '教會*': 'Church', '教堂*': 'Church', '抽水站*': 'Pumping Station', '派出所*': 'Police Station', '消防隊*': 'Fire Station', '營區*': 'Barracks',
  // Housing and buildings
  '社區*': 'Community', '大樓*': 'Building', '大廈*': 'Building', '公寓大廈*': 'Apartment Building', '商業大樓*': 'Commercial Building', '辦公大樓*': 'Office Building',
  '商辦大樓*': 'Office Building', '廠辦大樓*': 'Factory Office Building', '研發大樓*': 'R&D Building', '綜合大樓*': 'General Building', '社福大樓*': 'Social Welfare Building',
  '社區大樓*': 'Community Building', '社宅*': 'Social Housing', '社會住宅*': 'Social Housing', '出租社宅*': 'Rental Social Housing', '出租國宅*': 'Rental Public Housing',
  '青社宅*': 'Youth Social Housing', '公共宅*': 'Public Housing', '國宅*': 'Public Housing', '老人住宅*': 'Senior Housing', '合宜宅*': 'Affordable Housing', '新城*': 'New Town',
  '新村*': 'New Village', '花園*': 'Garden', '廣場*': 'Plaza', '山莊*': 'Villa', '管委會*': 'Management Committee', '管理委員會*': 'Management Committee',
  '商旅+': 'Hotel', '飯店+': 'Hotel', '酒店+': 'Hotel', '一期': 'Phase 1', '二期': 'Phase 2', '三期': 'Phase 3', '期': 'Phase', 右通道: 'Right Passage', 左通道: 'Left Passage',
  東區: 'East Zone', 西區: 'West Zone', 南區: 'South Zone', 北區: 'North Zone',
  // Business
  '園區*': 'Park', '科技園區*': 'Technology Park', '產業園區*': 'Industrial Park', '軟體園區*': 'Software Park', '科學園區*': 'Science Park', '工業區*': 'Industrial Zone',
  '加工區*': 'Export Processing Zone', '物流中心*': 'Logistics Center', '育成中心*': 'Incubation Center', '創新育成中心*': 'Innovation Incubation Center',
  '科技中心*': 'Technology Center', '工廠+': 'Factory', '廠+': 'Plant', '公司+': 'Company', '企業大樓+': 'Corporate Building', '有限公司+': 'Co., Ltd.', '科技': 'Technology',
  '超市+': 'Supermarket', '百貨+': 'Department Store', '藥局+': 'Pharmacy', '大藥局+': 'Pharmacy', '店+': 'Store', '旗艦店+': 'Flagship Store', '門市+': 'Store',
  '洗衣店+': 'Laundromat', '洗衣坊+': 'Laundromat', '自助洗衣店+': 'Self-service Laundromat', '自助洗衣+': 'Self-service Laundromat', '自助洗+': 'Self-service Laundromat',
  '便利倉+': 'Self Storage', '電器公司+': 'Electrical Appliance Company', '五金百貨+': 'Hardware Store',
  // Metro, rail and landmarks
  北捷: 'Taipei Metro', 捷運: 'MRT', 桃捷: 'Taoyuan Metro', 高捷: 'Kaohsiung Metro', 中捷: 'Taichung Metro', 新北捷運: 'New Taipei Metro', 高鐵: 'HSR', 臺鐵: 'TRA', 台鐵: 'TRA',
  中正紀念堂: 'Chiang Kai-shek Memorial Hall', 國父紀念館: 'Sun Yat-sen Memorial Hall', 小巨蛋: 'Taipei Arena', 台電大樓: 'Taipower Building', 臺電大樓: 'Taipower Building',
  南港展覽館: 'Nangang Exhibition Center', 南港軟體園區: 'Nangang Software Park', 大安森林公園: 'Daan Park', 行天宮: 'Xingtian Temple', 龍山寺: 'Longshan Temple',
  善導寺: 'Shandao Temple', 臺北橋: 'Taipei Bridge', 台北橋: 'Taipei Bridge', 科技大樓: 'Technology Building', 萬芳醫院: 'Wanfang Hospital', 亞東醫院: 'Far Eastern Hospital',
  徐匯中學: 'St. Ignatius High School', 動物園: 'Taipei Zoo', 中研院: 'Academia Sinica', 資策會: 'Institute for Information Industry', 榮民總醫院: 'Veterans General Hospital',
  馬偕紀念醫院: 'MacKay Memorial Hospital', 長庚醫院: 'Chang Gung Memorial Hospital', 長庚: 'Chang Gung', 慈濟: 'Tzu Chi', 靜思堂: 'Jing Si Hall', 振興醫院: 'Cheng Hsin General Hospital',
  輔大醫院: 'Fu Jen Catholic University Hospital', 輔大: 'Fu Jen Catholic University', 臺大: 'NTU', 台大: 'NTU', 臺灣: 'Taiwan', 台灣: 'Taiwan',
  世新大學: 'Shih Hsin University', 東吳大學: 'Soochow University', 淡江大學: 'Tamkang University', 淡大: 'Tamkang University', 開南大學: 'Kainan University',
  中原大學: 'Chung Yuan Christian University', 中央大學: 'National Central University', 明志科大: 'Ming Chi University of Technology', 陽明交大: 'NYCU',
  成功大學: 'National Cheng Kung University', 成大: 'NCKU', 中興大學: 'National Chung Hsing University', 中山大學: 'National Sun Yat-sen University', 清華大學: 'National Tsing Hua University',
  清大: 'NTHU', 交通大學: 'NYCU', 交大: 'NYCU', 逢甲大學: 'Feng Chia University', 東海大學: 'Tunghai University', 中正大學: 'National Chung Cheng University', 嘉義大學: 'National Chiayi University',
  東華大學: 'National Dong Hwa University', 暨南大學: 'National Chi Nan University', 屏東大學: 'National Pingtung University', 高雄大學: 'National University of Kaohsiung',
  警察專科學校: 'Taiwan Police College', 警專: 'Taiwan Police College', 國防醫學大學: 'National Defense Medical University', 鴻海: 'Hon Hai', 遠東: 'Far Eastern', 遠雄: 'Farglory',
  微星科技: 'MSI', 中油: 'CPC', 台電: 'Taipower', 臺電: 'Taipower', 華視: 'CTS', 國泰: 'Cathay', 世貿: 'World Trade Center', 科學城: 'Science City', 國際: 'International',
  郵件中心: 'Mail Center', '郵件處理中心*': 'Mail Processing Center', 台塑: 'Formosa Plastics', 臺塑: 'Formosa Plastics', 澎科大: 'NPU', 澎湖科大: 'NPU',
  台師大: 'NTNU', 臺師大: 'NTNU', 北商大: 'NTUB', 北藝大: 'TNUA', 臺藝大: 'NTUA', 台藝大: 'NTUA', 北科大: 'Taipei Tech', 臺北科大: 'Taipei Tech',
  臺北市立大學: 'University of Taipei', 高科大: 'NKUST', 中科大: 'NUTC', 雲科大: 'YunTech', 屏科大: 'NPUST', 勤益科大: 'NCUT',
  小南門: 'Xiaonanmen', 大稻埕: 'Dadaocheng', 西門町: 'Ximending',
  // Chains with official English names
  全聯: 'PX Mart', 大全聯: 'PX Mart', 家樂福: 'Carrefour', 統一超商: '7-Eleven', 全家: 'FamilyMart', 萊爾富: 'Hi-Life', 美廉社: 'Simple Mart', 好市多: 'Costco', 愛買: 'a.mart',
  大潤發: 'RT-Mart', 頂好: 'Wellcome', 屈臣氏: 'Watsons', 康是美: 'Cosmed', 寶雅: 'POYA', 小北百貨: 'Showba', 楓康超市: 'Fengkang Supermarket', 家福: 'Carrefour', 宜家: 'IKEA',
};

const PLACE_TYPES = new Map<string, Entry>(
  Object.entries(GLOSSARY_SOURCE).map(([key, en]) => {
    const head = key.endsWith('*');
    const generic = head || key.endsWith('+');
    return [key.replace(/[*+]$/, ''), { en, head, generic, source: 'type' as const }];
  }),
);

/** The six special municipalities and counties, bare (臺北 → Taipei). */
function bareCounty(english: string): string {
  return english.replace(/\s+(?:City|County)$/, '');
}

/** "Nangang Dist." → "Nangang", "Jinsha Township" → "Jinsha". */
function bareDistrict(english: string): string {
  return english.replace(/\s+(?:Dist\.|Township|City)$/, '');
}

export interface NameDictionary {
  entries: Map<string, Entry>;
  maxLength: number;
  tables: PostTables;
}

/** All the known parts of box names: place types, brands, counties, districts and roads. */
export function buildNameDictionary(tables: PostTables): NameDictionary {
  const entries = new Map<string, Entry>();
  // Earlier entries win: place types and brands, then counties and districts, then roads
  const addPlace = (zh: string, en: string, source: Entry['source']) => {
    if ([...zh].length < 2 || entries.has(zh)) return;
    entries.set(zh, { en, source });
  };
  for (const [zh, entry] of PLACE_TYPES) entries.set(zh, entry);
  for (const [zh, en] of tables.counties) {
    const bare = zh.slice(0, -1);
    addPlace(zh, en, 'region');
    addPlace(bare, bareCounty(en), 'region');
    addPlace(bare.replace('臺', '台'), bareCounty(en), 'region');
  }
  for (const [zh, en] of tables.districts) {
    if (/[市縣]./.test(zh)) continue; // the long form with its county
    addPlace(zh, en, 'region');
    addPlace(zh.slice(0, -1), bareDistrict(en), 'region');
  }
  for (const [zh, en] of tables.roads) {
    if (!/[路街道]$/.test(zh)) continue;
    addPlace(zh, en, 'road');
    const bare = bareRoadName(en);
    if (bare) addPlace(zh.replace(/(?:大道|路|街)$/, ''), bare, 'road');
  }
  let maxLength = 0;
  for (const key of entries.keys()) maxLength = Math.max(maxLength, [...key].length);
  return { entries, maxLength, tables };
}

type Token =
  | { kind: 'known'; zh: string; en: string; head: boolean; source: Entry['source'] }
  | { kind: 'latin'; zh: string; en: string }
  | { kind: 'unknown'; zh: string };

const LATIN = /^[A-Za-z0-9][A-Za-z0-9.&'+-]*/;
const PARENTHESIS = /^\(([A-Za-z0-9 .-]{1,8})\)/;

/**
 * Splits a name into the fewest unknown characters, then the fewest tokens (a minimum-cost
 * segmentation, not greedy longest-match: 永建國小 is 永建 + 國小, not 永 + 建國 + 小).
 */
export function tokenize(text: string, dictionary: NameDictionary): Token[] {
  // best[i][u]: cheapest split of text[0, i) whose last token is unknown (u = 1) or not (u = 0).
  // An unknown character costs 10, a token 1, and a run of unknown characters counts as one token,
  // so 臺北 + 榮星 beats 臺 + 北榮 + 星.
  type Step = { cost: number; token: Token | null; from: number; fromUnknown: 0 | 1 };
  const empty = (): Step => ({ cost: Number.POSITIVE_INFINITY, token: null, from: -1, fromUnknown: 0 });
  const best: [Step, Step][] = Array.from({ length: text.length + 1 }, () => [empty(), empty()]);
  best[0]![0] = { cost: 0, token: null, from: -1, fromUnknown: 0 };
  for (let i = 0; i < text.length; i++) {
    for (const u of [0, 1] as const) {
      const here = best[i]![u].cost;
      if (!Number.isFinite(here)) continue;
      const relax = (length: number, token: Token, cost: number, unknown: 0 | 1) => {
        const target = best[i + length]![unknown];
        if (here + cost < target.cost) best[i + length]![unknown] = { cost: here + cost, token, from: i, fromUnknown: u };
      };
      const rest = text.slice(i);
      const latin = rest.match(PARENTHESIS) ?? rest.match(LATIN);
      if (latin) {
        relax(latin[0].length, { kind: 'latin', zh: latin[0], en: latin[0] }, 1, 0);
        continue; // Latin runs are taken whole
      }
      for (let length = 1; length <= Math.min(dictionary.maxLength, rest.length); length++) {
        const candidate = rest.slice(0, length);
        const entry = dictionary.entries.get(candidate);
        if (entry) relax(length, { kind: 'known', zh: candidate, en: entry.en, head: Boolean(entry.head), source: entry.source }, 1, 0);
      }
      relax(1, { kind: 'unknown', zh: rest[0]! }, u ? 10 : 11, 1);
    }
  }
  const tokens: Token[] = [];
  let at = text.length;
  let u: 0 | 1 = best[at]![1].cost < best[at]![0].cost ? 1 : 0;
  while (at > 0) {
    const step = best[at]![u];
    tokens.unshift(step.token!);
    at = step.from;
    u = step.fromUnknown;
  }
  return mergeUnknown(demoteInnerSingles(tokens));
}

/**
 * A one-character place type (站, 宮, 港, 店…) only counts at the end of a name, or before a
 * number, letter or another place type: 北捷大直站 is a station, but 高雄站後郵局 is the 站後 post office.
 */
function demoteInnerSingles(tokens: Token[]): Token[] {
  return tokens.map((token, index) => {
    if (token.kind !== 'known' || token.source !== 'type' || [...token.zh].length > 1) return token;
    const next = tokens[index + 1];
    const atEnd = !next || next.kind === 'latin' || (next.kind === 'known' && next.head && [...next.zh].length > 1);
    return atEnd ? token : { kind: 'unknown', zh: token.zh };
  });
}

/**
 * Joins runs of unknown characters, and a single unknown character to the place or road name next
 * to it, preferring the one after (外 + 雙溪 → 外雙溪, 小 + 碧潭 → 小碧潭) over the one before
 * (南勢 + 角 → 南勢角, 東勢 + 厝 → 東勢厝): those are one name, romanised as one word.
 */
function mergeUnknown(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (const token of tokens) {
    const last = out.at(-1);
    if (token.kind === 'unknown' && last?.kind === 'unknown') {
      last.zh += token.zh;
      continue;
    }
    out.push(token.kind === 'unknown' ? { ...token } : token);
  }
  const isName = (token: Token | undefined) => token?.kind === 'known' && token.source !== 'type';
  for (let index = 0; index < out.length; index++) {
    const token = out[index]!;
    if (token.kind !== 'unknown' || [...token.zh].length !== 1) continue;
    const next = out[index + 1];
    const previous = out[index - 1];
    if (isName(next)) out.splice(index, 2, { kind: 'unknown', zh: token.zh + next!.zh });
    else if (isName(previous)) {
      out.splice(index - 1, 2, { kind: 'unknown', zh: previous!.zh + token.zh });
      index--;
    }
  }
  return out;
}

/** A Latin letter or number before 區/棟/館 is a zone or building: B區 → Zone B, C棟 → Bldg. C. */
const LABELLED: Record<string, (label: string) => string> = {
  區: label => `Zone ${label}`,
  棟: label => `Bldg. ${label}`,
  館: label => `Bldg. ${label}`,
};

/** The longest proper name allowed before a place type, in characters (longer for post offices). */
const MAX_PROPER = 3;
const MAX_PROPER_POST_OFFICE = 4;

/**
 * The English for a box name, or null when part of it isn't understood. `ｉ郵箱` becomes "i-Box".
 */
export function translateBoxName(raw: string | null | undefined, dictionary: NameDictionary): string | null {
  if (!raw) return null;
  const text = normalise(raw).replace(/[ｉi]郵箱$/i, '');
  if (!text) return null;
  const tokens = tokenize(text, dictionary);
  const words: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    const next = tokens[i + 1];
    if (token.kind === 'known' && token.source === 'road' && next?.kind === 'latin' && /^\d+$/.test(next.zh)) {
      // 光明路181號 → "No. 181, Guangming Rd.", 西藏路125巷 → "Ln. 125, Xizang Rd."
      const unit = tokens[i + 2];
      const label = unit?.kind === 'unknown' ? { 號: 'No.', 巷: 'Ln.' }[unit.zh] : undefined;
      if (!label) return null;
      words.push(`${label} ${next.zh}, ${token.en}`);
      i += 2;
      continue;
    }
    if (token.kind === 'known') {
      // 政大里 is the Zhengda village, not NCCU's: a fixed name before 里/村 is a village name
      const village = next?.kind === 'known' && (next.zh === '里' || next.zh === '村');
      words.push(village && token.source === 'type' ? placeName(token.zh, dictionary.tables).en : token.en);
      continue;
    }
    if (token.kind === 'latin') {
      const unit = next?.kind === 'unknown' ? LABELLED[next.zh[0]!] : undefined;
      if (unit && /^[A-Z]?\d*$/.test(token.zh)) {
        words.push(unit(token.zh));
        // Consume the unit character; anything after it is processed normally
        if (next!.zh.length === 1) i++;
        else next!.zh = next!.zh.slice(1);
        continue;
      }
      words.push(token.en);
      continue;
    }
    // Unknown run: only a short proper name right before a place type
    const isPostOffice = next?.kind === 'known' && next.zh === '郵局';
    const limit = isPostOffice ? MAX_PROPER_POST_OFFICE : MAX_PROPER;
    if (next?.kind !== 'known' || !next.head || [...token.zh].length > limit || !/^[\u4e00-\u9fff]+$/.test(token.zh)) return null;
    words.push(placeName(token.zh, dictionary.tables).en);
  }
  // The name must end by saying what kind of place it is, or with a full road name (臺北開封街):
  // 土城宏國學府 is a building name made of bare road names
  const last = [...tokens].reverse().find(token => token.kind !== 'latin' && !(token.kind === 'unknown' && token.zh in LABELLED));
  const typed = last?.kind === 'known' && (last.source === 'type' || (last.source === 'road' && /[路街道]$/.test(last.zh)));
  if (!typed && !/^No\.|^Ln\./.test(words.at(-1) ?? '')) return null;
  return `${words.join(' ')} i-Box`.replace(/\s+/g, ' ');
}

// ---------------------------------------------------------------------------------------------
// On-site locations: 大門左側, 郵局ATM區右側牆面, 停車場1號出口右側牆面

interface Noun {
  en: string;
  /** Takes "the" as the object of a position (left of the lobby, but left of Exit 1). */
  article?: boolean;
}

const NOUNS: Record<string, Noun> = {
  大門: { en: 'main entrance', article: true }, 大門口: { en: 'main entrance', article: true }, 正門: { en: 'main entrance', article: true },
  正門口: { en: 'main entrance', article: true }, 門口: { en: 'entrance', article: true }, 入口: { en: 'entrance', article: true }, 入口處: { en: 'entrance', article: true },
  出入口: { en: 'entrance', article: true }, 大門入口: { en: 'main entrance', article: true }, 大門入口處: { en: 'main entrance', article: true }, 正門入口: { en: 'main entrance', article: true },
  正門入口處: { en: 'main entrance', article: true }, 主入口: { en: 'main entrance', article: true }, 側門: { en: 'side entrance', article: true }, 側門入口: { en: 'side entrance', article: true },
  後門: { en: 'back entrance', article: true }, 後門入口: { en: 'back entrance', article: true }, 門: { en: 'door', article: true }, 出口: { en: 'exit', article: true },
  大廳: { en: 'lobby', article: true }, 一樓大廳: { en: '1F lobby', article: true }, 櫃台: { en: 'counter', article: true }, 櫃檯: { en: 'counter', article: true },
  服務台: { en: 'service desk', article: true }, 服務臺: { en: 'service desk', article: true }, 詢問處: { en: 'information desk', article: true },
  騎樓: { en: 'arcade', article: true }, 走廊: { en: 'corridor', article: true }, 走道: { en: 'walkway', article: true }, 通道: { en: 'passage', article: true },
  牆面: { en: 'wall' }, 牆: { en: 'wall' }, 牆壁: { en: 'wall' }, 角落: { en: 'corner' }, 樓梯: { en: 'stairs', article: true }, 樓梯口: { en: 'stairs', article: true },
  電梯: { en: 'elevator', article: true }, 電梯口: { en: 'elevator', article: true }, 電梯間: { en: 'elevator hall', article: true }, 客梯: { en: 'passenger elevator', article: true },
  ATM: { en: 'ATM', article: true }, ATM區: { en: 'ATM area', article: true }, ATM自助區: { en: 'ATM self-service area', article: true },
  ATM服務區: { en: 'ATM area', article: true }, ATM自助服務區: { en: 'ATM self-service area', article: true }, 自助服務區: { en: 'self-service area', article: true },
  自助區: { en: 'self-service area', article: true }, 自助郵局: { en: 'self-service post office', article: true }, 自助郵局區: { en: 'self-service post office area', article: true },
  郵局: { en: 'post office', article: true }, 局屋: { en: 'post office building', article: true }, 郵務大樓: { en: 'postal building', article: true },
  營業廳: { en: 'service hall', article: true }, 營業大廳: { en: 'service hall', article: true }, 郵務業務入口: { en: 'postal services entrance', article: true },
  郵政信箱: { en: 'PO boxes', article: true }, 信箱: { en: 'mailboxes', article: true }, 信箱區: { en: 'mailbox area', article: true }, 專用信箱: { en: 'private mailboxes', article: true },
  管理室: { en: 'management office', article: true }, 管理中心: { en: 'management office', article: true }, 收發室: { en: 'mailroom', article: true },
  收發管理室: { en: 'mailroom', article: true }, 警衛室: { en: 'guard room', article: true }, 守衛室: { en: 'guard room', article: true }, 服務中心: { en: 'service center', article: true },
  社區: { en: 'community', article: true }, 活動中心: { en: 'activity center', article: true }, 店: { en: 'store', article: true }, 店門口: { en: 'store entrance', article: true },
  門市: { en: 'store', article: true }, 超市: { en: 'supermarket', article: true }, 洗衣店: { en: 'laundromat', article: true }, 宮廟: { en: 'temple', article: true },
  廟門口: { en: 'temple entrance', article: true }, 停車場: { en: 'parking lot', article: true }, 車道: { en: 'driveway', article: true }, 停車場入口: { en: 'parking lot entrance', article: true },
  付費區: { en: 'paid area', article: true }, 非付費區: { en: 'unpaid area', article: true }, 穿堂: { en: 'concourse', article: true }, 月台: { en: 'platform', article: true },
  車站: { en: 'station', article: true }, 捷運站: { en: 'MRT station', article: true }, 公園: { en: 'park', article: true }, 廣場: { en: 'plaza', article: true },
  中庭: { en: 'courtyard', article: true }, 花園: { en: 'garden', article: true }, 圖書館: { en: 'library', article: true }, 學校: { en: 'school', article: true },
  宿舍: { en: 'dormitory', article: true }, 大樓: { en: 'building', article: true }, 區域: { en: 'area', article: true }, 區: { en: 'area', article: true },
  空地: { en: 'open space', article: true }, 柱子: { en: 'pillar', article: true }, 地下室: { en: 'basement', article: true }, 機車停車場: { en: 'scooter parking', article: true },
  汽機車入口: { en: 'vehicle entrance', article: true }, 一樓汽機車入口: { en: '1F vehicle entrance', article: true }, 販賣機: { en: 'vending machines', article: true },
  大禮堂: { en: 'auditorium', article: true }, 禮堂: { en: 'auditorium', article: true }, 會議室: { en: 'meeting room', article: true }, 辦公室: { en: 'office', article: true },
  郵筒: { en: 'mailbox', article: true }, 公車站: { en: 'bus stop', article: true }, 便利商店: { en: 'convenience store', article: true }, 商店: { en: 'store', article: true },
  洗衣機: { en: 'washing machines', article: true }, 前台: { en: 'front desk', article: true }, 收銀台: { en: 'checkout', article: true }, 地下街: { en: 'underground mall', article: true },
  外牆: { en: 'outer wall', article: true }, 圍牆: { en: 'fence', article: true }, 郵件室: { en: 'mailroom', article: true }, 包裹室: { en: 'parcel room', article: true },
};

interface Position {
  /** "left of {x}" */
  of: (object: string) => string;
  /** 左側 → "Left" when it describes a side of a place already inside/outside (大門內右側). */
  side?: string;
  /** 內/外: what follows is a side within it. */
  within?: boolean;
}

const side = (name: string): Position => ({ of: x => `${name.toLowerCase()} of ${x}`, side: name });
const POSITION_WORDS: Record<string, Position> = {
  左側: side('Left'), 左邊: side('Left'), 左方: side('Left'), 左: side('Left'), 左測: side('Left'),
  右側: side('Right'), 右邊: side('Right'), 右方: side('Right'), 右: side('Right'), 右測: side('Right'),
  右前方: { of: x => `front-right of ${x}`, side: 'Front-right' }, 左前方: { of: x => `front-left of ${x}`, side: 'Front-left' },
  右前: { of: x => `front-right of ${x}`, side: 'Front-right' }, 左前: { of: x => `front-left of ${x}`, side: 'Front-left' },
  右後方: { of: x => `back-right of ${x}`, side: 'Back-right' }, 左後方: { of: x => `back-left of ${x}`, side: 'Back-left' },
  旁: { of: x => `next to ${x}` }, 旁邊: { of: x => `next to ${x}` }, 側: { of: x => `beside ${x}` }, 邊: { of: x => `beside ${x}` },
  內: { of: x => `inside ${x}`, within: true }, 內部: { of: x => `inside ${x}`, within: true }, 裡: { of: x => `inside ${x}`, within: true },
  外: { of: x => `outside ${x}`, within: true }, 外側: { of: x => `outside ${x}`, within: true }, 外面: { of: x => `outside ${x}`, within: true },
  前: { of: x => `in front of ${x}` }, 前方: { of: x => `in front of ${x}` }, 前面: { of: x => `in front of ${x}` },
  後: { of: x => `behind ${x}` }, 後方: { of: x => `behind ${x}` }, 後面: { of: x => `behind ${x}` },
  對面: { of: x => `opposite ${x}` }, 斜對面: { of: x => `diagonally opposite ${x}` }, 下: { of: x => `under ${x}` }, 上方: { of: x => `above ${x}` },
  附近: { of: x => `near ${x}` }, 轉角: { of: x => `at the corner of ${x}` }, 轉角處: { of: x => `at the corner of ${x}` },
};

Object.assign(NOUNS, {
  遮雨棚: { en: 'canopy', article: true }, ATM室: { en: 'ATM room', article: true }, 會客室: { en: 'reception room', article: true }, 置物櫃: { en: 'lockers', article: true },
  手扶梯: { en: 'escalator', article: true }, 電扶梯: { en: 'escalator', article: true }, 廁所: { en: 'restrooms', article: true }, 涼亭: { en: 'pavilion', article: true },
  花圃: { en: 'flower bed', article: true }, 階梯: { en: 'steps', article: true }, 平台: { en: 'platform', article: true }, 平台區: { en: 'platform area', article: true },
  公共空間: { en: 'common area', article: true }, 公共活動空間: { en: 'common area', article: true }, 川堂: { en: 'hallway', article: true }, 連通道: { en: 'connecting passage', article: true },
  提款機: { en: 'ATM', article: true }, 福利社: { en: 'school store', article: true }, 行政大樓: { en: 'administration building', article: true }, 校門: { en: 'school gate', article: true },
  繳費機: { en: 'payment machine', article: true }, 室內: { en: 'indoors' }, 郵務門口: { en: 'postal entrance', article: true }, 郵務大門: { en: 'postal entrance', article: true },
  郵政專用信箱: { en: 'PO boxes', article: true }, 信箱間: { en: 'mailbox room', article: true }, 郵政信箱間: { en: 'PO box room', article: true }, 閘門: { en: 'fare gates', article: true },
  站外: { en: 'outside the station' }, 側大門: { en: 'side entrance', article: true }, 住宅大門: { en: 'main entrance', article: true }, 公用電話: { en: 'payphone', article: true },
  身障中心: { en: 'disability center', article: true }, 運動中心: { en: 'sports center', article: true }, 中心: { en: 'center', article: true }, 市場: { en: 'market', article: true },
  市場入口: { en: 'market entrance', article: true }, 停車場出口: { en: 'parking lot exit', article: true }, 門廳: { en: 'foyer', article: true }, 玄關: { en: 'entryway', article: true },
  樓梯間: { en: 'stairwell', article: true }, 機房: { en: 'equipment room', article: true }, 郵務區: { en: 'postal area', article: true }, 交誼廳: { en: 'lounge', article: true },
  自助洗衣店: { en: 'laundromat', article: true },   局: { en: 'post office', article: true }, 汽車停車場: { en: 'car park', article: true }, 體育中心: { en: 'sports center', article: true },
  機車停車格: { en: 'scooter parking', article: true }, 汽車: { en: 'car', article: true }, 機車: { en: 'scooter', article: true }, 後棟: { en: 'rear building', article: true }, 前棟: { en: 'front building', article: true }, 大樓門口: { en: 'building entrance', article: true }, 
} satisfies Record<string, Noun>);

Object.assign(POSITION_WORDS, {
  正前方: { of: (x: string) => `directly in front of ${x}` }, 正對面: { of: (x: string) => `directly opposite ${x}` }, 前側: { of: (x: string) => `in front of ${x}` },
  後側: { of: (x: string) => `behind ${x}` }, 中央: { of: (x: string) => `in the middle of ${x}` }, 上: { of: (x: string) => `on ${x}` }, 靠牆: { of: (x: string) => `${x}, against the wall` },
} satisfies Record<string, Position>);

/** Words that add nothing in English: 處 (place), 位置 (position), 的. */
const FILLERS = new Set(['處', '位置', '的', '區塊']);
/** 、與和及 join nouns: ATM與郵政信箱對面 → "opposite the ATM and PO boxes". */
const AND = new Set(['、', '與', '和', '及']);

type LocationToken =
  | { kind: 'noun'; noun: Noun }
  | { kind: 'position'; position: Position }
  | { kind: 'and' }
  | { kind: 'filler' };

const FLOOR = /^(?:(\d+)樓(?:層)?|([一二三四五六七八九十]+)樓|(B\d+)(?:樓層|層|樓)?|(\d+)F)/;

function locationTokens(text: string, dictionary: NameDictionary): LocationToken[] | null {
  const tokens: LocationToken[] = [];
  let index = 0;
  while (index < text.length) {
    const rest = text.slice(index);
    // N號出口 / 出口N → Exit N; N號門 → Gate N; A棟 → Bldg. A; N樓 / B1 → 1F / B1
    const exit = rest.match(/^(?:(\d+)號出口|出口(\d+)號?)/);
    if (exit) {
      tokens.push({ kind: 'noun', noun: { en: `Exit ${exit[1] ?? exit[2]}` } });
      index += exit[0].length;
      continue;
    }
    const gate = rest.match(/^(\d+)號門/);
    if (gate) {
      tokens.push({ kind: 'noun', noun: { en: `Gate ${gate[1]}` } });
      index += gate[0].length;
      continue;
    }
    const building = rest.match(/^([A-Z]\d*)棟/);
    if (building) {
      tokens.push({ kind: 'noun', noun: { en: `Bldg. ${building[1]}` } });
      index += building[0].length;
      continue;
    }
    const floor = rest.match(FLOOR);
    if (floor && !rest.slice(floor[0].length).startsWith('號')) {
      const level = floor[1] ?? floor[4] ?? (floor[2] ? String(parseNumber(floor[2])) : null);
      tokens.push({ kind: 'noun', noun: { en: floor[3] ?? `${level}F` } });
      index += floor[0].length;
      continue;
    }
    if (AND.has(rest[0]!)) {
      tokens.push({ kind: 'and' });
      index += 1;
      continue;
    }
    let matched = false;
    for (let length = Math.min(8, rest.length); length >= 1; length--) {
      const candidate = rest.slice(0, length);
      const noun = NOUNS[candidate];
      const position = POSITION_WORDS[candidate];
      // A noun beats a position of the same length
      if (noun) tokens.push({ kind: 'noun', noun });
      else if (position) tokens.push({ kind: 'position', position });
      else if (FILLERS.has(candidate)) tokens.push({ kind: 'filler' });
      else if (length >= 2 && dictionary.entries.has(candidate) && !isBareRoad(candidate, dictionary)) {
        // A place, road or brand from the name dictionary: 全聯門口, 萬美街郵局右前方
        const entry = dictionary.entries.get(candidate)!;
        tokens.push({ kind: 'noun', noun: entry.generic ? { en: entry.en.toLowerCase(), article: true } : { en: entry.en } });
      } else continue;
      index += length;
      matched = true;
      break;
    }
    if (!matched) return null;
  }
  return tokens;
}

/** 汽車 (from 汽車路), 體育 (from 體育路): inside a location these are words, not names. */
function isBareRoad(zh: string, dictionary: NameDictionary): boolean {
  return dictionary.entries.get(zh)?.source === 'road' && !/[路街道]$/.test(zh);
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Sentence-leading words the translators write capitalised; anything else (Bannan Rd., ATM, Exit 1) is a name. */
const LEAD_WORD = /^(?:Junction|Corner|In|Opposite|Next|Near|Behind|At|Inside|Outside|Beside|East|West|South|North|Diagonally|Under|Left|Right|Front|Back|Directly|Along|Self)\b/;

function lowerFirst(text: string): string {
  return LEAD_WORD.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

/**
 * The English for a box's on-site location, or null when part of it isn't understood. Chinese
 * puts the place before the position (大門 左側), English the other way round (Left of the main
 * entrance); nouns in a row stay in order, as English noun compounds (郵局 騎樓 → post office arcade).
 */
export function translateBoxLocation(raw: string | null | undefined, dictionary: NameDictionary): string | null {
  const phrase = locationPhrase(raw, dictionary);
  return phrase ? capitalize(phrase) : null;
}

/** The location as a phrase to use mid-sentence: lower case, except names. */
function locationPhrase(raw: string | null | undefined, dictionary: NameDictionary): string | null {
  if (!raw) return null;
  let text = normalise(raw).replace(/[，,。.]$/, '');
  if (!text) return null;
  let note = '';
  const noteMatch = text.match(/\(([^()]*)\)$/);
  if (noteMatch) {
    note = noteMatch[1]!;
    text = text.slice(0, -noteMatch[0].length);
  }
  let near = false;
  if (/^(?:近|鄰近|靠近)/.test(text)) {
    near = true;
    text = text.replace(/^(?:近|鄰近|靠近)/, '');
  }
  const phrase = phraseEnglish(text, dictionary);
  // 近2號出口 → "near Exit 2"; but 近2號出口廁所前 is ambiguous (in front of which?): Chinese
  if (near && phrase && !phrase.bare) return null;
  const english = phrase?.text ?? addressEnglish(text, dictionary.tables) ?? (near ? null : nearEnglish(text, dictionary));
  if (!english) return null;
  let result = near ? `near ${phrase?.article ? `the ${english}` : english}` : english;
  if (note) {
    const inner = translateNote(note, dictionary);
    if (!inner) return null;
    result += ` (${inner})`;
  }
  return result;
}

/** 付費區近2號出口 → "paid area, near Exit 2". */
function nearEnglish(text: string, dictionary: NameDictionary): string | null {
  const match = text.match(/^(.+?)(?:近|鄰近|靠近)(.+)$/);
  if (!match) return null;
  const where = phraseEnglish(match[1]!, dictionary);
  const landmark = phraseEnglish(match[2]!, dictionary);
  // The landmark must be a plain noun: 近2號出口廁所前 is ambiguous (which is in front of which?)
  if (!where || !landmark?.bare) return null;
  return `${where.text}, near ${landmark.article ? `the ${landmark.text}` : landmark.text}`;
}

function addressEnglish(text: string, tables: PostTables): string | null {
  // 中山路、中正路路口, 中正路100號旁: the address translator knows roads and junctions
  const en = translateLocation(text, tables).en;
  return en ? lowerFirst(en) : null;
}

interface Phrase {
  text: string;
  /** A plain noun phrase, no position word. */
  bare: boolean;
  /** Takes "the" as an object. */
  article: boolean;
}

function phraseEnglish(text: string, dictionary: NameDictionary): Phrase | null {
  const tokens = locationTokens(text, dictionary)?.filter(token => token.kind !== 'filler');
  if (!tokens?.length) return null;
  let phrase = '';
  let bare = true; // phrase is a plain noun phrase (no position applied yet)
  let article = false;
  let within = false;
  let adjective = '';
  let pending: string[] = [];
  let pendingArticle = false;
  let positions = 0;
  let nounAfterPosition = false;
  const flushNouns = () => {
    if (!pending.length) return;
    if (pending.at(-1) === 'and') pending.pop();
    const compound = (adjective ? `${adjective} ` : '') + pending.join(' ');
    adjective = '';
    if (phrase && !bare) {
      // A noun after a position: 大門右側 + 牆面 → "wall right of the main entrance",
      // 局內左側 + 牆面 → "wall on the left side inside the post office"
      phrase = /^(?:left|right|front-left|front-right|back-left|back-right) side /.test(phrase) ? `${compound} on the ${phrase}` : `${compound} ${phrase}`;
      nounAfterPosition = true;
      within = false;
    } else if (phrase) {
      phrase = `${phrase} ${compound}`;
    } else {
      phrase = compound;
      article = pendingArticle;
    }
    pending = [];
  };
  for (const token of tokens) {
    if (token.kind === 'noun') {
      if (!pending.length && !phrase) pendingArticle = Boolean(token.noun.article);
      pending.push(token.noun.en);
      continue;
    }
    if (token.kind === 'and') {
      if (!pending.length) return null;
      pending.push('and');
      continue;
    }
    if (token.kind !== 'position') continue;
    flushNouns();
    const { position } = token;
    if (!phrase) {
      // 右側入口 → "right entrance": a side before a noun describes it
      if (!position.side || adjective) return null;
      adjective = position.side.toLowerCase();
      continue;
    }
    // One position per phrase, plus a side within it (店內右側): longer chains (店內後方右側) read
    // as nonsense in English, so they stay Chinese
    if (nounAfterPosition || (positions >= 1 && !(within && position.side))) return null;
    positions++;
    if (within && position.side) {
      phrase = `${position.side.toLowerCase()} side ${phrase}`;
      within = false;
    } else {
      const object = bare && article ? `the ${phrase}` : phrase;
      phrase = position.of(object);
      within = Boolean(position.within);
    }
    bare = false;
  }
  flushNouns();
  if (adjective || !phrase) return null;
  return { text: phrase, bare, article: bare && article };
}

// ---------------------------------------------------------------------------------------------
// Notes in addresses: (近6號出口), (社區專用)

const NOTES: Record<string, string> = {
  社區專用: 'residents only', 社區住戶專用: 'residents only', 住戶專用: 'residents only', 內部專用: 'internal use only', 校方專用: 'school use only',
  校內專用: 'school use only', 園區使用: 'park tenants only', 園區公司專用: 'park tenants only', 限郵政員工使用: 'postal staff only', 員工專用: 'staff only',
  限員工使用: 'staff only', 全: 'whole lane', 前站: 'front station', 後站: 'rear station',
};

export function translateNote(text: string, dictionary: NameDictionary): string | null {
  const fixed = NOTES[normalise(text)];
  if (fixed) return fixed;
  return locationPhrase(text, dictionary);
}

/** "No. 23, Kunyang St., Nangang Dist., Taipei City" or null. */
export function translateBoxAddress(
  box: { country: string; city: string; address: string },
  dictionary: NameDictionary,
): string | null {
  const { tables } = dictionary;
  const street = translateLocation(box.address, tables, { note: text => translateNote(text, dictionary) }).en;
  const district = tables.districts.get(box.country + box.city);
  const county = tables.counties.get(box.country);
  if (!street || !district || !county) return null;
  return `${street}, ${district}, ${county}`;
}
