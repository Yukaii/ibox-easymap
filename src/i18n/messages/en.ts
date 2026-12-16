import type { Messages } from './zh-TW';

export const en: Messages = {
  appName: 'i-Box Map',
  documentTitle: 'i-Box Map Taiwan: Chunghwa Post parcel lockers',
  description: 'Find every Chunghwa Post i-Box parcel locker in Taiwan on a map, with addresses and live compartment availability. Works offline.',
  language: { label: 'Language' },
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
  generation: (generation) => `Gen ${generation} locker`,
  unknownGeneration: '',
};
