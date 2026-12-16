import type { KnownSizeKey } from '../../utils/boxSize';

/**
 * App copy. zh-TW is the source: it defines the shape every other locale must match, so a missing
 * key is a type error. Box data (names, addresses) isn't here; see ../boxTranslations.ts.
 */
export interface Messages {
  /** Short app name (home screen, header). */
  appName: string;
  /** Document title outside zh-TW (index.html keeps the Chinese, search-ranked one). */
  documentTitle: string;
  /** Meta description. */
  description: string;
  language: {
    /** "Language" label for the switcher. */
    label: string;
  };
  /** Chunghwa Post's locker sizes, by `Width x High x Deep` in mm (see utils/boxSize.ts). */
  sizes: Record<KnownSizeKey, string>;
  /** 四代櫃: the locker generation, 2–4; 0 or unknown → `unknownGeneration`. */
  generation: (generation: number) => string;
  unknownGeneration: string;
}

export const zhTW: Messages = {
  appName: 'ｉ郵箱地圖',
  documentTitle: '台灣ｉ郵箱地圖',
  description: '在地圖上查詢全台中華郵政ｉ郵箱的位置、地址與即時可用箱位，可依縣市篩選，離線也能瀏覽據點。',
  language: { label: '語言' },
  sizes: {
    '900x500x470': '超大箱',
    '500x500x470': '加大箱',
    '340x310x470': '特大箱',
    '340x270x470': '大箱',
    '340x240x470': '寬中箱',
    '340x170x470': '中箱',
    '340x120x470': '薄箱',
    '140x170x470': '小箱',
  },
  generation: (generation) => `${['', '一', '二', '三', '四', '五'][generation] ?? generation}代櫃`,
  unknownGeneration: '',
};
