import type { Messages } from './zh-TW';

export const id: Messages = {
  appName: 'Peta i-Box',
  documentTitle: 'Peta i-Box Taiwan: loker paket Chunghwa Post',
  description: 'Temukan semua loker paket i-Box Chunghwa Post di Taiwan pada peta, lengkap dengan alamat dan ketersediaan loker secara langsung. Bisa dipakai offline.',
  language: { label: 'Bahasa' },
  sizes: {
    '900x500x470': 'Jumbo',
    '500x500x470': 'XL',
    '340x310x470': 'L+',
    '340x270x470': 'L',
    '340x240x470': 'M Lebar',
    '340x170x470': 'M',
    '340x120x470': 'Tipis',
    '140x170x470': 'S',
  },
  generation: (generation) => `Generasi ${generation}`,
  unknownGeneration: '',
};
