import type { Messages } from './zh-TW';

const num = (n: number) => n.toLocaleString('ja');

export const ja: Messages = {
  appName: 'iBox マップ',
  documentTitle: '台湾 iBox マップ：中華郵政の宅配ロッカー',
  description: '台湾全土の中華郵政 iBox（宅配ロッカー）の場所・住所・空き状況を地図で確認できます。オフラインでも使えます。',

  search: {
    label: 'iBox を検索',
    placeholder: '住所・地名・地域で検索',
    clear: '検索をクリア',
    areas: '地域',
    boxes: 'iBox',
    areaCount: (count) => `${num(count)} か所`,
    showAll: (count) => `${num(count)} 件の結果をすべて表示`,
    noMatch: (query) => `「${query}」は見つかりませんでした`,
    noMatchHint: '道路名・区名・郵便局名で試してください（漢字でも英語でも検索できます）。',
    resultsFor: (query) => `「${query}」の検索結果`,
  },

  locate: {
    cta: '現在地から最寄りの iBox を探す',
    button: '現在地を表示',
    locating: '現在地を取得中…',
    hint: '住所・県市・区名で検索することもできます。',
    denied: '位置情報の利用が許可されていません。ブラウザの設定で許可するか、住所で検索してください。',
    unavailable: '現在地を取得できません。しばらくしてからもう一度試すか、住所で検索してください。',
    youAreHere: '現在地',
  },

  list: {
    nearYou: '近くの iBox',
    nearMap: '地図の中心付近',
    count: (count) => `${num(count)} か所`,
    atSamePlace: (count) => `同じ場所の iBox ${count} 台`,
    tooMany: '地図を拡大するか現在地を使うと、近くの iBox が一覧表示されます。',
    emptyView: 'この範囲に iBox はありません。',
    loadError: 'iBox のデータを読み込めませんでした。',
    retry: '再試行',
    clearArea: (label) => `地域を解除：${label}`,
    truncated: (shown, total) => `${num(total)} か所のうち近い ${shown} か所を表示`,
  },

  detail: {
    back: '一覧に戻る',
    navigate: '経路',
    appleMaps: 'Apple マップ',
    share: '共有',
    official: '公式サイト',
    linkCopied: 'リンクをコピーしました',
    copyFailed: 'リンクをコピーできませんでした',
    shareText: (name, address) => `${name}\n${address}`,
    fromYou: (distance) => `ここから ${distance}`,
  },

  availability: {
    title: 'リアルタイムの空き状況',
    summary: (free, total) => `${total} 室中 ${free} 室空き`,
    full: '満室',
    unnamedSize: 'その他のサイズ',
    refresh: '空き状況を更新',
    loading: '確認中…',
    updatedJustNow: 'たった今更新',
    updatedAgo: (ago) => `${ago}に更新`,
    error: '空き状況を取得できませんでした。',
    offline: 'オフラインです。インターネットに接続すると空き状況を確認できます。',
    retry: '再試行',
    empty: 'この iBox はロッカー情報を提供していません。',
    sizeRow: (label, free, total) => `${label}：${total} 室中 ${free} 室空き`,
  },

  sizes: {
    '900x500x470': '特大',
    '500x500x470': 'XL',
    '340x310x470': 'L+',
    '340x270x470': 'L',
    '340x240x470': 'ワイドM',
    '340x170x470': 'M',
    '340x120x470': '薄型',
    '140x170x470': 'S',
  },
  generation: (generation) => `第${generation}世代`,

  sheet: {
    label: 'iBox の一覧と詳細',
    handle: 'パネルの高さを調整',
  },

  menu: {
    open: 'メニュー',
    about: 'iBox マップについて',
    shareSite: 'このサイトを共有',
    appearance: '表示',
    themes: { system: '自動', light: 'ライト', dark: 'ダーク' },
    language: '言語',
    source: 'GitHub のソースコード',
    sibling: 'ゴミ収集車マップ（姉妹ツール）',
    privacy: 'プライバシーポリシー',
  },

  about: {
    title: 'iBox マップについて',
    body: '位置データは中華郵政の iBox 検索システムから取得しています。地図上の iBox か一覧をタップすると、住所とリアルタイムの空き状況を確認できます。',
    note: '位置データは毎月更新されます。空き状況は iBox を開いたときにリアルタイムで取得します。',
    translation: '場所の名前と住所は中国語の原文を日本の字体（臺→台、區→区など）で表示しています。',
    unofficial: '本サイトは非公式のコミュニティツールで、中華郵政とは関係ありません。',
    privacy: 'プライバシーポリシー（英語・中国語）',
    close: '閉じる',
  },

  share: {
    siteTitle: '台湾 iBox マップ',
    siteText: '空きのある近くの iBox を探す',
  },

  pwa: {
    offlineReady: 'オフラインで使えるようになりました',
    updateAvailable: '新しいバージョンがあります！',
    reload: '再読み込み',
    close: '閉じる',
    installClose: 'インストールの案内を閉じる',
    installTitle: 'ホーム画面に追加',
    installSubtitle: 'オフラインでも iBox の場所を確認',
    installing: 'インストール中…',
    install: 'インストール',
  },

  sizeNeed: {
    legend: '必要なロッカーのサイズ',
    label: 'サイズ',
    any: '指定なし',
    hint: (cm) => `${cm} cm 以内（大きいロッカーも含む）`,
    sortNote: '空きのある場所を優先',
    refresh: '一覧の空き状況を再確認',
    freeCount: (free) => `空き ${num(free)}`,
    full: '満室',
    none: 'このサイズなし',
    unknownLabel: '空き状況を取得できません',
    loadingLabel: '空き状況を確認中',
    rowLabel: (size, free) => (free > 0 ? `${size}以上：空き ${num(free)}` : `${size}以上：満室`),
    noneLabel: (size) => `${size}以上のロッカーなし`,
    matches: '対応',
  },

  favourites: {
    title: 'お気に入り',
    nearby: '近く',
    add: 'お気に入りに追加',
    remove: 'お気に入りから削除',
    added: 'お気に入りに追加しました',
    removed: 'お気に入りから削除しました',
    retired: '廃止',
    retiredName: (id) => `ｉ郵箱（番号 ${id}）`,
    retiredHint: '最新データにありません',
    removeRetired: (name) => `お気に入りから削除：${name}`,
  },

  dataUpdated: (date) => `位置データ更新日 ${date}`,

  map: {
    label: '地図',
    controls: {
      zoomIn: '拡大',
      zoomOut: '縮小',
      resetBearing: 'ドラッグで地図を回転、クリックで北向きに戻す',
      findMyLocation: '現在地を表示',
      locationNotAvailable: '位置情報を取得できません',
      toggleAttribution: '地図の出典を表示・非表示',
      mapFeedback: '地図のフィードバック',
    },
  },
};
