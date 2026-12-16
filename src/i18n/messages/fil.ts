import type { Messages } from './zh-TW';

const num = (n: number) => n.toLocaleString('fil');

export const fil: Messages = {
  appName: 'i-Box Map',
  documentTitle: 'i-Box Map Taiwan: mga parcel locker ng Chunghwa Post',
  description: 'Hanapin sa mapa ang lahat ng i-Box parcel locker ng Chunghwa Post sa Taiwan, kasama ang address at live na bilang ng bakanteng locker. Gumagana kahit offline.',

  search: {
    label: 'Maghanap ng i-Box',
    placeholder: 'Maghanap ng address, lugar o area',
    clear: 'I-clear ang paghahanap',
    areas: 'Mga area',
    boxes: 'Mga i-Box',
    areaCount: (count) => num(count),
    showAll: (count) => `Tingnan ang lahat ng ${num(count)} resulta`,
    noMatch: (query) => `Walang resulta para sa “${query}”`,
    noMatchHint: 'Subukan ang pangalan ng kalsada, distrito o post office, sa Ingles o Chinese.',
    resultsFor: (query) => `Mga resulta para sa “${query}”`,
  },

  locate: {
    cta: 'Hanapin ang pinakamalapit na i-Box',
    button: 'Ipakita ang lokasyon ko',
    locating: 'Hinahanap ang lokasyon…',
    hint: 'O maghanap ng address, lungsod o distrito.',
    denied: 'Hindi pinapayagan ang lokasyon. Payagan ito sa settings ng browser, o maghanap ng address.',
    unavailable: 'Hindi makuha ang lokasyon mo ngayon. Subukan ulit mamaya, o maghanap ng address.',
    youAreHere: 'Nandito ka',
  },

  list: {
    nearYou: 'Mga i-Box malapit sa iyo',
    nearMap: 'Malapit sa gitna ng mapa',
    count: (count) => `${num(count)} lokasyon`,
    atSamePlace: (count) => `${count} i-Box sa puwestong ito`,
    tooMany: 'I-zoom ang mapa o gamitin ang lokasyon mo para makita ang mga malapit na i-Box.',
    emptyView: 'Walang i-Box sa area na ito.',
    loadError: 'Hindi ma-load ang data ng i-Box.',
    retry: 'Subukan ulit',
    clearArea: (label) => `Alisin ang area: ${label}`,
    truncated: (shown, total) => `Ipinapakita ang ${shown} pinakamalapit sa ${num(total)}`,
  },

  detail: {
    back: 'Bumalik sa listahan',
    navigate: 'Direksyon',
    appleMaps: 'Apple Maps',
    share: 'I-share',
    official: 'Opisyal na site',
    linkCopied: 'Nakopya ang link',
    copyFailed: 'Hindi makopya ang link',
    shareText: (name, address) => `${name}\n${address}`,
    fromYou: (distance) => `${distance} ang layo`,
  },

  availability: {
    title: 'Live na bakante',
    summary: (free, total) => `${free} / ${total} bakante`,
    full: 'Puno',
    unnamedSize: 'Ibang laki',
    refresh: 'I-refresh ang bakante',
    loading: 'Tinitingnan…',
    updatedJustNow: 'Kaka-update lang',
    updatedAgo: (ago) => `Na-update ${ago}`,
    error: 'Hindi makuha ang live na bakante.',
    offline: 'Offline ka. Kumonekta sa internet para makita ang bakante.',
    retry: 'Subukan ulit',
    empty: 'Walang ulat ng locker ang i-Box na ito.',
    sizeRow: (label, free, total) => `${label}: ${free} sa ${total} ang bakante`,
  },

  sizes: {
    '900x500x470': 'Jumbo',
    '500x500x470': 'XL',
    '340x310x470': 'L+',
    '340x270x470': 'L',
    '340x240x470': 'Malapad na M',
    '340x170x470': 'M',
    '340x120x470': 'Manipis',
    '140x170x470': 'S',
  },
  generation: (generation) => `Ika-${generation} henerasyon`,

  sheet: {
    label: 'Listahan at detalye ng i-Box',
    handle: 'Baguhin ang taas ng panel',
  },

  menu: {
    open: 'Menu',
    about: 'Tungkol sa i-Box Map',
    shareSite: 'I-share ang site na ito',
    appearance: 'Itsura',
    themes: { system: 'Auto', light: 'Maliwanag', dark: 'Madilim' },
    language: 'Wika',
    source: 'Source code sa GitHub',
    sibling: 'Garbage Truck Map (ibang tool)',
  },

  about: {
    title: 'Tungkol sa i-Box Map',
    body: 'Galing ang mga lokasyon sa i-Box locator ng Chunghwa Post. I-tap ang isang i-Box sa mapa o sa listahan para makita ang address at live na bakante.',
    note: 'Buwanang ina-update ang mga lokasyon; tinitingnan nang live ang bilang ng locker kapag binuksan mo ang isang i-Box.',
    translation: 'Isinusulat ang mga pangalan at address gamit ang opisyal na pangalan ng kalsada at distrito ng Chunghwa Post; Chinese ang anumang hindi maisalin nang tiyak. Laging nakalagay sa ilalim ang orihinal na Chinese.',
    unofficial: 'Isa itong hindi opisyal na community tool at walang kaugnayan sa Chunghwa Post.',
    close: 'Isara',
  },

  share: {
    siteTitle: 'i-Box Map Taiwan',
    siteText: 'Maghanap ng malapit na i-Box na may bakante',
  },

  pwa: {
    offlineReady: 'Puwede nang gamitin offline',
    updateAvailable: 'May bagong bersyon!',
    reload: 'I-reload',
    close: 'Isara',
    installClose: 'Isara ang paalala sa pag-install',
    installTitle: 'Idagdag sa Home Screen',
    installSubtitle: 'Para sa mas magandang karanasan',
    featureLaunch: 'Bubukas sa isang tap, walang browser',
    featureOffline: 'Makita ang mga i-Box kahit offline',
    featureFullscreen: 'Full screen, mas malinis na itsura',
    installing: 'Ini-install…',
    install: 'I-install ngayon',
    later: 'Mamaya',
    installNote: 'Gumagana sa Chrome, Edge at Samsung Internet sa Android',
  },

  // TODO(i18n): English copy, needs a Filipino translation
  sizeNeed: {
    legend: 'Locker size you need',
    label: 'Size',
    any: 'Any',
    hint: (cm) => `Up to ${cm} cm (larger lockers count too)`,
    sortNote: 'boxes with free ones first',
    refresh: 'Check free lockers in the list again',
    freeCount: (free) => `${num(free)} free`,
    full: 'Full',
    none: 'No such size',
    unknownLabel: 'Free lockers unavailable',
    loadingLabel: 'Checking free lockers',
    rowLabel: (size, free) => (free > 0 ? `${size} or larger: ${num(free)} free` : `${size} or larger: full`),
    noneLabel: (size) => `No ${size} or larger lockers`,
    matches: 'Fits',
  },

  favourites: {
    title: 'Saved',
    nearby: 'Nearby',
    add: 'Save',
    remove: 'Remove from saved',
    added: 'Saved',
    removed: 'Removed from saved',
    retired: 'Retired',
    retiredName: (id) => `i-Box #${id}`,
    retiredHint: 'No longer in the latest data',
    removeRetired: (name) => `Remove from saved: ${name}`,
  },

  // TODO(i18n)
  dataUpdated: (date) => `Locations updated ${date}`,

  map: {
    label: 'Mapa',
  },
};
