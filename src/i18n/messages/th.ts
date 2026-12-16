import type { Messages } from './zh-TW';

export const th: Messages = {
  appName: 'แผนที่ i-Box',
  documentTitle: 'แผนที่ i-Box ไต้หวัน: ตู้รับพัสดุของไปรษณีย์จงหัว',
  description: 'ค้นหาตู้รับพัสดุ i-Box ของไปรษณีย์จงหัวทั่วไต้หวันบนแผนที่ พร้อมที่อยู่และจำนวนช่องว่างแบบเรียลไทม์ ใช้งานแบบออฟไลน์ได้',
  language: { label: 'ภาษา' },
  sizes: {
    '900x500x470': 'ใหญ่พิเศษ',
    '500x500x470': 'XL',
    '340x310x470': 'L+',
    '340x270x470': 'L',
    '340x240x470': 'M กว้าง',
    '340x170x470': 'M',
    '340x120x470': 'แบบบาง',
    '140x170x470': 'S',
  },
  generation: (generation) => `รุ่นที่ ${generation}`,
  unknownGeneration: '',
};
