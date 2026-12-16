import type { Messages } from './zh-TW';

export const vi: Messages = {
  appName: 'Bản đồ i-Box',
  documentTitle: 'Bản đồ i-Box Đài Loan: tủ nhận hàng của Bưu điện Chunghwa',
  description: 'Tìm mọi tủ nhận hàng i-Box của Bưu điện Chunghwa tại Đài Loan trên bản đồ, kèm địa chỉ và số ô còn trống theo thời gian thực. Dùng được khi ngoại tuyến.',
  language: { label: 'Ngôn ngữ' },
  sizes: {
    '900x500x470': 'Siêu lớn',
    '500x500x470': 'XL',
    '340x310x470': 'L+',
    '340x270x470': 'L',
    '340x240x470': 'M rộng',
    '340x170x470': 'M',
    '340x120x470': 'Mỏng',
    '140x170x470': 'S',
  },
  generation: (generation) => `Thế hệ ${generation}`,
  unknownGeneration: '',
};
