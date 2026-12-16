import type { Messages } from './zh-TW';

export const ja: Messages = {
  appName: 'iBox マップ',
  documentTitle: '台湾 iBox マップ：中華郵政の宅配ロッカー',
  description: '台湾全土の中華郵政 iBox（宅配ロッカー）の場所・住所・空き状況を地図で確認できます。オフラインでも使えます。',
  language: { label: '言語' },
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
  unknownGeneration: '',
};
