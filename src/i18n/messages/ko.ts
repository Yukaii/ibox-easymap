import type { Messages } from './zh-TW';

export const ko: Messages = {
  appName: 'i-Box 지도',
  documentTitle: '대만 i-Box 지도: 중화우정 택배 보관함',
  description: '대만 전역의 중화우정 i-Box 택배 보관함 위치, 주소, 실시간 빈 칸을 지도에서 확인하세요. 오프라인에서도 사용할 수 있습니다.',
  language: { label: '언어' },
  sizes: {
    '900x500x470': '초대형',
    '500x500x470': 'XL',
    '340x310x470': 'L+',
    '340x270x470': 'L',
    '340x240x470': '와이드 M',
    '340x170x470': 'M',
    '340x120x470': '슬림',
    '140x170x470': 'S',
  },
  generation: (generation) => `${generation}세대`,
  unknownGeneration: '',
};
