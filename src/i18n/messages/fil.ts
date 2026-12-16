import type { Messages } from './zh-TW';

export const fil: Messages = {
  appName: 'i-Box Map',
  documentTitle: 'i-Box Map Taiwan: mga parcel locker ng Chunghwa Post',
  description: 'Hanapin sa mapa ang lahat ng i-Box parcel locker ng Chunghwa Post sa Taiwan, kasama ang address at live na bilang ng bakanteng locker. Gumagana kahit offline.',
  language: { label: 'Wika' },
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
  unknownGeneration: '',
};
