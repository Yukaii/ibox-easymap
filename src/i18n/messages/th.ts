import type { Messages } from './zh-TW';

const num = (n: number) => n.toLocaleString('th');

export const th: Messages = {
  appName: 'แผนที่ i-Box',
  documentTitle: 'แผนที่ i-Box ไต้หวัน: ตู้รับพัสดุของไปรษณีย์จงหัว',
  description: 'ค้นหาตู้รับพัสดุ i-Box ของไปรษณีย์จงหัวทั่วไต้หวันบนแผนที่ พร้อมที่อยู่และจำนวนช่องว่างแบบเรียลไทม์ ใช้งานแบบออฟไลน์ได้',

  search: {
    label: 'ค้นหา i-Box',
    placeholder: 'ค้นหาที่อยู่ สถานที่ หรือพื้นที่',
    clear: 'ล้างการค้นหา',
    areas: 'พื้นที่',
    boxes: 'i-Box',
    areaCount: (count) => `${num(count)} แห่ง`,
    showAll: (count) => `ดูผลลัพธ์ทั้งหมด ${num(count)} รายการ`,
    noMatch: (query) => `ไม่พบ “${query}”`,
    noMatchHint: 'ลองค้นหาด้วยชื่อถนน เขต หรือที่ทำการไปรษณีย์ เป็นภาษาอังกฤษหรือภาษาจีน',
    resultsFor: (query) => `ผลการค้นหา “${query}”`,
  },

  locate: {
    cta: 'ค้นหา i-Box ที่ใกล้ที่สุด',
    button: 'แสดงตำแหน่งของฉัน',
    locating: 'กำลังหาตำแหน่ง…',
    hint: 'หรือค้นหาด้วยที่อยู่ เมือง หรือเขต',
    denied: 'ไม่ได้รับอนุญาตให้เข้าถึงตำแหน่ง อนุญาตได้ในการตั้งค่าเบราว์เซอร์ หรือค้นหาด้วยที่อยู่',
    unavailable: 'ยังหาตำแหน่งของคุณไม่ได้ ลองใหม่ภายหลัง หรือค้นหาด้วยที่อยู่',
    youAreHere: 'ตำแหน่งของคุณ',
  },

  list: {
    nearYou: 'i-Box ใกล้คุณ',
    nearMap: 'ใกล้กึ่งกลางแผนที่',
    count: (count) => `${num(count)} แห่ง`,
    atSamePlace: (count) => `i-Box ${count} ตู้ที่จุดนี้`,
    tooMany: 'ซูมแผนที่หรือใช้ตำแหน่งของคุณเพื่อดูรายการ i-Box ใกล้เคียง',
    emptyView: 'ไม่มี i-Box ในบริเวณนี้',
    loadError: 'โหลดข้อมูล i-Box ไม่ได้',
    retry: 'ลองอีกครั้ง',
    clearArea: (label) => `ล้างพื้นที่: ${label}`,
    truncated: (shown, total) => `แสดง ${shown} แห่งที่ใกล้ที่สุดจากทั้งหมด ${num(total)} แห่ง`,
  },

  detail: {
    back: 'กลับไปที่รายการ',
    navigate: 'นำทาง',
    appleMaps: 'Apple Maps',
    share: 'แชร์',
    official: 'เว็บไซต์ทางการ',
    linkCopied: 'คัดลอกลิงก์แล้ว',
    copyFailed: 'คัดลอกลิงก์ไม่ได้',
    shareText: (name, address) => `${name}\n${address}`,
    fromYou: (distance) => `ห่างจากคุณ ${distance}`,
  },

  availability: {
    title: 'ช่องว่างแบบเรียลไทม์',
    summary: (free, total) => `ว่าง ${free} / ${total} ช่อง`,
    full: 'เต็ม',
    unnamedSize: 'ขนาดอื่น',
    refresh: 'รีเฟรชช่องว่าง',
    loading: 'กำลังตรวจสอบ…',
    updatedJustNow: 'อัปเดตเมื่อสักครู่',
    updatedAgo: (ago) => `อัปเดต${ago}`,
    error: 'ดึงข้อมูลช่องว่างไม่ได้',
    offline: 'คุณออฟไลน์อยู่ เชื่อมต่ออินเทอร์เน็ตเพื่อตรวจสอบช่องว่าง',
    retry: 'ลองอีกครั้ง',
    empty: 'i-Box นี้ไม่ได้รายงานข้อมูลช่องเก็บ',
    sizeRow: (label, free, total) => `${label}: ว่าง ${free} จาก ${total} ช่อง`,
  },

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

  sheet: {
    label: 'รายการและรายละเอียด i-Box',
    handle: 'ปรับความสูงแผง',
  },

  menu: {
    open: 'เมนู',
    about: 'เกี่ยวกับแผนที่ i-Box',
    shareSite: 'แชร์เว็บไซต์นี้',
    appearance: 'รูปแบบการแสดงผล',
    themes: { system: 'อัตโนมัติ', light: 'สว่าง', dark: 'มืด' },
    language: 'ภาษา',
    source: 'ซอร์สโค้ดบน GitHub',
    sibling: 'แผนที่รถขยะ (เครื่องมืออื่น)',
    privacy: 'นโยบายความเป็นส่วนตัว',
  },

  about: {
    title: 'เกี่ยวกับแผนที่ i-Box',
    body: 'ข้อมูลตำแหน่งมาจากระบบค้นหา i-Box ของไปรษณีย์จงหัว แตะ i-Box บนแผนที่หรือในรายการเพื่อดูที่อยู่และช่องว่างแบบเรียลไทม์',
    note: 'ข้อมูลตำแหน่งอัปเดตทุกเดือน ส่วนจำนวนช่องว่างจะตรวจสอบสดเมื่อคุณเปิด i-Box',
    translation: 'ชื่อและที่อยู่เขียนด้วยชื่อถนนและเขตภาษาอังกฤษอย่างเป็นทางการของไปรษณีย์จงหัว ส่วนที่แปลให้แน่นอนไม่ได้จะแสดงเป็นภาษาจีน และแสดงต้นฉบับภาษาจีนไว้ด้านล่างเสมอ',
    unofficial: 'เว็บไซต์นี้เป็นเครื่องมือชุมชนที่ไม่เป็นทางการ และไม่เกี่ยวข้องกับไปรษณีย์จงหัว',
    privacy: 'นโยบายความเป็นส่วนตัว (ภาษาอังกฤษ)',
    close: 'ปิด',
  },

  share: {
    siteTitle: 'แผนที่ i-Box ไต้หวัน',
    siteText: 'ค้นหา i-Box ใกล้คุณที่ยังมีช่องว่าง',
  },

  pwa: {
    offlineReady: 'พร้อมใช้งานแบบออฟไลน์แล้ว',
    updateAvailable: 'มีเวอร์ชันใหม่!',
    reload: 'โหลดใหม่',
    close: 'ปิด',
    installClose: 'ปิดคำแนะนำการติดตั้ง',
    installTitle: 'เพิ่มไปยังหน้าจอหลัก',
    installSubtitle: 'ดูตำแหน่ง i-Box ได้แม้ออฟไลน์',
    installing: 'กำลังติดตั้ง…',
    install: 'ติดตั้ง',
  },

  sizeNeed: {
    legend: 'ขนาดช่องที่ต้องการ',
    label: 'ขนาด',
    any: 'ทุกขนาด',
    hint: (cm) => `ไม่เกิน ${cm} ซม. (นับช่องที่ใหญ่กว่าด้วย)`,
    sortNote: 'ตู้ที่มีช่องว่างขึ้นก่อน',
    refresh: 'ตรวจสอบช่องว่างในรายการอีกครั้ง',
    freeCount: (free) => `ว่าง ${num(free)}`,
    full: 'เต็ม',
    none: 'ไม่มีขนาดนี้',
    unknownLabel: 'ดูช่องว่างไม่ได้',
    loadingLabel: 'กำลังตรวจสอบช่องว่าง',
    rowLabel: (size, free) => (free > 0 ? `${size} ขึ้นไป: ว่าง ${num(free)} ช่อง` : `${size} ขึ้นไป: เต็ม`),
    noneLabel: (size) => `ไม่มีช่อง ${size} หรือใหญ่กว่า`,
    matches: 'พอดี',
  },

  favourites: {
    title: 'ที่บันทึกไว้',
    nearby: 'ใกล้เคียง',
    add: 'บันทึก',
    remove: 'ลบออกจากที่บันทึกไว้',
    added: 'บันทึกแล้ว',
    removed: 'ลบออกจากที่บันทึกไว้แล้ว',
    retired: 'เลิกใช้แล้ว',
    retiredName: (id) => `i-Box #${id}`,
    retiredHint: 'ไม่มีในข้อมูลล่าสุดแล้ว',
    removeRetired: (name) => `ลบออกจากที่บันทึกไว้: ${name}`,
  },

  dataUpdated: (date) => `อัปเดตข้อมูลตำแหน่งเมื่อ ${date}`,

  map: {
    label: 'แผนที่',
    controls: {
      zoomIn: 'ซูมเข้า',
      zoomOut: 'ซูมออก',
      resetBearing: 'ลากเพื่อหมุนแผนที่ คลิกเพื่อหันกลับทิศเหนือ',
      findMyLocation: 'ค้นหาตำแหน่งของฉัน',
      locationNotAvailable: 'ไม่พบตำแหน่ง',
      toggleAttribution: 'แสดงหรือซ่อนแหล่งที่มาของแผนที่',
      mapFeedback: 'แจ้งปัญหาแผนที่',
    },
  },
};
