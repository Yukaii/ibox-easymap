import type { Messages } from './zh-TW';

const num = (n: number) => n.toLocaleString('id');

export const id: Messages = {
  appName: 'Peta i-Box',
  documentTitle: 'Peta i-Box Taiwan: loker paket Chunghwa Post',
  description: 'Temukan semua loker paket i-Box Chunghwa Post di Taiwan pada peta, lengkap dengan alamat dan ketersediaan loker secara langsung. Bisa dipakai offline.',

  search: {
    label: 'Cari i-Box',
    placeholder: 'Cari alamat, tempat, atau wilayah',
    clear: 'Hapus pencarian',
    areas: 'Wilayah',
    boxes: 'i-Box',
    areaCount: (count) => num(count),
    showAll: (count) => `Lihat semua ${num(count)} hasil`,
    noMatch: (query) => `Tidak ada hasil untuk “${query}”`,
    noMatchHint: 'Coba nama jalan, distrik, atau kantor pos, dalam bahasa Inggris atau Mandarin.',
    resultsFor: (query) => `Hasil untuk “${query}”`,
  },

  locate: {
    cta: 'Cari i-Box terdekat',
    button: 'Tampilkan lokasi saya',
    locating: 'Mencari lokasi…',
    hint: 'Atau cari alamat, kota, atau distrik.',
    denied: 'Akses lokasi tidak diizinkan. Izinkan di pengaturan browser, atau cari alamat.',
    unavailable: 'Lokasi Anda belum bisa didapat. Coba lagi nanti, atau cari alamat.',
    youAreHere: 'Lokasi Anda',
  },

  list: {
    nearYou: 'i-Box di dekat Anda',
    nearMap: 'Dekat tengah peta',
    count: (count) => `${num(count)} lokasi`,
    atSamePlace: (count) => `${count} i-Box di titik ini`,
    tooMany: 'Perbesar peta atau gunakan lokasi Anda untuk melihat i-Box terdekat.',
    emptyView: 'Tidak ada i-Box di area ini.',
    loadError: 'Gagal memuat data i-Box.',
    retry: 'Coba lagi',
    clearArea: (label) => `Hapus wilayah: ${label}`,
    truncated: (shown, total) => `Menampilkan ${shown} terdekat dari ${num(total)}`,
  },

  detail: {
    back: 'Kembali ke daftar',
    navigate: 'Petunjuk arah',
    appleMaps: 'Apple Maps',
    share: 'Bagikan',
    official: 'Situs resmi',
    linkCopied: 'Tautan disalin',
    copyFailed: 'Gagal menyalin tautan',
    shareText: (name, address) => `${name}\n${address}`,
    fromYou: (distance) => `${distance} dari Anda`,
  },

  availability: {
    title: 'Ketersediaan langsung',
    summary: (free, total) => `${free} / ${total} kosong`,
    full: 'Penuh',
    unnamedSize: 'Ukuran lain',
    refresh: 'Perbarui ketersediaan',
    loading: 'Memeriksa…',
    updatedJustNow: 'Baru saja diperbarui',
    updatedAgo: (ago) => `Diperbarui ${ago}`,
    error: 'Gagal mendapatkan ketersediaan langsung.',
    offline: 'Anda sedang offline. Sambungkan ke internet untuk memeriksa ketersediaan.',
    retry: 'Coba lagi',
    empty: 'i-Box ini tidak melaporkan data lokernya.',
    sizeRow: (label, free, total) => `${label}: ${free} dari ${total} kosong`,
  },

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

  sheet: {
    label: 'Daftar dan detail i-Box',
    handle: 'Ubah tinggi panel',
  },

  menu: {
    open: 'Menu',
    about: 'Tentang Peta i-Box',
    shareSite: 'Bagikan situs ini',
    appearance: 'Tampilan',
    themes: { system: 'Otomatis', light: 'Terang', dark: 'Gelap' },
    language: 'Bahasa',
    source: 'Kode sumber di GitHub',
    sibling: 'Peta Truk Sampah (alat lainnya)',
    privacy: 'Kebijakan privasi',
  },

  about: {
    title: 'Tentang Peta i-Box',
    body: 'Data lokasi berasal dari sistem pencarian i-Box Chunghwa Post. Ketuk i-Box di peta atau di daftar untuk melihat alamat dan ketersediaan loker secara langsung.',
    note: 'Data lokasi diperbarui setiap bulan; jumlah loker diperiksa langsung saat Anda membuka i-Box.',
    translation: 'Nama dan alamat ditulis dengan ejaan resmi Chunghwa Post untuk nama jalan dan distrik; bagian yang tidak bisa diterjemahkan dengan pasti tetap dalam bahasa Mandarin. Teks asli Mandarin selalu ditampilkan di bawahnya.',
    unofficial: 'Ini adalah alat komunitas tidak resmi dan tidak berafiliasi dengan Chunghwa Post.',
    privacy: 'Kebijakan privasi (bahasa Inggris)',
    close: 'Tutup',
  },

  share: {
    siteTitle: 'Peta i-Box Taiwan',
    siteText: 'Cari i-Box terdekat yang masih kosong',
  },

  pwa: {
    offlineReady: 'Siap dipakai offline',
    updateAvailable: 'Versi baru tersedia!',
    reload: 'Muat ulang',
    close: 'Tutup',
    installClose: 'Tutup ajakan pemasangan',
    installTitle: 'Tambahkan ke Layar Utama',
    installSubtitle: 'Lihat lokasi i-Box meski offline',
    installing: 'Memasang…',
    install: 'Pasang',
  },

  sizeNeed: {
    legend: 'Ukuran loker yang dibutuhkan',
    label: 'Ukuran',
    any: 'Semua',
    hint: (cm) => `Maks. ${cm} cm (loker lebih besar ikut dihitung)`,
    sortNote: 'yang ada slot kosong lebih dulu',
    refresh: 'Cek ulang loker kosong di daftar',
    freeCount: (free) => `${num(free)} kosong`,
    full: 'Penuh',
    none: 'Ukuran tidak ada',
    unknownLabel: 'Info loker kosong tidak tersedia',
    loadingLabel: 'Mengecek loker kosong',
    rowLabel: (size, free) => (free > 0 ? `${size} atau lebih besar: ${num(free)} kosong` : `${size} atau lebih besar: penuh`),
    noneLabel: (size) => `Tidak ada loker ${size} atau lebih besar`,
    matches: 'Cocok',
  },

  favourites: {
    title: 'Tersimpan',
    nearby: 'Terdekat',
    add: 'Simpan',
    remove: 'Hapus dari tersimpan',
    added: 'Disimpan',
    removed: 'Dihapus dari tersimpan',
    retired: 'Tidak aktif',
    retiredName: (id) => `i-Box #${id}`,
    retiredHint: 'Tidak ada lagi di data terbaru',
    removeRetired: (name) => `Hapus dari tersimpan: ${name}`,
  },

  dataUpdated: (date) => `Data lokasi diperbarui ${date}`,

  map: {
    label: 'Peta',
    controls: {
      zoomIn: 'Perbesar',
      zoomOut: 'Perkecil',
      resetBearing: 'Seret untuk memutar peta, klik untuk kembali ke utara',
      findMyLocation: 'Temukan lokasi saya',
      locationNotAvailable: 'Lokasi tidak tersedia',
      toggleAttribution: 'Tampilkan atau sembunyikan sumber peta',
      mapFeedback: 'Masukan untuk peta',
    },
  },
};
