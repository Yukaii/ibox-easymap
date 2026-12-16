import { pinyin } from 'pinyin-pro';
import type { PostTables } from './translateLocation';

/**
 * Hanyu Pinyin for a place name, written the way Taiwan romanises names: syllables run together,
 * capitalised, with an apostrophe before a syllable starting with a, o or e (Chang'an).
 */
export function romanize(name: string): string {
  const syllables = pinyin(name, { toneType: 'none', type: 'array', v: true }) as string[];
  const joined = syllables
    .map((syllable, index) => (index > 0 && /^[aoe]/.test(syllable) ? `'${syllable}` : syllable))
    .join('');
  return joined.charAt(0).toUpperCase() + joined.slice(1);
}

/**
 * "Zhongshan N. Rd." → "Zhongshan": a road's English without its road type, if one word. Numbered
 * roads have none (三重二路 is "Sanchong 2nd Rd.", and 三重二 isn't "Sanchong").
 */
export function bareRoadName(english: string): string | null {
  if (/\d/.test(english)) return null;
  const bare = english.replace(/\s+(?:[NSEW]\.\s+)?(?:Rd|St|Blvd|Ave)\.$/, '').trim();
  return bare && bare !== english && !/\s/.test(bare) ? bare : null;
}

/**
 * The official spelling of a bare place name when the road table has it (重慶 → 重慶路 →
 * Chongqing), which also gets polyphonic characters right; otherwise Pinyin.
 */
export function placeName(name: string, tables: PostTables): { en: string; official: boolean } {
  for (const suffix of ['', '路', '街', '大道']) {
    const road = tables.roads.get(name + suffix);
    const bare = road && bareRoadName(road);
    if (bare) return { en: bare, official: true };
  }
  return { en: romanize(name), official: false };
}

/** 東山里 → Dongshan Vil., 頂番村 → Dingfan Vil. */
export function translateVillage(village: string, tables: PostTables): { en: string; official: boolean } | null {
  const match = village.match(/^(.+?)(里|村)$/);
  if (!match || !/^[一-鿿]+$/.test(match[1]!)) return null;
  const { en, official } = placeName(match[1]!, tables);
  return { en: `${en} Vil.`, official };
}
