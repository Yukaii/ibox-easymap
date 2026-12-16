import type { Messages } from './zh-TW';

const num = (n: number) => n.toLocaleString('ko');

export const ko: Messages = {
  appName: 'i-Box 지도',
  documentTitle: '대만 i-Box 지도: 중화우정 택배 보관함',
  description: '대만 전역의 중화우정 i-Box 택배 보관함 위치, 주소, 실시간 빈 칸을 지도에서 확인하세요. 오프라인에서도 사용할 수 있습니다.',

  search: {
    label: 'i-Box 검색',
    placeholder: '주소, 장소 또는 지역 검색',
    clear: '검색어 지우기',
    areas: '지역',
    boxes: 'i-Box',
    areaCount: (count) => `${num(count)}곳`,
    showAll: (count) => `결과 ${num(count)}개 모두 보기`,
    noMatch: (query) => `“${query}”에 대한 결과가 없습니다`,
    noMatchHint: '도로, 구 또는 우체국 이름을 영어나 중국어로 입력해 보세요.',
    resultsFor: (query) => `“${query}” 검색 결과`,
  },

  locate: {
    cta: '가장 가까운 i-Box 찾기',
    button: '내 위치 표시',
    locating: '위치 확인 중…',
    hint: '주소, 시·현 또는 구 이름으로 검색할 수도 있습니다.',
    denied: '위치 권한이 없습니다. 브라우저 설정에서 허용하거나 주소로 검색하세요.',
    unavailable: '지금은 위치를 확인할 수 없습니다. 잠시 후 다시 시도하거나 주소로 검색하세요.',
    youAreHere: '내 위치',
  },

  list: {
    nearYou: '내 주변 i-Box',
    nearMap: '지도 중심 근처',
    count: (count) => `${num(count)}곳`,
    atSamePlace: (count) => `같은 장소의 i-Box ${count}대`,
    tooMany: '지도를 확대하거나 내 위치를 사용하면 주변 i-Box 목록이 표시됩니다.',
    emptyView: '이 범위에는 i-Box가 없습니다.',
    loadError: 'i-Box 데이터를 불러오지 못했습니다.',
    retry: '다시 시도',
    clearArea: (label) => `지역 해제: ${label}`,
    truncated: (shown, total) => `전체 ${num(total)}곳 중 가까운 ${shown}곳 표시`,
  },

  detail: {
    back: '목록으로',
    navigate: '길찾기',
    appleMaps: 'Apple 지도',
    share: '공유',
    official: '공식 사이트',
    linkCopied: '링크를 복사했습니다',
    copyFailed: '링크를 복사하지 못했습니다',
    shareText: (name, address) => `${name}\n${address}`,
    fromYou: (distance) => `${distance} 거리`,
  },

  availability: {
    title: '실시간 빈 칸',
    summary: (free, total) => `${total}칸 중 ${free}칸 사용 가능`,
    full: '만석',
    unnamedSize: '기타 크기',
    refresh: '빈 칸 새로고침',
    loading: '확인 중…',
    updatedJustNow: '방금 업데이트됨',
    updatedAgo: (ago) => `${ago} 업데이트됨`,
    error: '실시간 빈 칸 정보를 가져오지 못했습니다.',
    offline: '오프라인 상태입니다. 인터넷에 연결하면 빈 칸을 확인할 수 있습니다.',
    retry: '다시 시도',
    empty: '이 i-Box는 칸 정보를 제공하지 않습니다.',
    sizeRow: (label, free, total) => `${label}: ${total}칸 중 ${free}칸 사용 가능`,
  },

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

  sheet: {
    label: 'i-Box 목록 및 상세 정보',
    handle: '패널 높이 조절',
  },

  menu: {
    open: '메뉴',
    about: 'i-Box 지도 정보',
    shareSite: '이 사이트 공유',
    appearance: '화면',
    themes: { system: '자동', light: '라이트', dark: '다크' },
    language: '언어',
    source: 'GitHub 소스 코드',
    sibling: '쓰레기차 지도 (자매 도구)',
    privacy: '개인정보 처리방침',
  },

  about: {
    title: 'i-Box 지도 정보',
    body: '위치 정보는 중화우정 i-Box 검색 시스템에서 가져옵니다. 지도나 목록에서 i-Box를 누르면 주소와 실시간 빈 칸을 볼 수 있습니다.',
    note: '위치 정보는 매월 업데이트되며, 빈 칸 수는 i-Box를 열 때 실시간으로 조회합니다.',
    translation: '이름과 주소는 중화우정의 공식 영문 도로·행정구역 이름으로 표기합니다. 정확히 옮길 수 없는 부분은 중국어로 표시하며, 아래에 항상 중국어 원문을 함께 보여 줍니다.',
    unofficial: '이 사이트는 비공식 커뮤니티 도구이며 중화우정과 관련이 없습니다.',
    privacy: '개인정보 처리방침 (영어·중국어)',
    close: '닫기',
  },

  share: {
    siteTitle: '대만 i-Box 지도',
    siteText: '빈 칸이 있는 가까운 i-Box 찾기',
  },

  pwa: {
    offlineReady: '이제 오프라인에서도 사용할 수 있습니다',
    updateAvailable: '새 버전이 있습니다!',
    reload: '새로고침',
    close: '닫기',
    installClose: '설치 안내 닫기',
    installTitle: '홈 화면에 추가',
    installSubtitle: '오프라인에서도 i-Box 위치 확인',
    installing: '설치 중…',
    install: '설치',
  },

  sizeNeed: {
    legend: '필요한 보관함 크기',
    label: '크기',
    any: '전체',
    hint: (cm) => `${cm} cm 이하 (더 큰 보관함 포함)`,
    sortNote: '빈 칸 있는 곳 먼저',
    refresh: '목록의 빈 칸 다시 조회',
    freeCount: (free) => `${num(free)}칸`,
    full: '만석',
    none: '해당 크기 없음',
    unknownLabel: '빈 칸 정보를 가져올 수 없음',
    loadingLabel: '빈 칸 조회 중',
    rowLabel: (size, free) => (free > 0 ? `${size} 이상: 빈 칸 ${num(free)}개` : `${size} 이상: 만석`),
    noneLabel: (size) => `${size} 이상 보관함 없음`,
    matches: '해당',
  },

  favourites: {
    title: '즐겨찾기',
    nearby: '주변',
    add: '즐겨찾기에 추가',
    remove: '즐겨찾기에서 삭제',
    added: '즐겨찾기에 추가했습니다',
    removed: '즐겨찾기에서 삭제했습니다',
    retired: '운영 종료',
    retiredName: (id) => `i-Box (번호 ${id})`,
    retiredHint: '최신 데이터에 없음',
    removeRetired: (name) => `즐겨찾기에서 삭제: ${name}`,
  },

  dataUpdated: (date) => `위치 데이터 업데이트 ${date}`,

  map: {
    label: '지도',
    controls: {
      zoomIn: '확대',
      zoomOut: '축소',
      resetBearing: '드래그하여 지도 회전, 클릭하면 북쪽으로',
      findMyLocation: '내 위치 찾기',
      locationNotAvailable: '위치를 확인할 수 없음',
      toggleAttribution: '지도 출처 표시/숨기기',
      mapFeedback: '지도 피드백',
    },
  },
};
