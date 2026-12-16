import { roundDistance } from './utils/geo';
import type { ThemePreference } from './utils/theme';

/**
 * All UI copy (zh-TW) in one place. Components read `strings`; nothing else holds user-facing
 * text. The i18n PR can turn this into per-locale message files with this object's type as the
 * contract.
 */
export const strings = {
  appName: 'ｉ郵箱地圖',

  search: {
    label: '搜尋ｉ郵箱',
    placeholder: '搜尋地址、地名或區域',
    clear: '清除搜尋',
    areas: '地區',
    boxes: 'ｉ郵箱',
    areaCount: (count: number) => `${count.toLocaleString()} 個`,
    showAll: (count: number) => `查看全部 ${count.toLocaleString()} 個結果`,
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
    inArea: (label: string) => label,
    count: (count: number) => `${count.toLocaleString()} 個據點`,
    atSamePlace: (count: number) => `同一地點的 ${count} 個ｉ郵箱`,
    tooMany: '放大地圖或定位，就會列出附近的ｉ郵箱。',
    emptyView: '這個範圍內沒有ｉ郵箱。',
    zoomOut: '縮小地圖看看',
    loadError: '無法載入ｉ郵箱資料。',
    retry: '重試',
    clearArea: (label: string) => `清除地區：${label}`,
    truncated: (shown: number, total: number) => `顯示最近的 ${shown} 個，共 ${total.toLocaleString()} 個`,
  },

  distance(meters: number): string {
    const { value, unit } = roundDistance(meters);
    return unit === 'm' ? `${value} 公尺` : `${value} 公里`;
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
    free: '可用',
    full: '已滿',
    unnamedSize: '其他尺寸',
    refresh: '重新查詢即時箱格',
    loading: '查詢中…',
    updatedJustNow: '剛剛更新',
    updatedMinutesAgo: (minutes: number) => `${minutes} 分鐘前更新`,
    error: '無法取得即時箱格。',
    offline: '目前離線，連上網路後才能查詢即時箱格。',
    retry: '重試',
    empty: '這個ｉ郵箱沒有回報箱格資料。',
    sizeRow: (label: string, free: number, total: number) => `${label}：${total} 格中 ${free} 格可用`,
  },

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
    source: 'GitHub 原始碼',
    sibling: '垃圾車地圖（另一個小工具）',
  },

  about: {
    title: '關於ｉ郵箱地圖',
    body: '地圖資料取自中華郵政ｉ郵箱位置查詢系統。點選地圖上的ｉ郵箱或列表，即可查看地址與即時可用箱格。',
    note: '位置資料每月更新一次；箱格數量在打開ｉ郵箱時即時查詢。',
    unofficial: '本站為非官方的社群工具，與中華郵政無關。',
    close: '關閉',
    links: '延伸連結',
  },

  share: {
    siteTitle: '台灣ｉ郵箱地圖',
    siteText: '找附近有空箱的ｉ郵箱',
  },

  map: {
    label: '地圖',
    zoomIn: '放大',
    zoomOut: '縮小',
  },
} as const;
