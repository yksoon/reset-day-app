import type { SubscriptionPresetId } from '@/constants/subscriptions';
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
    구독: '구독',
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
  tabs: {
    consumables: '소모품',
    subscriptions: '구독',
    settings: '설정',
  },
  subscriptionHome: {
    title: '구독',
    subtitle: '결제일 전에 미리 알려드려요',
    dueThisMonth: (count: number, amount: string) => `이번 달 결제 예정 ${count}건 · ${amount}`,
    dueThisMonthNoAmount: (count: number) => `이번 달 결제 예정 ${count}건`,
    trialEnding: (count: number, name: string) => `체험 종료 임박 ${count}건 · ${name}`,
    myItems: '내 구독',
    emptyTitle: '아직 등록된 구독이 없어요',
    emptyDesc: '오른쪽 아래 + 버튼을 누르면\n자주 쓰는 서비스를 바로 골라 추가할 수 있어요.',
    addA11y: '새 구독 추가',
  },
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
    replacedToast: (name: string, nextDate: string) =>
      `${name} 리셋 완료! 다음 교체일은 ${nextDate}이에요.`,
  },
  card: {
    overdueBy: (days: number) => `교체일이 ${days}일 지났어요`,
    dueToday: '오늘 교체하는 날이에요',
    dueOn: (date: string) => `${date} 교체 예정`,
    meta: (category: string, days: number) => `${category} · ${days}일 주기`,
    replaceA11y: (name: string) => `${name} 오늘 교체 완료`,
    replacedToday: '오늘 교체했어요',
    replaceToday: '오늘 교체 완료',
    /** 교체일이 넉넉한 품목: 버튼 대신 교체 후 지난 일수 */
    replacedDaysAgo: (days: number) => `교체한 지 ${days}일`,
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
    invalidAmount: '금액은 0 이상의 숫자로 입력해 주세요.',
    anchorTooFar: '다음 결제일은 한 주기 이내의 날짜로 설정해 주세요.',
    trialInvalid: '무료 체험 종료일을 YYYY-MM-DD 형식으로 입력해 주세요.',
  } satisfies Record<DraftErrorCode, string> as Record<DraftErrorCode, string>,
  subscription: {
    newTitle: '새 구독 추가',
    editEyebrow: '구독 수정',
    presetsTitle: '자주 쓰는 서비스',
    amountLabel: '결제 금액 (선택)',
    amountPlaceholder: '예: 9900',
    currencyA11y: '통화',
    unitLabel: '결제 주기',
    unitMonth: '월',
    unitYear: '연',
    countLabel: '주기 수',
    nextBillingLabel: '다음 결제일',
    trialLabel: '무료 체험 종료일 (선택)',
    trialHint: '종료 하루 전에 알려드려요.',
    manageUrlLabel: '관리·해지 페이지 (선택)',
    manageUrlHint: 'https 주소만 쓸 수 있어요. 비워두면 기본 구독 관리 페이지를 열어요.',
    everyMonth: '매월',
    everyYear: '매년',
    everyMonths: (count: number) => `${count}개월마다`,
    everyYears: (count: number) => `${count}년마다`,
    renewsOn: (date: string) => `${date} 갱신`,
    trialBadge: (date: string) => `체험 중 · ${date} 종료`,
    manageButton: '관리·해지 페이지 열기',
    manageA11y: (name: string) => `${name} 구독 관리·해지 페이지 열기`,
    monthlyTotal: '월 구독료',
    monthlyTotalHint: '연 결제는 월 환산, 무료 체험 중인 항목은 제외',
    otherCurrency: (count: number) => `다른 통화 ${count}건 제외`,
  },
  subscriptionPresets: {
    netflix: '넷플릭스',
    youtubePremium: '유튜브 프리미엄',
    disneyPlus: '디즈니+',
    spotify: '스포티파이',
    icloud: 'iCloud+',
    googleOne: 'Google One',
    tving: '티빙',
    coupangPlay: '쿠팡플레이',
    wavve: '웨이브',
    watcha: '왓챠',
  } satisfies Record<SubscriptionPresetId, string> as Record<SubscriptionPresetId, string>,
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
    subscriptionTitleD7: (name: string) => `💳 ${name} 결제 일주일 전이에요. 계속 쓸지 확인해 보세요.`,
    subscriptionTitleD3: (name: string) => `💳 ${name} 결제 3일 전이에요.`,
    subscriptionTitleD1: (name: string) => `⏰ 내일은 ${name} 결제일이에요.`,
    subscriptionTitleD0: (name: string) => `💳 오늘은 ${name} 결제일이에요.`,
    subscriptionDueBody: (date: string, amount: string | null) =>
      amount ? `결제 예정일: ${date} · ${amount}` : `결제 예정일: ${date}`,
    subscriptionDDayBody: (amount: string | null) =>
      amount ? `오늘 ${amount}이(가) 결제될 예정이에요.` : '오늘 구독이 갱신될 예정이에요.',
    trialEndTitle: (name: string) => `⏳ ${name} 무료 체험이 내일 끝나요.`,
    trialEndBody: (date: string) => `체험 종료일: ${date}. 계속 쓰지 않으면 미리 해지해 보세요.`,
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
    notifyGuideButton: '알림 설정 가이드',
    widgetGuideButton: '홈 화면 위젯 가이드',
    notifyGuideLink: '알림이 오지 않나요? 기기 설정 방법 보기',
    legalTitle: '약관 및 정책',
    adPrivacyOptions: '광고 개인정보 옵션',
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
  setupGuide: {
    eyebrow: '설정 가이드',
    titles: { notifications: '알림 설정 방법', widgets: '홈 화면 위젯 추가 방법' },
    intros: {
      notifications: '교체 알림을 놓치지 않도록 앱과 기기 설정을 차례대로 확인해 보세요.',
      widgets: '앱을 열지 않아도 홈 화면에서 오늘 교체할 품목을 확인하고 체크할 수 있어요.',
    },
    /** 기기에 표시되는 앱 이름이 현재 언어의 앱 이름과 다를 때 띄우는 안내 (한국어는 같으므로 빈 값) */
    appLabelNote: (_label: string) => '',
    platformA11y: '기기 종류',
    platforms: { ios: 'iPhone', android: 'Android' },
    tipTitle: '알아두면 좋아요',
    openDeviceSettings: '기기 설정 열기',
    done: '확인했어요',
    notifications: {
      ios: {
        steps: {
          appSwitch: {
            title: '앱에서 알림 켜기',
            desc: () =>
              "설정 > 푸시 알림 설정에서 '알림 받기'를 켜고 알림 시점과 시간을 고르세요. 처음 켤 때 뜨는 권한 팝업에서는 '허용'을 눌러주세요.",
          },
          openSettings: {
            title: 'iPhone 설정에서 앱 찾기',
            desc: (app: string) =>
              `알림이 오지 않는다면 iPhone 설정 > 앱 > ${app} > 알림으로 들어가세요. 아래 '기기 설정 열기'를 누르면 바로 이동해요.`,
          },
          allow: {
            title: "'알림 허용' 켜기",
            desc: () =>
              "'알림 허용'을 켜고 잠금 화면·알림 센터·배너를 모두 선택하세요. 배너 스타일을 '지속적'으로 바꾸면 알림을 놓치지 않아요.",
          },
          focus: {
            title: '집중 모드·예약된 요약 확인',
            desc: (app: string) =>
              `방해금지·수면 같은 집중 모드가 켜져 있으면 알림이 조용히 쌓여요. 설정 > 집중 모드에서 ${app}를 허용된 앱에 추가하고, '예약된 요약'에 들어가 있다면 빼주세요.`,
          },
        },
        tip: '알림은 이 기기에 직접 예약돼서 인터넷이 없어도 울려요. 앱을 한 번 열면 모든 품목의 알림이 자동으로 다시 예약돼요.',
      },
      android: {
        steps: {
          appSwitch: {
            title: '앱에서 알림 켜기',
            desc: () =>
              "설정 > 푸시 알림 설정에서 '알림 받기'를 켜고 알림 시점과 시간을 고르세요.",
          },
          permission: {
            title: '알림 권한 허용',
            desc: () =>
              "Android 13 이상에서는 처음 알림을 켤 때 권한 팝업이 떠요. '허용'을 눌러주세요. '허용 안 함'을 눌렀다면 아래 '기기 설정 열기'에서 다시 켤 수 있어요.",
          },
          channel: {
            title: '알림 카테고리 켜기',
            desc: (app: string, channel: string) =>
              `설정 > 애플리케이션 > ${app} > 알림에서 '알림 표시'와 '${channel}' 카테고리를 모두 켜주세요. 소리·팝업 방식도 여기서 정할 수 있어요.`,
          },
          battery: {
            title: '배터리 최적화 해제',
            desc: (app: string) =>
              `일부 기기는 오래 열지 않은 앱의 알림을 늦추거나 막아요. 설정 > 애플리케이션 > ${app} > 배터리에서 '제한 없음'을 고르세요. 삼성 갤럭시는 '사용하지 않는 앱 절전' 목록에서도 빼주세요.`,
          },
        },
        tip: '제조사·OS 버전에 따라 메뉴 이름이 조금 다를 수 있어요. 앱을 한 번 열면 모든 품목의 알림이 자동으로 다시 예약돼요.',
      },
    },
    widgets: {
      ios: {
        steps: {
          editMode: {
            title: '홈 화면 편집 모드 열기',
            desc: () =>
              "홈 화면의 빈 곳을 앱 아이콘이 흔들릴 때까지 길게 누르세요. 왼쪽 위 '편집' > '위젯 추가'를 누르세요. (iOS 17 이하는 왼쪽 위 '+' 버튼)",
          },
          search: {
            title: '위젯 목록에서 앱 찾기',
            desc: (app: string) =>
              `위젯 검색창에 '${app}'를 입력하거나 목록에서 ${app}를 찾아 누르세요.`,
          },
          choose: {
            title: '위젯 고르고 추가하기',
            desc: (routine: string, dashboard: string) =>
              `좌우로 넘겨 '${routine}'(작게) 또는 '${dashboard}'(작게·중간)를 고른 뒤 '위젯 추가'를 누르세요. 원하는 곳으로 옮기고 '완료'를 누르면 끝이에요.`,
          },
          use: {
            title: '위젯에서 바로 체크',
            desc: (routine: string) =>
              `'${routine}' 위젯에서 동그라미를 누르면 앱을 열지 않아도 교체 완료로 기록돼요. 다음에 앱을 열면 다음 교체일과 알림이 자동으로 맞춰져요.`,
          },
        },
        tip: '위젯이 비어 있거나 예전 내용이면 앱을 한 번 열어주세요. 앱을 열 때 위젯이 최신 상태로 바뀌어요.',
      },
      android: {
        steps: {
          longPress: {
            title: '홈 화면 길게 누르기',
            desc: () => "홈 화면의 빈 곳을 길게 누른 뒤 아래쪽 메뉴에서 '위젯'을 누르세요.",
          },
          find: {
            title: '위젯 목록에서 앱 찾기',
            desc: (app: string) =>
              `목록을 내리거나 검색창에 '${app}'를 입력해 누르면 위젯 2개가 펼쳐져요.`,
          },
          place: {
            title: '위젯 끌어다 놓기',
            desc: (control: string, achievement: string) =>
              `'${control}'(4×2) 또는 '${achievement}'(2×2)를 길게 눌러 홈 화면 원하는 곳에 놓으세요. 삼성 갤럭시는 위젯을 누른 뒤 '추가'를 눌러도 돼요.`,
          },
          use: {
            title: '위젯 버튼 사용하기',
            desc: () =>
              "'+'는 새 소모품 추가, '✓'는 가장 임박한 품목 교체 완료, '↻'는 새로고침이에요. 체크한 내용은 다음에 앱을 열 때 알림과 함께 반영돼요.",
          },
        },
        tip: '위젯이 비어 있거나 예전 내용이면 앱을 한 번 열어주세요. 제조사에 따라 메뉴 이름이 조금 다를 수 있어요.',
      },
    },
    /** 가이드 일러스트 속 OS 화면 문구 (각 언어의 iOS·Android 실제 메뉴 이름) */
    mock: {
      settings: '설정',
      apps: '앱',
      notifications: '알림',
      notificationsValue: '배너, 사운드',
      allowNotifications: '알림 허용',
      lockScreen: '잠금 화면',
      notificationCenter: '알림 센터',
      banners: '배너',
      bannerStyle: '배너 스타일',
      persistent: '지속적',
      focus: '집중 모드',
      scheduledSummary: '예약된 요약',
      permissionPrompt: (app: string) => `${app}에서 알림을 보내도록 허용하시겠습니까?`,
      allow: '허용',
      dontAllow: '허용 안 함',
      showNotifications: '알림 표시',
      categories: '알림 카테고리',
      battery: '배터리',
      unrestricted: '제한 없음',
      optimized: '최적화됨',
      restricted: '제한됨',
      edit: '편집',
      done: '완료',
      addWidget: '위젯 추가',
      searchWidgets: '위젯 검색',
      wallpaper: '배경화면',
      widgets: '위젯',
      homeSettings: '설정',
      sizeSmall: '작게',
      sizeMedium: '중간',
      todayCount: (count: number) => `오늘 교체 ${count}`,
      holdAndDrag: '길게 눌러 놓기',
    },
    /** 홈 화면 위젯 이름 — 네이티브(Strings.swift · res/values-*)와 같은 값 */
    widgetNames: {
      iosRoutine: '오늘의 리셋',
      iosDashboard: '관리 대시보드',
      androidControl: '하루를 리셋하다',
      androidAchievement: '오늘의 달성',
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
  iconNames: {
    brush: '칫솔·브러시',
    shower: '샤워기',
    sparkles: '반짝임',
    water: '물컵',
    airvent: '에어컨 송풍구',
    eye: '눈',
    car: '자동차',
    fuel: '주유',
    bath: '욕조',
    droplets: '물방울',
    filter: '필터',
    spray: '스프레이',
    utensils: '식기',
    wind: '바람',
    lightbulb: '전구',
    battery: '배터리',
    shirt: '옷',
    pill: '알약',
    leaf: '나뭇잎',
    wrench: '렌치',
    package: '상자',
    tv: 'TV',
    play: '재생',
    music: '음악',
    cloud: '클라우드',
    repeat: '반복',
    card: '카드',
    news: '뉴스',
    game: '게임',
    book: '책',
    fitness: '운동',
    phone: '스마트폰',
  } as Record<string, string>,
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
