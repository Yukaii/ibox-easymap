import type { Messages } from './zh-TW';

const num = (n: number) => n.toLocaleString('en');
const plural = (count: number, one: string, many: string) => `${num(count)} ${count === 1 ? one : many}`;

export const en: Messages = {
  appName: 'i-Box Map',
  documentTitle: 'i-Box Map Taiwan: Chunghwa Post parcel lockers',
  description: 'Find every Chunghwa Post i-Box parcel locker in Taiwan on a map, with addresses and live compartment availability. Works offline.',

  search: {
    label: 'Search i-Boxes',
    placeholder: 'Search an address, place or area',
    clear: 'Clear search',
    areas: 'Areas',
    boxes: 'i-Boxes',
    areaCount: (count) => num(count),
    showAll: (count) => `See all ${plural(count, 'result', 'results')}`,
    noMatch: (query) => `No results for “${query}”`,
    noMatchHint: 'Try a road, district or post office name, in English or Chinese.',
    resultsFor: (query) => `Results for “${query}”`,
  },

  locate: {
    cta: 'Find the nearest i-Box',
    button: 'Show my location',
    locating: 'Locating…',
    hint: 'Or search for an address, city or district.',
    denied: 'Location access is off. Allow it in your browser settings, or search for an address.',
    unavailable: 'Your location isn’t available right now. Try again later, or search for an address.',
    youAreHere: 'You are here',
  },

  list: {
    nearYou: 'i-Boxes near you',
    nearMap: 'Near the map centre',
    count: (count) => plural(count, 'location', 'locations'),
    atSamePlace: (count) => `${count} i-Boxes at this spot`,
    tooMany: 'Zoom in or use your location to list nearby i-Boxes.',
    emptyView: 'No i-Boxes in this area.',
    loadError: 'Couldn’t load the i-Box data.',
    retry: 'Try again',
    clearArea: (label) => `Clear area: ${label}`,
    truncated: (shown, total) => `Showing the nearest ${shown} of ${num(total)}`,
  },

  detail: {
    back: 'Back to list',
    navigate: 'Directions',
    appleMaps: 'Apple Maps',
    share: 'Share',
    official: 'Official site',
    linkCopied: 'Link copied',
    copyFailed: 'Couldn’t copy the link',
    shareText: (name, address) => `${name}\n${address}`,
    fromYou: (distance) => `${distance} away`,
  },

  availability: {
    title: 'Live availability',
    summary: (free, total) => `${free} / ${total} free`,
    full: 'Full',
    unnamedSize: 'Other size',
    refresh: 'Refresh availability',
    loading: 'Checking…',
    updatedJustNow: 'Updated just now',
    updatedAgo: (ago) => `Updated ${ago}`,
    error: 'Couldn’t get live availability.',
    offline: 'You’re offline. Connect to the internet to check availability.',
    retry: 'Try again',
    empty: 'This i-Box doesn’t report its compartments.',
    sizeRow: (label, free, total) => `${label}: ${free} of ${total} free`,
  },

  sizes: {
    '900x500x470': 'Jumbo',
    '500x500x470': 'XL',
    '340x310x470': 'L+',
    '340x270x470': 'L',
    '340x240x470': 'Wide M',
    '340x170x470': 'M',
    '340x120x470': 'Slim',
    '140x170x470': 'S',
  },
  generation: (generation) => `Gen ${generation}`,

  sheet: {
    label: 'i-Box list and details',
    handle: 'Resize panel',
  },

  menu: {
    open: 'Menu',
    about: 'About i-Box Map',
    shareSite: 'Share this site',
    appearance: 'Appearance',
    themes: { system: 'Auto', light: 'Light', dark: 'Dark' },
    language: 'Language',
    source: 'Source on GitHub',
    sibling: 'Garbage Truck Map (another tool)',
    privacy: 'Privacy policy',
  },

  about: {
    title: 'About i-Box Map',
    body: 'Locations come from Chunghwa Post’s i-Box locator. Tap an i-Box on the map or in the list to see its address and live compartment availability.',
    note: 'Locations are updated monthly; compartment counts are checked live when you open an i-Box.',
    translation: 'Names and addresses are romanised with Chunghwa Post’s official road and district names; anything that can’t be translated reliably is shown in Chinese. The Chinese original is always shown underneath.',
    unofficial: 'This is an unofficial community tool, not affiliated with Chunghwa Post.',
    privacy: 'Privacy policy: what this site collects',
    close: 'Close',
  },

  share: {
    siteTitle: 'i-Box Map Taiwan',
    siteText: 'Find a nearby i-Box parcel locker with free space',
  },

  pwa: {
    offlineReady: 'Ready to work offline',
    updateAvailable: 'A new version is available!',
    reload: 'Reload',
    close: 'Close',
    installClose: 'Close install prompt',
    installTitle: 'Add to Home Screen',
    installSubtitle: 'Browse i-Box locations even offline',
    installing: 'Installing…',
    install: 'Install',
  },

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

  dataUpdated: (date) => `Locations updated ${date}`,

  map: {
    label: 'Map',
    controls: {
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      resetBearing: 'Drag to rotate the map, click to reset north',
      findMyLocation: 'Find my location',
      locationNotAvailable: 'Location not available',
      toggleAttribution: 'Show or hide map credits',
      mapFeedback: 'Map feedback',
    },
  },
};
