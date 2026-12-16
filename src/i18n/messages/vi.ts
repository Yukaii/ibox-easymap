import type { Messages } from './zh-TW';

const num = (n: number) => n.toLocaleString('vi');

export const vi: Messages = {
  appName: 'Bản đồ i-Box',
  documentTitle: 'Bản đồ i-Box Đài Loan: tủ nhận hàng của Bưu điện Chunghwa',
  description: 'Tìm mọi tủ nhận hàng i-Box của Bưu điện Chunghwa tại Đài Loan trên bản đồ, kèm địa chỉ và số ô còn trống theo thời gian thực. Dùng được khi ngoại tuyến.',

  search: {
    label: 'Tìm i-Box',
    placeholder: 'Tìm địa chỉ, địa điểm hoặc khu vực',
    clear: 'Xóa tìm kiếm',
    areas: 'Khu vực',
    boxes: 'i-Box',
    areaCount: (count) => num(count),
    showAll: (count) => `Xem tất cả ${num(count)} kết quả`,
    noMatch: (query) => `Không tìm thấy “${query}”`,
    noMatchHint: 'Thử tên đường, quận hoặc bưu điện, bằng tiếng Anh hoặc tiếng Trung.',
    resultsFor: (query) => `Kết quả cho “${query}”`,
  },

  locate: {
    cta: 'Tìm i-Box gần nhất',
    button: 'Hiện vị trí của tôi',
    locating: 'Đang định vị…',
    hint: 'Hoặc tìm theo địa chỉ, thành phố hay quận.',
    denied: 'Chưa cho phép truy cập vị trí. Hãy bật trong cài đặt trình duyệt, hoặc tìm theo địa chỉ.',
    unavailable: 'Hiện chưa lấy được vị trí. Hãy thử lại sau, hoặc tìm theo địa chỉ.',
    youAreHere: 'Vị trí của bạn',
  },

  list: {
    nearYou: 'i-Box gần bạn',
    nearMap: 'Gần giữa bản đồ',
    count: (count) => `${num(count)} địa điểm`,
    atSamePlace: (count) => `${count} i-Box tại điểm này`,
    tooMany: 'Phóng to bản đồ hoặc dùng vị trí của bạn để xem các i-Box gần đó.',
    emptyView: 'Không có i-Box trong khu vực này.',
    loadError: 'Không tải được dữ liệu i-Box.',
    retry: 'Thử lại',
    clearArea: (label) => `Bỏ khu vực: ${label}`,
    truncated: (shown, total) => `Hiển thị ${shown} điểm gần nhất trong ${num(total)}`,
  },

  detail: {
    back: 'Quay lại danh sách',
    navigate: 'Chỉ đường',
    appleMaps: 'Apple Maps',
    share: 'Chia sẻ',
    official: 'Trang chính thức',
    linkCopied: 'Đã sao chép liên kết',
    copyFailed: 'Không sao chép được liên kết',
    shareText: (name, address) => `${name}\n${address}`,
    fromYou: (distance) => `Cách bạn ${distance}`,
  },

  availability: {
    title: 'Ô trống theo thời gian thực',
    summary: (free, total) => `${free} / ${total} ô trống`,
    full: 'Đã đầy',
    unnamedSize: 'Cỡ khác',
    refresh: 'Cập nhật số ô trống',
    loading: 'Đang kiểm tra…',
    updatedJustNow: 'Vừa cập nhật',
    updatedAgo: (ago) => `Cập nhật ${ago}`,
    error: 'Không lấy được số ô trống.',
    offline: 'Bạn đang ngoại tuyến. Hãy kết nối mạng để kiểm tra số ô trống.',
    retry: 'Thử lại',
    empty: 'i-Box này không báo dữ liệu ô tủ.',
    sizeRow: (label, free, total) => `${label}: còn ${free} trên ${total} ô`,
  },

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

  sheet: {
    label: 'Danh sách và chi tiết i-Box',
    handle: 'Đổi chiều cao bảng',
  },

  menu: {
    open: 'Menu',
    about: 'Giới thiệu Bản đồ i-Box',
    shareSite: 'Chia sẻ trang này',
    appearance: 'Giao diện',
    themes: { system: 'Tự động', light: 'Sáng', dark: 'Tối' },
    language: 'Ngôn ngữ',
    source: 'Mã nguồn trên GitHub',
    sibling: 'Bản đồ xe rác (công cụ khác)',
    privacy: 'Chính sách quyền riêng tư',
  },

  about: {
    title: 'Giới thiệu Bản đồ i-Box',
    body: 'Dữ liệu vị trí lấy từ hệ thống tra cứu i-Box của Bưu điện Chunghwa. Chạm vào một i-Box trên bản đồ hoặc trong danh sách để xem địa chỉ và số ô trống theo thời gian thực.',
    note: 'Dữ liệu vị trí được cập nhật hằng tháng; số ô trống được kiểm tra trực tiếp khi bạn mở một i-Box.',
    translation: 'Tên và địa chỉ được viết theo cách phiên âm chính thức của Bưu điện Chunghwa cho tên đường và quận; phần nào không dịch chắc chắn được thì giữ nguyên tiếng Trung. Bản gốc tiếng Trung luôn hiện bên dưới.',
    unofficial: 'Đây là công cụ cộng đồng không chính thức, không liên quan đến Bưu điện Chunghwa.',
    privacy: 'Chính sách quyền riêng tư (tiếng Anh)',
    close: 'Đóng',
  },

  share: {
    siteTitle: 'Bản đồ i-Box Đài Loan',
    siteText: 'Tìm i-Box gần bạn còn ô trống',
  },

  pwa: {
    offlineReady: 'Đã sẵn sàng dùng ngoại tuyến',
    updateAvailable: 'Có phiên bản mới!',
    reload: 'Tải lại',
    close: 'Đóng',
    installClose: 'Đóng lời mời cài đặt',
    installTitle: 'Thêm vào màn hình chính',
    installSubtitle: 'Xem vị trí i-Box cả khi ngoại tuyến',
    installing: 'Đang cài đặt…',
    install: 'Cài đặt',
  },

  sizeNeed: {
    legend: 'Cỡ ngăn tủ cần dùng',
    label: 'Cỡ',
    any: 'Tất cả',
    hint: (cm) => `Tối đa ${cm} cm (tính cả ngăn lớn hơn)`,
    sortNote: 'nơi còn trống xếp trước',
    refresh: 'Kiểm tra lại ngăn trống trong danh sách',
    freeCount: (free) => `${num(free)} trống`,
    full: 'Đã đầy',
    none: 'Không có cỡ này',
    unknownLabel: 'Không lấy được số ngăn trống',
    loadingLabel: 'Đang kiểm tra ngăn trống',
    rowLabel: (size, free) => (free > 0 ? `${size} trở lên: ${num(free)} trống` : `${size} trở lên: đã đầy`),
    noneLabel: (size) => `Không có ngăn ${size} trở lên`,
    matches: 'Phù hợp',
  },

  favourites: {
    title: 'Đã lưu',
    nearby: 'Gần đây',
    add: 'Lưu',
    remove: 'Bỏ lưu',
    added: 'Đã lưu',
    removed: 'Đã bỏ lưu',
    retired: 'Ngừng hoạt động',
    retiredName: (id) => `i-Box #${id}`,
    retiredHint: 'Không còn trong dữ liệu mới nhất',
    removeRetired: (name) => `Bỏ lưu: ${name}`,
  },

  dataUpdated: (date) => `Dữ liệu vị trí cập nhật ${date}`,

  map: {
    label: 'Bản đồ',
    controls: {
      zoomIn: 'Phóng to',
      zoomOut: 'Thu nhỏ',
      resetBearing: 'Kéo để xoay bản đồ, nhấn để về hướng bắc',
      findMyLocation: 'Tìm vị trí của tôi',
      locationNotAvailable: 'Không xác định được vị trí',
      toggleAttribution: 'Hiện hoặc ẩn nguồn bản đồ',
      mapFeedback: 'Góp ý về bản đồ',
    },
  },
};
