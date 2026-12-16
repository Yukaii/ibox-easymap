import type { KnownSizeKey } from '../../utils/boxSize';
import type { ThemePreference } from '../../utils/theme';

const num = (n: number) => n.toLocaleString('zh-TW');

/**
 * All UI copy. zh-TW is the source: its type is `Messages`, which every other locale must match,
 * so a missing key is a type error. Components read it with `useI18n()`; nothing else holds
 * user-facing text. Box data (names, addresses) isn't here: see ../boxTranslations.ts. Distances
 * and relative times come pre-formatted by `Intl` (../format.ts).
 */
const source = {
  appName: 'ｉ郵箱地圖',
  /** Document title outside zh-TW (index.html keeps the Chinese, search-ranked one) */
  documentTitle: '台灣ｉ郵箱地圖',
  /** zh-TW: the same as index.html's meta description (search-ranked) */
  description: '查詢全台 2,300 多座中華郵政 i郵箱（ｉ郵箱）的位置、地址、箱格尺寸與即時空格：依縣市、鄉鎮區瀏覽，或依距離列出附近的 i郵箱，離線也能瀏覽。',

  search: {
    label: '搜尋ｉ郵箱',
    placeholder: '搜尋地址、地名或區域',
    clear: '清除搜尋',
    areas: '地區',
    boxes: 'ｉ郵箱',
    areaCount: (count: number) => `${num(count)} 個`,
    showAll: (count: number) => `查看全部 ${num(count)} 個結果`,
    noMatch: (query: string) => `找不到「${query}」`,
    noMatchHint: '試試路名、區名或郵局名稱。',
    resultsFor: (query: string) => `「${query}」的搜尋結果`,
  },

  locate: {
    cta: '定位，找最近的ｉ郵箱',
    button: '定位到我的位置',
    locating: '定位中…',
    hint: '也可以直接搜尋地址、縣市或鄉鎮區。',
    denied: '沒有定位權限。可在瀏覽器設定中允許，或直接搜尋地址。',
    unavailable: '目前無法取得位置，請稍後再試，或直接搜尋地址。',
    youAreHere: '你的位置',
  },

  list: {
    nearYou: '你附近的ｉ郵箱',
    nearMap: '地圖中心附近',
    count: (count: number) => `${num(count)} 個據點`,
    atSamePlace: (count: number) => `同一地點的 ${count} 個ｉ郵箱`,
    tooMany: '放大地圖或定位，就會列出附近的ｉ郵箱。',
    emptyView: '這個範圍內沒有ｉ郵箱。',
    loadError: '無法載入ｉ郵箱資料。',
    retry: '重試',
    clearArea: (label: string) => `清除地區：${label}`,
    truncated: (shown: number, total: number) => `顯示最近的 ${shown} 個，共 ${num(total)} 個`,
  },

  detail: {
    back: '返回列表',
    navigate: '導航',
    appleMaps: 'Apple 地圖',
    share: '分享',
    official: '官網',
    linkCopied: '已複製連結',
    copyFailed: '無法複製連結',
    shareText: (name: string, address: string) => `${name}\n${address}`,
    fromYou: (distance: string) => `距離 ${distance}`,
  },

  availability: {
    title: '即時箱格',
    summary: (free: number, total: number) => `${free} / ${total} 格可用`,
    full: '已滿',
    unnamedSize: '其他尺寸',
    refresh: '重新查詢即時箱格',
    loading: '查詢中…',
    updatedJustNow: '剛剛更新',
    /** `ago` is Intl.RelativeTimeFormat's "3 分鐘前" */
    updatedAgo: (ago: string) => `${ago}更新`,
    error: '無法取得即時箱格。',
    offline: '目前離線，連上網路後才能查詢即時箱格。',
    retry: '重試',
    empty: '這個ｉ郵箱沒有回報箱格資料。',
    sizeRow: (label: string, free: number, total: number) => `${label}：${total} 格中 ${free} 格可用`,
  },

  /** Chunghwa Post's locker sizes, by `Width x High x Deep` in mm (see utils/boxSize.ts) */
  sizes: {
    '900x500x470': '超大箱',
    '500x500x470': '加大箱',
    '340x310x470': '特大箱',
    '340x270x470': '大箱',
    '340x240x470': '寬中箱',
    '340x170x470': '中箱',
    '340x120x470': '薄箱',
    '140x170x470': '小箱',
  } satisfies Record<KnownSizeKey, string>,
  /** 四代櫃: the locker generation (2–4 in the data) */
  generation: (generation: number) => `${['', '一', '二', '三', '四', '五', '六'][generation] ?? generation}代櫃`,

  sheet: {
    label: 'ｉ郵箱列表與詳細資訊',
    handle: '調整面板高度',
  },

  menu: {
    open: '選單',
    about: '關於ｉ郵箱地圖',
    shareSite: '分享這個網站',
    appearance: '外觀',
    themes: { system: '自動', light: '淺色', dark: '深色' } satisfies Record<ThemePreference, string>,
    language: '語言',
    source: 'GitHub 原始碼',
    sibling: '垃圾車地圖（另一個小工具）',
    privacy: '隱私權政策',
  },

  about: {
    title: '關於ｉ郵箱地圖',
    body: '地圖資料取自中華郵政ｉ郵箱位置查詢系統。點選地圖上的ｉ郵箱或列表，即可查看地址與即時可用箱格。',
    note: '位置資料每月更新一次；箱格數量在打開ｉ郵箱時即時查詢。',
    /** Outside zh-TW: how box names and addresses are translated */
    translation: '',
    unofficial: '本站為非官方的社群工具，與中華郵政無關。',
    /** Links to /privacy/ (#en outside zh-TW) */
    privacy: '隱私權政策：本站收集哪些資料',
    close: '關閉',
  },

  share: {
    siteTitle: '台灣ｉ郵箱地圖',
    siteText: '找附近有空箱的ｉ郵箱',
  },

  pwa: {
    offlineReady: '應用程式已可離線使用',
    updateAvailable: '有新版本可用！',
    reload: '重新載入',
    close: '關閉',
    installClose: '關閉安裝提示',
    installTitle: '安裝到主畫面',
    installSubtitle: '離線也能瀏覽ｉ郵箱據點',
    installing: '安裝中...',
    install: '安裝',
  },

  /** "I need a ___ locker" chips; the sizes themselves are `sizes` above */
  sizeNeed: {
    legend: '需要的箱格大小',
    label: '尺寸',
    any: '不限',
    /** e.g. 「34×17×47 cm 以內（含更大箱格）」 */
    hint: (cm: string) => `${cm} cm 以內（含更大箱格）`,
    sortNote: '有空格的排前面',
    refresh: '重新查詢列表的空格',
    freeCount: (free: number) => `${num(free)} 格`,
    full: '已滿',
    none: '無此尺寸',
    unknownLabel: '無法取得空格',
    loadingLabel: '查詢空格中',
    rowLabel: (size: string, free: number) => (free > 0 ? `${size}或更大：${num(free)} 格可用` : `${size}或更大：已滿`),
    noneLabel: (size: string) => `沒有${size}或更大的箱格`,
    matches: '符合',
  },

  favourites: {
    title: '常用',
    nearby: '附近',
    add: '加入常用',
    remove: '從常用移除',
    added: '已加入常用',
    removed: '已從常用移除',
    retired: '已停用',
    retiredName: (id: string) => `ｉ郵箱（編號 ${id}）`,
    retiredHint: '已不在最新資料中',
    removeRetired: (name: string) => `從常用移除：${name}`,
  },

  /** `date` is 2026-12-16 */
  dataUpdated: (date: string) => `位置資料更新於 ${date}`,

  map: {
    label: '地圖',
    /** MapLibre's built-in control tooltips and labels (see utils/mapLocale.ts) */
    controls: {
      zoomIn: '放大',
      zoomOut: '縮小',
      resetBearing: '拖曳以旋轉地圖，點一下回到正北',
      findMyLocation: '找出我的位置',
      locationNotAvailable: '無法取得位置',
      toggleAttribution: '顯示或隱藏地圖資料來源',
      mapFeedback: '回報地圖問題',
    },
  },
};

export type Messages = typeof source;
export const zhTW: Messages = source;
