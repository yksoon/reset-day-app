import type { ConsumableCategory, PresetId } from '@/types/consumable';
import type { LegalDocumentId } from '@/types/legal';
import type { BackupError } from '@/utils/backup';
import { MAX_CYCLE_DAYS, MAX_NAME_LENGTH, type DraftErrorCode } from '@/utils/consumable';
import type { DayPeriod } from '@/utils/date';
import type { NotifyDaysBefore } from '@/utils/notifications';

import type { LanguageSetting } from '../types';

/**
 * 한국어 사전 — 원본. 다른 언어 사전은 이 객체의 모양(Messages)을 그대로 따른다.
 * 값이 함수인 항목은 숫자·이름을 끼워 넣는 문구다.
 */
export const ko = {
  appName: '리셋데이',
  common: {
    cancel: '취소',
    add: '추가',
    delete: '삭제',
    close: '닫기',
    countA11y: (label: string, count: number) => `${label} ${count}개`,
    days: (days: number) => `${days}일`,
  },
  categories: {
    욕실: '욕실',
    주방: '주방',
    '생활/가전': '생활/가전',
    자동차: '자동차',
    기타: '기타',
  } satisfies Record<ConsumableCategory, string> as Record<ConsumableCategory, string>,
  allCategories: '전체',
  presets: {
    toothbrush: '칫솔',
    showerFilter: '샤워기 필터',
    kitchenSponge: '주방 수세미',
    waterFilter: '정수기 필터',
    acFilter: '에어컨 필터',
    lensCare: '렌즈 세척액/통',
    carWiper: '자동차 와이퍼',
    engineOil: '자동차 엔진오일',
  } satisfies Record<PresetId, string> as Record<PresetId, string>,
  home: {
    subtitle: '잊기 쉬운 소모품, 교체할 때 알려드려요',
    settings: '설정',
    summaryLabel: '오늘의 리셋 현황',
    summaryOverdue: (count: number) => `교체일이 지난 품목이 ${count}개 있어요`,
    summaryUrgent: (count: number) => `3일 안에 교체할 품목이 ${count}개 있어요`,
    summaryAllGood: '모든 소모품이 아직 쌩쌩해요 ✨',
    statManaged: '관리 중',
    statUrgent: '3일 이내',
    statOverdue: '교체 지남',
    presetsTitle: '원터치 추천',
    presetsHint: '탭하면 오늘 교체한 것으로 바로 등록돼요',
    presetA11y: (name: string, days: number) => `${name} ${days}일 주기 추가`,
    registered: '등록됨',
    myItems: '내 소모품',
    viewModeA11y: '보기 방식',
    viewUrgency: '임박순',
    viewCategory: '카테고리별',
    emptyTitle: '아직 등록된 소모품이 없어요',
    emptyFilteredTitle: '이 카테고리에는 품목이 없어요',
    emptyDesc: '위 추천 품목을 탭하거나\n오른쪽 아래 + 버튼으로 직접 추가해 보세요.',
    emptyFilteredDesc: '다른 카테고리를 선택하거나 새 품목을 추가해 보세요.',
    addA11y: '새 소모품 추가',
    duplicateTitle: '이미 등록된 품목',
    duplicateBody: (name: string) => `'${name}'은(는) 이미 목록에 있어요.\n하나 더 추가할까요?`,
    replaceTitle: (name: string) => `${name} 교체 완료`,
    replaceBody: (nextDate: string) =>
      `오늘 새것으로 교체했나요?\n다음 교체일은 ${nextDate}이에요.`,
    replaceConfirm: '교체 완료',
  },
  card: {
    overdueBy: (days: number) => `교체일이 ${days}일 지났어요`,
    dueToday: '오늘 교체하는 날이에요',
    dueOn: (date: string) => `${date} 교체 예정`,
    meta: (category: string, days: number) => `${category} · ${days}일 주기`,
    replaceA11y: (name: string) => `${name} 오늘 교체 완료`,
    replacedToday: '오늘 교체했어요',
    replaceToday: '오늘 교체 완료',
    buyA11y: (name: string) => `${name} 구매하기`,
    /** D-3 이하 강조 버튼 */
    buyUrgent: '⚡ 최저가로 로켓배송 받기',
    buyNormal: '최저가 보기',
    editHint: '눌러서 품목 정보를 수정할 수 있어요',
  },
  categoryHeader: {
    overdue: (count: number) => `지남 ${count}`,
    urgent: (count: number) => `임박 ${count}`,
    expandHint: '탭하면 펼쳐요',
    collapseHint: '탭하면 접어요',
  },
  form: {
    editEyebrow: '소모품 수정',
    newTitle: '새 소모품 추가',
    nameLabel: '품목 이름',
    namePlaceholder: '예: 칫솔, 공기청정기 필터',
    categoryLabel: '카테고리',
    iconLabel: '아이콘',
    iconA11y: (key: string) => `아이콘 ${key}`,
    cycleLabel: '교체 주기 (일)',
    lastReplacedLabel: '마지막 교체일',
    calendarOpenA11y: '달력에서 날짜 선택',
    calendarCloseA11y: '달력 닫기',
    today: '오늘',
    yesterday: '어제',
    weekAgo: '일주일 전',
    dateInvalid: '존재하지 않는 날짜예요.',
    dateFuture: '미래 날짜는 선택할 수 없어요.',
    nextDateLabel: '다음 교체일',
    previewInvalid: '주기와 교체일을 확인해 주세요',
    notifyHint: (time: string) => `설정한 알림 시점마다 ${time}에 알림을 보내드려요.`,
    notifyOffHint: '알림이 꺼져 있어요. 설정에서 켤 수 있어요.',
    purchaseLabel: '구매 링크 (선택)',
    purchaseHint: '비워두면 품목 이름으로 최저가 상품을 찾아드려요.',
    save: '저장하기',
    submitAdd: '추가하기',
    deleteItem: '품목 삭제',
    deleteTitle: '품목 삭제',
    deleteBody: (name: string) => `'${name}'을(를) 삭제할까요?\n예약된 알림도 함께 취소돼요.`,
  },
  draftErrors: {
    nameRequired: '품목 이름을 입력해 주세요.',
    nameTooLong: `품목 이름은 ${MAX_NAME_LENGTH}자 이내로 입력해 주세요.`,
    categoryRequired: '카테고리를 선택해 주세요.',
    cycleInvalid: '교체 주기는 1일 이상의 숫자로 입력해 주세요.',
    cycleTooLong: `교체 주기는 최대 ${MAX_CYCLE_DAYS}일까지 설정할 수 있어요.`,
    dateFormat: '마지막 교체일을 YYYY-MM-DD 형식으로 입력해 주세요.',
    dateFuture: '마지막 교체일은 오늘 이후로 설정할 수 없어요.',
  } satisfies Record<DraftErrorCode, string> as Record<DraftErrorCode, string>,
  calendar: {
    /** 일요일 시작 */
    weekdays: ['일', '월', '화', '수', '목', '금', '토'],
    prevMonth: '이전 달',
    nextMonth: '다음 달',
  },
  time: {
    periods: { am: '오전', pm: '오후' } as Record<DayPeriod, string>,
    presetLabel: (period: string, hour12: number) => `${period} ${hour12}시`,
    periodA11y: '오전 또는 오후',
    hour: '시',
    minute: '분',
    decreaseA11y: (label: string) => `${label} 줄이기`,
    increaseA11y: (label: string) => `${label} 늘리기`,
    preview: (time: string) => `선택한 알림 시점마다 ${time}에 알려드려요.`,
  },
  notifications: {
    dayLabels: { 7: '일주일 전', 3: '3일 전', 1: '하루 전', 0: '당일' } as Record<
      NotifyDaysBefore,
      string
    >,
    titleD7: (name: string) => `📦 ${name} 교체 일주일 전이에요! 미리 여분을 준비해 두세요.`,
    titleD3: (name: string) => `🛒 ${name} 교체 3일 전입니다. 새 소모품을 미리 준비해 볼까요?`,
    titleD1: (name: string) => `⏰ 내일은 ${name} 교체 날이에요!`,
    titleD0: (name: string) => `✨ 오늘은 ${name} 교체 날입니다! 상쾌하게 리셋해 보세요.`,
    dueBody: (date: string) => `교체 예정일: ${date}`,
    dDayBody: "새것으로 바꾼 뒤 앱에서 '오늘 교체 완료'를 눌러주세요.",
    channelName: '교체일 알림',
    channelDescription: '소모품 교체일과 교체 전 미리 알림을 보내드려요.',
  },
  settings: {
    title: '설정',
    themeTitle: '화면 테마',
    themeSystem: '시스템',
    themeLight: '라이트',
    themeDark: '다크',
    themeHintSystem: '기기의 라이트/다크 모드 설정을 그대로 따라가요.',
    themeHintLight: '항상 밝은 화면으로 보여드려요.',
    themeHintDark: '항상 어두운 화면으로 보여드려요.',
    languageTitle: '언어',
    /** 언어 선택 칩 라벨. 각 언어 이름은 그 언어로 쓰고, '시스템'만 현재 언어로 번역한다 */
    languageNames: {
      system: '시스템',
      ko: '한국어',
      en: 'English',
      ja: '日本語',
      zh: '中文',
    } as Record<LanguageSetting, string>,
    languageHintSystem: (current: string) =>
      `기기 언어를 따라가요 (현재: ${current}). 지원하지 않는 언어면 English로 보여드려요.`,
    languageHint: '구매 버튼은 한국어에서 쿠팡, 다른 언어에서 구글 쇼핑으로 연결돼요.',
    notificationsTitle: '푸시 알림 설정',
    notificationsSwitch: '알림 받기',
    notificationsOff: '모든 교체 알림이 꺼져 있어요',
    notifyDaysLabel: '알림 시점',
    notifyDaysMulti: '(복수 선택)',
    notifyDaysMin: '알림 시점은 최소 1개를 선택해야 해요. 알림을 모두 끄려면 위 스위치를 꺼주세요.',
    notifyTime: '알림 시간',
    notifyTimeA11y: (time: string) => `알림 시간 ${time}`,
    permissionTitle: '알림 권한이 꺼져 있어요',
    permissionBody: '기기 설정에서 리셋데이 알림을 허용해야 교체 알림을 받을 수 있어요.',
    permissionLater: '나중에',
    permissionOpen: '설정 열기',
    backupTitle: '데이터 백업 및 복원',
    backupDesc:
      '같은 OS로 기기를 바꾸면 iCloud / Google 백업으로 자동 복원돼요. 아이폰 ↔ 갤럭시처럼 OS가 바뀔 때는 아래 백업 코드를 이용하세요.',
    exportTitle: '내보내기',
    exportDesc: (count: number) => `등록된 ${count}개 품목을 백업 코드(JSON)로 만들어요.`,
    copy: '복사하기',
    share: '공유하기',
    shareTitle: '리셋데이 백업',
    copyDoneTitle: '복사 완료',
    copyDoneBody: '백업 코드가 클립보드에 복사됐어요.\n메모장이나 메신저에 붙여넣어 보관하세요.',
    copyFailTitle: '복사 실패',
    copyFailBody: '클립보드에 복사하지 못했어요. 공유하기를 이용해 주세요.',
    shareFailTitle: '공유 실패',
    shareFailBody: '공유 창을 열지 못했어요.',
    importTitle: '가져오기',
    importDesc: '백업 코드를 붙여넣으면 품목을 복원하고 알림을 다시 예약해요.',
    paste: '붙여넣기',
    restore: '복원하기',
    restoring: '복원 중…',
    clipboardEmpty: '클립보드가 비어 있어요.',
    clipboardReadFail: '클립보드를 읽지 못했어요. 직접 붙여넣어 주세요.',
    restoreConfirmTitle: '데이터 복원',
    restoreConfirmBody: (current: number, next: number) =>
      `현재 ${current}개 품목이 백업의 ${next}개 품목으로 교체돼요.\n계속할까요?`,
    restoreDoneTitle: '복원 완료',
    restoreDoneBody: (count: number) => `${count}개 품목을 불러오고 알림을 다시 예약했어요.`,
    restoreFailTitle: '복원 실패',
    restoreFailBody: '데이터를 불러오는 중 문제가 생겼어요. 다시 시도해 주세요.',
    appInfoTitle: '앱 정보',
    version: '버전',
    appInfoNote: (max: number) =>
      `리셋데이는 서버 없이 기기 안에서만 동작해요. 알림은 이 기기에 직접 예약되는 로컬 알림이라 인터넷이 없어도 울리지만, 기기 설정에서 알림을 꺼두면 받을 수 없어요. 앱을 다시 열면 모든 품목의 알림이 자동으로 다시 예약돼요. 기기 제한 때문에 가장 가까운 알림부터 최대 ${max}개까지 미리 예약해 두고, 나머지는 앱을 열 때 이어서 예약해요.`,
    guideButton: '앱 사용 가이드 보기',
    legalTitle: '약관 및 정책',
    contact: (email: string) => `문의 ${email}`,
  },
  onboarding: {
    eyebrow: '처음 오셨나요?',
    title: '리셋데이 사용 가이드',
    intro: '잊기 쉬운 소모품 교체, 이 4가지면 충분해요.',
    stepLabel: (step: number, total: number) => `${step} / ${total}`,
    start: '리셋데이 시작하기',
    steps: {
      add: {
        title: '1초 소모품 등록',
        desc: '추천 칩을 탭하면 오늘 교체한 것으로 바로 등록돼요. 다른 품목은 오른쪽 아래 + 버튼으로 추가하세요.',
      },
      remind: {
        title: '맞춤 알림 & 원터치 리셋',
        desc: '교체일이 다가오면 일주일 전·3일 전·하루 전·당일 중 원하는 때에 알려드려요. 교체했다면 버튼 하나로 다음 주기가 시작돼요.',
      },
      buy: {
        title: '최저가 구매 & 홈 화면 위젯',
        desc: '교체할 때가 되면 버튼 하나로 최저가 상품을 찾아드려요. 홈 화면 위젯에서는 앱을 열지 않고 체크할 수 있어요.',
      },
      backup: {
        title: '기기 안에 안전하게 & 1초 백업',
        desc: '회원가입 없이 모든 데이터는 이 기기에만 저장돼요. 기기를 바꿀 때는 설정에서 백업 코드를 복사해 옮기세요.',
      },
    },
    preview: {
      tapToAdd: '탭해서 추가',
      added: '등록됨',
      widgetRoutine: '오늘의 리셋',
      widgetHealthy: '관리 양호',
      widgetStreak: (days: number) => `${days}일 연속`,
      noAccount: '회원가입 없음',
      onDevice: '이 기기에만 저장',
      noServer: '서버로 보내지 않아요',
      copied: '복사됨',
    },
  },
  backupErrors: {
    empty: '붙여넣은 내용이 비어 있어요.',
    invalidJson: '올바른 백업 코드가 아니에요.\n복사한 내용을 그대로 붙여넣었는지 확인해 주세요.',
    notResetDay: '리셋데이 백업 데이터가 아니에요.',
    newerVersion: '더 최신 버전의 앱에서 만든 백업이에요.\n앱을 업데이트한 뒤 다시 시도해 주세요.',
    noItems: '백업 데이터에서 품목 목록을 찾을 수 없어요.',
    missingFields: (position: number) => `${position}번째 품목의 필수 정보가 누락되었어요.`,
    invalidItem: (position: number, name: string, reason: string) =>
      `${position}번째 품목(${name || '이름 없음'}): ${reason}`,
  },
  legal: {
    titles: { privacy: '개인정보처리방침', terms: '서비스 이용약관' } as Record<
      LegalDocumentId,
      string
    >,
    effective: (date: string) => `시행일 ${date}`,
    viewOnWeb: '웹에서 보기',
    /** 비한국어에서 문서 위에 띄우는 안내 (전문은 한국어 원본만 제공) */
    koreanOnlyNote: '',
  },
  affiliate: {
    blockedTitle: '쿠팡 연결이 차단됐어요',
    blockedBody:
      'VPN 또는 iCloud 비공개 릴레이가 켜져 있으면 쿠팡 페이지가 열리지 않을 수 있어요.\n잠시 끄고 다시 시도해 주세요.',
    openAnyway: '그래도 열기',
    openFailTitle: '링크를 열 수 없어요',
    openFailBody: '구매 링크 주소를 확인해 주세요.',
  },
  ads: {
    bannerA11y: '광고',
    mockA11y: '광고 영역',
    mockText: '광고 배너 영역 (320×50)',
  },
};

export type Messages = typeof ko;

/** 백업 검증 오류 → 문구 */
export function formatBackupError(t: Messages, error: BackupError): string {
  switch (error.code) {
    case 'missingFields':
      return t.backupErrors.missingFields(error.index + 1);
    case 'invalidItem':
      return t.backupErrors.invalidItem(error.index + 1, error.name, t.draftErrors[error.reason]);
    default:
      return t.backupErrors[error.code];
  }
}
