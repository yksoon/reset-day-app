# 리셋데이 (ResetDay)

> 잊기 쉬운 생활 소모품의 교체 주기를 관리하고, 교체일에 알려 주고, 바로 살 수 있게 연결해 주는 초경량 유틸리티 앱

칫솔, 샤워기 필터, 정수기 필터, 에어컨 필터, 자동차 와이퍼처럼 "언제 바꿨더라?" 싶은 소모품을 등록하면 D-Day를 계산하고, 교체일이 다가오면 **로컬 푸시 알림**을 보내고, **원터치로 쿠팡 구매 페이지**를 열어 줍니다.

- **100% Local-First & Serverless** — 백엔드 서버·외부 DB·회원가입이 없습니다. 모든 데이터는 기기(`AsyncStorage`)에 저장되고 iCloud / Google 자동 백업으로 복원됩니다.
- 네트워크 요청은 **제휴 링크 원격 설정 JSON 1건(읽기 전용, 실패 시 로컬 폴백)** 과 쇼핑몰 링크 열기뿐입니다.
- 유지비 0원.

---

## 주요 기능

### 소모품 관리
- **원터치 추천 프리셋 8종** — 탭하면 오늘을 마지막 교체일로 즉시 등록됩니다.

  | 품목 | 카테고리 | 주기 |
  | --- | --- | --- |
  | 칫솔 | 욕실 | 30일 |
  | 샤워기 필터 | 욕실 | 60일 |
  | 주방 수세미 | 주방 | 14일 |
  | 정수기 필터 | 주방 | 90일 |
  | 에어컨 필터 | 생활/가전 | 180일 |
  | 렌즈 세척액/통 | 욕실 | 30일 |
  | 자동차 와이퍼 | 자동차 | 180일 |
  | 자동차 엔진오일 | 자동차 | 365일 |

- **직접 추가/수정** — 품목명·카테고리(욕실/주방/생활·가전/자동차/기타)·아이콘·주기·마지막 교체일·구매 링크.
  - 마지막 교체일은 숫자 8자리 자동 하이픈 입력, 인라인 미니 달력, `오늘`/`어제`/`일주일 전` 빠른 선택을 지원합니다.
- **D-Day 카드** — 남은 일수와 진행 바, `오늘 교체 완료` 버튼으로 다음 주기를 바로 다시 계산합니다.
- **보기 방식** — `임박순 | 카테고리별` 토글, 카테고리 칩 필터, 카테고리 섹션 접기/펴기 (설정은 영구 저장).

### 알림
- `expo-notifications` **로컬 알림 전용** (원격 푸시 없음).
- 알림 시점: D-7 / D-3 / D-1 / D-Day 중 복수 선택 (기본 D-3 + D-Day), 알림 시각 선택 (기본 오전 9:00).
- 모든 변경 후 **전체 재예약** — 미래 시각만, 가장 빠른 순으로 최대 60개(iOS 64개 한도 방어). 직렬 큐 + 요청 병합으로 연타에도 안전합니다.

### 설정
메인 타이틀 아래 `[⚙️ 설정]` 캡슐 하나에 모았습니다.
1. **화면 테마** — 시스템 / 라이트 / 다크
2. **푸시 알림** — 마스터 스위치, 알림 시점, 알림 시간
3. **데이터 백업 및 복원** — JSON을 클립보드 복사·공유로 내보내고, 붙여넣어 복원 (스키마 검증 → 덮어쓰기 확인 → 알림 일괄 재예약). 아이폰 ↔ 갤럭시처럼 OS 백업이 안 되는 기기 변경용입니다.
4. **앱 정보** — 버전, 로컬 알림·비공개 릴레이 안내
5. **약관 및 정책** — 서비스 이용약관·개인정보처리방침 전문을 앱 안에서 바로 열람 (오프라인 가능)

### 개인정보처리방침 · 서비스 이용약관
- 원본은 `docs/legal/`(config.json + 템플릿)이고, `node scripts/build-legal-docs.mjs`로 Markdown·HTML·인앱 데이터를 함께 만듭니다. 문의 이메일·시행일은 `docs/legal/config.json`만 바꾸면 됩니다.

### 공개 사이트 — `yksoon.github.io`
Public 저장소 [`yksoon/yksoon.github.io`](https://github.com/yksoon/yksoon.github.io) 한곳에서 공개 파일을 호스팅합니다. 원본은 이 저장소에 있고 `bash scripts/deploy-site.sh`로 배포합니다.

| 용도 | URL |
| --- | --- |
| 개발자 웹사이트 · 지원/마케팅 URL | https://yksoon.github.io/ |
| 개인정보처리방침 | https://yksoon.github.io/privacy.html |
| 서비스 이용약관 | https://yksoon.github.io/terms.html |
| AdMob app-ads.txt | https://yksoon.github.io/app-ads.txt |
| 쿠팡 제휴 원격 설정 | https://yksoon.github.io/affiliate-config.json |

### 구매 연결 (쿠팡 파트너스)
구매 버튼은 안내 팝업 없이 바로 열립니다. D-3 이하이면 `⚡ 최저가로 로켓배송 받기` 강조 버튼으로 바뀝니다.

1. **사용자 지정 링크** (`purchaseUrl`)가 있으면 우선 사용
2. **111종 키워드 슬롯**(핵심 15 + 생활 소모품 48 + 세부 품목 47 + 추가 1)에 매칭되면 공식 단축 링크 — Safari를 거치지 않고 앱 내부 `fetch`로 `coupang://` 딥링크를 추출해 엽니다
3. **그 외 품목**은 품목명을 조용히 클립보드에 복사하고 쿠팡 앱 검색(`coupang://search`)으로 이동, 앱이 없으면 쿠팡 홈 링크

> 제공되는 구매 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.

이 대가성 문구는 메인 리스트 푸터와 품목 수정 모달에 항상 표시됩니다.

### 광고 (AdMob 런타임 자동 전환)
- 메인 리스트 맨 끝 **배너 1개(맞춤형 광고 허용)**만 사용합니다 (전면 광고 없음).
- `react-native-google-mobile-ads`와 실제 AdMob 앱·배너 ID가 반영되어 있습니다. **Expo Go / 웹**에서는 Liquid Glass **Mock UI**, **EAS 빌드**에서는 실제 AdMob으로 자동 전환됩니다.
- 개발 모드(`__DEV__`)에서는 무조건 Google 테스트 광고, 릴리스 빌드에서만 실제 배너 단위를 씁니다.

### UI
- Apple 순정 앱(iOS Mail) 톤의 **Liquid Glass** — 화이트-실버 배경, 반투명 유리 카드, iOS 26+ 네이티브 `GlassView` FAB(미지원 시 폴백).
- 라이트/다크 모드, Edge-to-Edge 레이아웃.
- **iPhone Duo · 폴더블 · 태블릿 대응** — 4방향 Safe Area, 폭 600pt 이상에서 힌지를 피하는 50:50 2열, 접고 펴도 스크롤·상태 유지.

---

## 기술 스택

| 영역 | 사용 기술 |
| --- | --- |
| Framework | React Native 0.88 + **Expo SDK 58** (Managed) + Expo Router + TypeScript (strict), React Compiler |
| State | `zustand` + `persist` (`@react-native-async-storage/async-storage`) |
| Date | `date-fns` |
| Notifications | `expo-notifications` |
| Backup | `expo-clipboard` + React Native `Share` |
| Links | `expo-linking` |
| Icons | `lucide-react-native` + `react-native-svg` |
| Styling | `StyleSheet` + 디자인 토큰 (`src/constants/theme.ts`) |
| Glass | `expo-blur`, `expo-glass-effect` |
| Build / OTA | EAS Build, EAS Update |

---

## 시작하기

### 요구 사항
- Node.js (LTS)
- iOS/Android 기기의 [Expo Go](https://expo.dev/go) 또는 시뮬레이터/에뮬레이터

### 설치 및 실행

```bash
git clone https://github.com/yksoon/reset-day-app.git
cd reset-day-app
npm install          # 의존성 설치 (package-lock.json 기준)
npx expo start       # 개발 서버 → QR 코드로 Expo Go 실행
```

### 자주 쓰는 명령

```bash
npx expo install <package>  # 패키지 추가 (npm install <pkg> / yarn add 금지 — SDK 호환 버전 고정)
npx expo install --fix      # SDK 호환 버전 정렬
npx tsc --noEmit            # 타입 체크
npx expo lint               # 린트
npx expo-doctor             # 설정·의존성 진단
```

> 작업을 마치기 전에 `npx tsc --noEmit`과 `npx expo lint`를 통과시켜 주세요.

---

## 빌드 & 배포 (EAS)

`eas.json` 프로필:

| 프로필 | 용도 | 비고 |
| --- | --- | --- |
| `development` | 개발 빌드 (dev client) | 실광고 확인용 |
| `preview` | 내부 배포 | Android는 APK, 채널 `preview` |
| `production` | 스토어 출시 | `autoIncrement`, 버전 원격 관리 |

```bash
npx eas-cli@latest login                                   # 최초 1회
npx eas-cli@latest device:create                           # iOS ad hoc 테스트 기기 등록
npx eas-cli@latest build --profile preview --platform all  # iOS + Android 내부 배포 빌드
npx eas-cli@latest update --channel preview -m "<메시지>"   # JS 변경만 OTA 배포
```

- iOS 내부 배포에는 유료 Apple Developer 계정이 필요하고, 기기를 먼저 등록한 뒤 빌드해야 합니다.
- `runtimeVersion`은 `appVersion` 정책이라 네이티브 변경 시 `app.json` 버전을 올려야 합니다.

---

## 프로젝트 구조

```
src/
├── app/                 # Expo Router 라우트 (단일 화면, 루트는 Slot)
│   ├── _layout.tsx      # 하이드레이션 대기 → 알림 재예약, 알림 설정 구독
│   └── index.tsx        # 메인 리스트 · 프리셋 · FAB · 대가성 문구 · 배너
├── components/          # ConsumableCard, ItemFormModal, SettingsModal, GlassSurface, ...
├── constants/
│   ├── monetization.ts  # 쿠팡 파트너스·원격 설정 URL·키워드 슬롯·AdMob ID (수익화 상수 전부)
│   ├── theme.ts         # 디자인 토큰 + useAppTheme
│   ├── presets.ts       # 추천 프리셋 8종
│   └── icons.ts         # 아이콘 키 → lucide 컴포넌트
├── store/
│   ├── useConsumableStore.ts  # ��목 (persist 키: reset-day-storage)
│   └── useSettingsStore.ts    # 테마·보기 방식·알림 설정 (reset-day-settings)
├── hooks/useToday.ts    # 자정 경과를 반영하는 오늘 날짜
├── types/consumable.ts  # ConsumableItem, ConsumableCategory
└── utils/
    ├── date.ts            # 날짜 계산 (date-fns 전용)
    ├── consumable.ts      # 품목 생성·검증·정렬·그룹
    ├── notifications.ts   # 권한·채널·문구·rescheduleAllNotifications
    ├── affiliate.ts       # 원격 설정 + 키워드 매칭 + 딥링크 추출
    ├── admob.ts           # AdMob 런타임 어댑터 (Mock ↔ 실광고)
    ├── backup.ts          # 백업 JSON 직렬화·검증
    └── useResponsiveLayout.ts  # 4방향 insets · Compact/Expanded · 힌지 정렬
docs/affiliate-config.sample.json  # 제휴 원격 설정 템플릿
```

---

## 수익화 설정

모든 수익화 상수는 `src/constants/monetization.ts` 한 곳에 있습니다.

- **제휴 원격 설정** — `AFFILIATE_CONFIG_URL`(https://yksoon.github.io/affiliate-config.json)에서 `isEnabled`·`keywordLinks`·`defaultHomeLink`를 읽어 로컬 기본값과 병합합니다. 기기·CDN 캐시를 우회해 항상 최신 값을 읽습니다. 원본은 `docs/affiliate-config.sample.json`이며, 고친 뒤 `bash scripts/deploy-site.sh`로 배포합니다.
- **키워드 매칭 규칙** — 품목명을 공백 제거·소문자로 정규화한 뒤 포함된 키워드 중 priority → 긴 키워드 순으로 고릅니다. 카테고리가 `자동차`이면 `차량용`을 붙여 매칭합니다. `필터`·`오일`처럼 한 단어 일반 명사는 단독 키워드로 넣지 않습니다.
- **AdMob** — 앱 ID는 `ADMOB_CONFIG.appId`와 `app.json` 플러그인(`iosAppId`/`androidAppId`) 두 곳에 같은 값으로 들어 있습니다. SKAdNetwork 50개도 플러그인에서 설정합니다. ATT는 쓰지 않으므로 추적 권한 문구를 넣지 않습니다(심사 반려 방지). 자세한 내용은 [`CLAUDE.md` §4.1](./CLAUDE.md)을 참고하세요.

> 🚨 `isEnabled`는 **비상용 킬스위치**입니다. 평소와 스토어 심사 제출 시 모두 `true`로 둡니다(실물 상품 외부 구매 링크는 허용되는 기능이라 심사용으로 끄지 않습니다). 쿠팡 링크 장애나 파트너스 정책 변경 같은 긴급 상황에만 `docs/affiliate-config.sample.json`을 `false`로 바꾸고 `bash scripts/deploy-site.sh`를 실행하면, 앱 재빌드 없이 일반 쿠팡 검색으로 전환됩니다 (절차: `CLAUDE.md` §8).

---

## 현재 상태 & 출시 전 체크리스트

핵심 기능(소모품 관리, 알림, 설정·백업, 쿠팡 111종 키워드 연결, Mock 광고, 폴더블 대응)은 구현되어 있고, 출시 전 실기기 검증 단계입니다.

- [x] AdMob 실제 앱·배너 ID 반영 (패키지 + 플러그인)
- [x] `app-ads.txt` 게시 (https://yksoon.github.io/app-ads.txt)
- [ ] 스토어 개발자 웹사이트 등록 → AdMob app-ads.txt 인증 · 빌드에서 배너 노출 확인
- [ ] 제휴 원격 설정 `isEnabled: true` 상태 그대로 심사 제출 (킬스위치는 비상시에만)
- [ ] 아이폰 실기기에서 단축 링크가 `applink` 차단 에러 없이 열리는지 확인 (특히 검색 결과 기반 `iuh…`·`iw8…` 링크)
- [ ] 단축 링크·추출 딥링크·`coupang://search` 경유 구매가 파트너스 리포트에 집계되는지 확인
- [ ] 쿠팡 앱 종료 + iCloud 비공개 릴레이 ON 상태에서 Safari 없이 쿠팡 앱이 열리는지 확인
- [ ] 쿠팡 앱 미설치 기기에서 홈 링크 / 차단 안내가 정상 동작하는지 확인
- [ ] 첫 iOS 빌드에서 `assets/expo.icon` 아이콘 렌더링 확인
- [ ] 새 기기 복원 시 알림 재예약, 예약 수 60개 이하 유지 확인

전체 목록은 [`CLAUDE.md` §8](./CLAUDE.md)에 있습니다.

---

## 개발 규칙 요약

자세한 지침은 [`CLAUDE.md`](./CLAUDE.md)와 [`AGENTS.md`](./AGENTS.md)를 따릅니다.

- 패키지는 **`npx expo install`** 로만 설치합니다.
- 날짜 계산은 **`date-fns`** 로만 합니다 (`YYYY-MM-DD` 문자열, `parseISO`, `differenceInCalendarDays`).
- 스타일은 **`StyleSheet` + `theme.ts` 토큰**만 씁니다. 색은 `useAppTheme()`으로 읽습니다.
- 서버·DB·인증·분석 SDK를 들이지 않습니다.
- Expo Go 호환성을 유지합니다 — `react-native-google-mobile-ads`는 정적 `import`하지 않습니다.
- 비즈니스 로직은 `src/utils/` 또는 store 액션에 둡니다.
- 상태를 바꾸는 액션은 **상태 반영 → 전체 알림 재예약** 순서로 처리합니다.

---

## 라이선스

[LICENSE](./LICENSE) 파일을 참고하세요.
