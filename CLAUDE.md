# CLAUDE.md — 리셋데이 (ResetDay) 프로젝트 마스터 지침서

> 이 문서는 모든 개발 세션에서 **최우선으로 따라야 할 지침**입니다. 아래 규칙과 충돌하는 제안·코드는 작성하지 마세요.

@AGENTS.md

---

## 1. Project Overview

- **앱 이름:** 리셋데이 (ResetDay) — 소모품 교체 주기 & 디데이 알림 (`reset-day-app`)
- **핵심 가치:** 칫솔, 샤워기 필터, 정수기 필터, 에어컨 필터, 자동차 와이퍼 등 잊기 쉬운 생활 소모품의 교체 주기를 관리하고, 교체일에 **로컬 푸시 알림**을 보내며, **원터치로 최저가 구매(제휴 링크)** 로 연결해 주는 초경량 유틸리티 앱.
- **아키텍처 철학: 100% Local-First & Serverless**
  - 유지비 0원 — 백엔드 서버, 외부 DB, 회원가입/로그인을 **일절 사용하지 않는다.**
  - 모든 데이터는 기기 내부(`AsyncStorage`)에 저장되며, OS 기본 백업(iCloud / Google Auto Backup)으로 자동 복원되도록 설계한다.
  - 유일한 네트워크 요청은 **제휴 링크 원격 설정 JSON 1건(읽기 전용, 실패 시 로컬 폴백)** 과 외부 쇼핑몰 링크 열기뿐이다.

---

## 2. Tech Stack & Strict Rules

| 영역 | 사용 기술 |
| --- | --- |
| Framework | React Native + Expo (Managed Workflow, SDK 58) + Expo Router + TypeScript (strict) |
| State & Persistence | `zustand` (`persist` 미들웨어) + `@react-native-async-storage/async-storage` |
| Date | `date-fns` |
| Notifications | `expo-notifications` (로컬 스케줄링 전용, 원격 푸시 사용 안 함) |
| Backup Helper | `expo-clipboard` + React Native 기본 `Share` API |
| External Links | `expo-linking` |
| Icons | `lucide-react-native` + `react-native-svg` |
| Styling | React Native 기본 `StyleSheet` + 디자인 토큰 `src/constants/theme.ts` |
| Glass | `expo-blur` (`BlurView`, iOS 전용 사용) + `react-native-svg` 방사형 그라데이션 배경 |

### 절대 규칙 (MUST)

1. **패키지 설치는 반드시 `npx expo install <패키지명>`** 을 사용한다. `npm install <pkg>` / `yarn add` / `pnpm add` 는 금지 (SDK 호환 버전 고정을 위해).
2. **모든 날짜 계산(D-Day, 주기 계산, 포맷팅)은 `date-fns`로만** 한다. `new Date()` 산술 연산, 직접 ms 계산, `moment`/`dayjs` 금지.
   - 날짜 문자열은 항상 `YYYY-MM-DD` (`format(date, 'yyyy-MM-dd')`), 파싱은 `parseISO`.
   - D-Day는 `differenceInCalendarDays(parseISO(nextReplaceDate), startOfToday())`.
   - 다음 교체일은 `addDays(parseISO(lastReplacedDate), cycleDays)`.
3. **스타일링은 `StyleSheet` + `theme.ts` 토큰만** 사용한다. NativeWind/Tailwind, styled-components 등 추가 스타일 라이브러리 도입 금지. 색상·간격·라운드·폰트 크기는 하드코딩하지 말고 토큰을 참조한다.
4. **서버/DB/인증 SDK 도입 금지** (Firebase, Supabase, Amplify 등). 분석 SDK도 사전 합의 없이 추가하지 않는다.
5. **Expo Go 호환성 유지:** 개발 단계에서는 Expo Go에 포함되지 않은 네이티브 모듈(예: `react-native-google-mobile-ads`)을 import하지 않는다. 광고는 Mock 컴포넌트로만 구현한다 (§4 참고).
6. 작업 완료 전 `npx tsc --noEmit` 와 `npx expo lint` 를 통과시킨다.
7. 비즈니스 로직(날짜 계산, 알림, 제휴 링크)은 컴포넌트에 직접 쓰지 말고 `src/utils/` 또는 store 액션으로 분리한다.

### UI 톤 — Apple 순정 앱(iOS Mail) 스타일 Liquid Glass
- **배경:** 깨끗하고 차분한 화이트-실버(`#FAFAFC`→`#F4F5F7`, 다크 `#0C0D10`). **알록달록한 컬러 오브·원색 배경 금지.**
  유리 효과는 배경색이 아니라 "스크롤되는 콘텐츠가 떠 있는 투명 유리 컨트롤 뒤로 지나갈 때" 드러난다.
- **표면은 모두 `GlassSurface`** — 용도에 따라 variant를 고른다. 직접 `backgroundColor: '#fff'` 카드나 불투명 원색 버튼을 만들지 않는다.
  - `card` (기본): 콘텐츠 카드·요약 대시보드·추천 카드. 반투명 화이트 `0.72` + 헤어라인 보더 + 미세한 그림자 → 가독성 최우선.
  - `clear`: 떠 있는 컨트롤(FAB `+`, 백업·복원 캡슐, 카테고리 칩, 하단 광고 필). `BlurView`(65, light) + 맑은 화이트 `0.45` + 쨍한 테두리 `rgba(255,255,255,0.85)` + 상단 하이라이트 + 드롭 섀도우(0.12 / 16). 아이콘·글자는 `colors.onGlass`(라이트 `#111827`, 다크 `#FFFFFF`). **파란 배경으로 칠하지 않는다.**
  - `thick`: 모달·다이얼로그.
  - **원형 플로팅 버튼(FAB)은 `LiquidGlassButton`** — iOS 26+에서 `expo-glass-effect`의 네이티브 `GlassView`(UIGlassEffect, `isInteractive`)를 쓰고, `isLiquidGlassAvailable() && isGlassEffectAPIAvailable()`가 false이거나 '투명도 줄이기'가 켜져 있으면 `GlassSurface clear`로 폴백한다.
  - 선택된 칩: `fillColor={colors.chipSelected}` — 메일 앱 '모든 메일' 칩처럼 차콜 `#1C1C1E` + 흰 글씨 (다크 모드는 반전).
  - 카드 안 보조 박스(통계·입력창·보조 버튼·진행 바 트랙)는 `colors.input`(iOS tertiarySystemFill 톤의 아주 옅은 필).
  - iOS만 `BlurView` 사용. Android는 블러 없이 `*Fallback`(불투명도↑)으로 폴백 — SDK 58 Android 블러는 `BlurTargetView`가 필요하고 리스트 성능 비용이 크다.
- **Edge-to-Edge:** 메인 리스트는 화면 전체(상태바 뒤~맨 아래)에 깔고, 여백은 `contentContainerStyle`로만 준다.
  - **상단에 고정 블러/오버레이를 두지 않는다.** 고정 사각형 블러의 끝선이 스크롤되는 큰 타이틀을 칼로 자른 것처럼 보이게 만든다 (실기기 확인).
  - 하단 배너는 전폭 띠가 아닌 **플로팅 유리 필**. `borderTop`/`borderBottom` 같은 가로 칼경계선 금지.
- 넉넉한 여백, 큰 라운드(16~28), 명확한 위계의 타이포그래피, 한 화면 한 목적.
- 라이트/다크 모드는 `theme.ts`의 토큰으로 대응한다.
- **오른쪽 위 구석에 핵심 버튼을 두지 않는다.** 실기기(iPhone)에서 이 영역의 터치가 앱에 전달되지 않는 현상을 확인했다. 닫기 버튼은 왼쪽 위.

### iPhone Duo · 폴더블 · 대화면 대응 — `src/utils/useResponsiveLayout.ts`
> 기준 문서: [Expo — Supporting iPhone Duo](https://expo.dev/blog/supporting-iphone-duo) (SDK 58 / iOS 27.1 / Xcode 27.1)

1. **4방향 Safe Area (세로 레일):** iPhone Duo는 접힘·가로 펼침·Split View에서 시스템 바를 좌/우 **세로 레일(~84pt)**로 옮긴다. 이때 `top`은 0, `left` 또는 `right`가 커진다.
   - `top/bottom`만 가정하지 말고 `useResponsiveLayout()`이 주는 `insets`(4방향)·`paddingLeft/Right`·`floatingRight`를 쓴다.
   - **루트가 아니라 콘텐츠 컨테이너에 패딩**을 준다 (배경은 레일 아래까지 깔림).
   - 플로팅 버튼·토스트 등 절대 위치 요소: `right: insets.right + 여백` (= `floatingRight`). 고정값 `right: 16` 금지.
   - 전폭 가로 캐러셀(추천·필터)은 자체 시작/끝 패딩(`paddingLeft/Right`)을 준다.
   - 하단 배너는 `bottom`과 `left/right`를 모두 피한다. RTL 대비 left·right를 항상 둘 다 읽는다.
2. **창 크기만으로 판단:** `useWindowDimensions()`를 렌더 시점에 읽는다. `Dimensions.get` 캐싱·`Platform.isPad`·기기 판별 금지. 폭 600 기준.
   - **Compact (< 600):** 일반 폰·접은 화면·Split View 좁은 창(469pt) → 1열.
   - **Expanded (≥ 600):** 펼친 화면·태블릿 → **50:50 2열**. 가운데 거터 `layout.foldSafeGap`(56)을 **창 정중앙(힌지 위치)**에 맞추고, 좌우 중 큰 안전 영역 기준으로 두 열 폭을 같게 계산한다 → 부분 접힘(Book pose)에서도 카드가 접히는 선에 걸치지 않는다.
3. **단일 트리 유지 ("디자인 전환이 아니라 넓히기"):** 접고 펼 때 같은 기능·상태·스크롤 위치를 유지해야 한다.
   - 그리드는 `numColumns`(변경 시 리스트 재생성 → 스크롤 초기화) 대신 **행 단위 데이터 + 단일 FlatList**로 구현한다. `key`로 리스트를 다시 만들지 않는다.
   - 레이아웃 값에 따라 컴포넌트를 갈아끼우지 말고 **스타일만** 바꾼다. 조건부 렌더 시 형제 슬롯 위치를 고정한다.
4. **모달:**
   - iOS는 항상 시스템 `pageSheet` + 네이티브 `SafeAreaView`(4방향). 넓은 화면의 카드 크기·힌지 회피는 OS가 처리한다.
   - Android(및 커스텀 투명 모달인 전면 광고)는 `dialog` 배치값을 쓴다. Expanded에서 한쪽 절반에 들어가면 **오른쪽 절반 가운데**에 놓아 힌지를 가로지르지 않게 한다.
   - 모든 `Modal`에 `supportedOrientations={MODAL_ORIENTATIONS}` 지정 (iOS 기본값은 세로 전용).
5. **방향/리사이즈:** `app.json` `orientation: "default"`, `ios.supportsTablet: true`. iOS 27에서는 방향 잠금이 "선호"일 뿐이므로 어떤 크기·방향에서도 화면을 채우도록 만든다.
6. **테스트:** Xcode 27.1 Device Hub의 iPhone Duo 시뮬레이터(접힘 각도 조절) · Android Studio Fold 에뮬레이터 · 웹 브라우저 창 폭 조절.
   - 확인 항목: 접힘(레일 아래 UI 없음·모든 버튼 반응) / 펼침(디자인 점프 없음) / 부분 접힘(접히는 선에 필요한 요소 없음) / Split View(각 창 레일 회피) / 화면 연 채로 접기(스크롤·상태 유지) / 일반 iPhone(변화 없음).

---

## 3. Core Features & Business Logic

### 3.1 데이터 모델 — `src/types/consumable.ts`

```ts
export type ConsumableCategory = '욕실' | '주방' | '생활/가전' | '자동차' | '기타';

export interface ConsumableItem {
  id: string;                 // 고유 ID (예: Date.now() 기반 또는 랜덤 문자열)
  name: string;               // 품목명 (예: '칫솔')
  category: ConsumableCategory;
  iconName: string;           // lucide-react-native 아이콘 이름
  cycleDays: number;          // 교체 주기 (일)
  lastReplacedDate: string;   // 마지막 교체일 'YYYY-MM-DD'
  nextReplaceDate: string;    // 다음 교체일 'YYYY-MM-DD' (= lastReplacedDate + cycleDays)
  notificationId: string | null; // expo-notifications 스케줄 ID
  purchaseUrl?: string;       // 사용자 지정 구매 링크 (선택)
}
```

- `nextReplaceDate`는 **항상 `lastReplacedDate` + `cycleDays`로 파생 계산**하여 저장한다 (수동 입력 금지).
- `notificationId`는 기기 종속 값이므로 백업 JSON 복원 / 기기 변경 후에는 신뢰하지 않고 재스케줄 결과로 덮어쓴다.

### 3.2 원터치 추천 프리셋 8종 — `src/constants/presets.ts`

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

프리셋 탭 시 `lastReplacedDate = 오늘`로 즉시 품목 생성 + 알림 예약.

### 3.3 Store — `src/store/useConsumableStore.ts`

- `zustand` + `persist(createJSONStorage(() => AsyncStorage))`, 저장 키: `reset-day-storage`.
- 주요 액션(예시): `addItem`, `updateItem`, `removeItem`, `markReplacedToday`, `importItems`, `setNotificationId`.
- 상태 변경 액션은 **알림 스케줄 변경과 쌍으로** 처리한다 (추가→예약, 수정→취소 후 재예약, 삭제→취소, 교체 완료→취소 후 다음 주기 예약).
- `persist`의 `version` + `migrate`를 사용해 스키마 변경에 대비한다.
- 하이드레이션 완료 여부(`hasHydrated`)를 노출하여, 하이드레이션 전에 알림 동기화가 실행되지 않도록 한다.

### 3.4 알림 — `src/utils/notifications.ts`

- 권한 요청, Android 알림 채널 생성, 단건 스케줄/취소, 전체 재동기화를 담당.
- 알림 시각: `nextReplaceDate` 당일 오전 9시 (로컬 시간, date-fns `setHours`/`setMinutes`로 계산).
- **`syncAllNotifications(items)` — 기기 변경(마이그레이션) 대비 자동 재동기화**
  - iCloud/Google 백업으로 새 기기에 `AsyncStorage` 데이터만 복원되면 OS 로컬 알림 스케줄은 유실된다.
  - 따라서 **앱 최초 마운트 시점(`src/app/_layout.tsx`, 하이드레이션 완료 후)** 에:
    1. `cancelAllScheduledNotificationsAsync()`로 기존 스케줄을 정리하고,
    2. 저장된 모든 품목을 순회하며 **미래에 도래할 `nextReplaceDate`** 에 대해서만 알림을 재스케줄링하고,
    3. 새로 받은 `notificationId`를 store에 일괄 반영한다.
  - 이미 지난 교체일(D+N)은 예약하지 않는다 (UI에서 '교체 필요'로 표시).
  - 멱등(idempotent)하게 동작해야 하며, 몇 번 호출되어도 품목당 알림은 1개만 존재해야 한다.

### 3.5 1초 JSON 수동 백업/복원 — `src/components/BackupModal.tsx`

- 목적: OS 교차 기기 변경(아이폰 ↔ 갤럭시)처럼 OS 백업이 동작하지 않는 경우 대비.
- **내보내기:** 전체 품목을 `{ app: 'reset-day', version, exportedAt, items }` 형태 JSON 문자열로 직렬화 → `expo-clipboard`로 복사 + `Share` API로 공유 옵션 제공.
- **가져오기:** 클립보드/입력창의 JSON 붙여넣기 → 스키마 검증(필수 필드, 날짜 형식, `cycleDays > 0`) → 덮어쓰기 확인 Alert → `importItems` → **`syncAllNotifications`로 알림 일괄 재예약.**
- 잘못된 JSON은 앱을 크래시시키지 않고 사용자 친화적 에러 메시지를 보여준다.

---

## 4. Monetization Architecture

### 4.1 AdMob 광고 (분리형 구조) — `src/components/AdComponents.tsx`

- 개발 단계에서는 Expo Go 네이티브 모듈 에러를 피하기 위해 **Mock UI 컴포넌트**로 구현:
  - `AdBannerPlaceholder` — 메인 화면 하단 고정 배너 (실제 배너와 동일한 높이 영역 점유).
  - `InterstitialAdModal` — `오늘 교체 완료` 액션이 **3회 누적**될 때마다 표시되는 전면 광고 모달 (카운터는 store에 persist, 표시 후 0으로 리셋).
- 화면 코드는 오직 `AdComponents.tsx`의 export만 사용한다. 스토어 빌드 직전에 **이 파일 내부 구현만** `react-native-google-mobile-ads`로 교체하면 되도록 Props/인터페이스를 고정한다 (dev build 전환 필요).

### 4.2 쿠팡 파트너스 3단계 하이브리드 매칭 — `src/utils/affiliate.ts`

구매 버튼 클릭 시 링크 결정 우선순위:

1. **1순위:** 사용자가 직접 입력한 `item.purchaseUrl`
2. **2순위:** `AffiliateConfig.isEnabled === true`일 때, 품목명에 포함된 키워드(`'칫솔'`, `'샤워기'` 등)와 매칭되는 파트너스 베스트셀러 단축 링크
3. **3순위:** 매칭 키워드가 없을 경우 `encodeURIComponent(item.name)`을 사용한 동적 검색 결과 링크
   - `isEnabled && partnerTag`이면 검색 URL 뒤에 `&lptag=<partnerTag>`를 붙인다.

```ts
export interface AffiliateConfig {
  isEnabled: boolean;
  partnerTag: string;                   // 쿠팡 파트너스 트래킹 코드 'AF6940907'
  keywordLinks: Record<string, string>; // { '칫솔': 'https://link.coupang.com/...', ... }
  searchUrlTemplate: string;            // 예: 'https://www.coupang.com/np/search?q={query}'
}
```

- **원격 제어:** 스토어 심사 중에는 제휴 링크를 끄고, 통과 후 켤 수 있도록 원격 JSON(GitHub Gist raw URL 등)을 `fetch`하여 `isEnabled`와 키워드 맵을 가져온다.
  - 원격 JSON 템플릿: `docs/affiliate-config.sample.json` (프리셋 8종 키워드 슬롯 포함, 빈 값은 무시).
  - 타임아웃 적용, 실패 시 **로컬 폴백 설정** 사용. 원격(또는 마지막 성공 캐시) 값이 있으면 항상 로컬 값보다 우선한다.
  - ⚠️ 로컬 폴백은 **현재 실기기 테스트용으로 `isEnabled: true`**. 심사 제출 전 원격 JSON으로 `false`를 내려주거나 로컬 값을 `false`로 되돌린다.
  - 원격 설정 실패가 앱 사용을 막아서는 안 된다.
- 링크 열기는 `expo-linking`의 `Linking.openURL` 사용 (쿠팡 앱 설치 시 앱, 미설치 시 브라우저).
- **동적 버튼 UX:**
  - 기본: 일반 톤 구매 버튼.
  - **D-3 이하(지난 경우 포함)**: 주황/빨간색 강조 + 문구 `[⚡ 최저가로 로켓배송 받기]`.
- **필수 공정위 대가성 문구 (삭제·숨김 금지):**
  - 메인 리스트 하단 푸터 및 상세(편집) 모달에 상시 노출, **11px 회색 텍스트**:
  - `"제공되는 구매 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."`

---

## 5. Directory Structure

> ⚠️ SDK 58 기본 템플릿은 라우트를 **`src/app/`** 에 둡니다 (`tsconfig` 경로 별칭 `@/*` → `./src/*`). 루트 `app/` 대신 `src/app/`을 라우트 폴더로 사용합니다.

```
reset-day-app/
├── src/
│   ├── app/                          # Expo Router 라우트 (화면 전용)
│   │   ├── _layout.tsx               # 루트 레이아웃: 하이드레이션 대기 → syncAllNotifications, 알림 핸들러 설정
│   │   └── index.tsx                 # 메인: 카드 리스트, 프리셋, FAB, 대가성 문구 푸터, 하단 배너
│   ├── types/
│   │   └── consumable.ts             # ConsumableItem, ConsumableCategory
│   ├── constants/
│   │   ├── theme.ts                  # 디자인 토큰 (colors, spacing, radius, fontSize, shadow) + useAppTheme
│   │   ├── presets.ts                # 추천 프리셋 8종 + 빠른 주기 선택값
│   │   └── icons.ts                  # 아이콘 키 → lucide 컴포넌트 맵
│   ├── store/
│   │   └── useConsumableStore.ts     # zustand + persist(AsyncStorage), 알림과 쌍으로 동작하는 액션
│   ├── hooks/
│   │   └── useToday.ts               # 오늘 날짜 (앱 복귀 시 자정 경과 반영)
│   ├── utils/
│   │   ├── useResponsiveLayout.ts    # 4방향 insets + 창 폭 기반 Compact/Expanded, 힌지 정렬 2열 폭, 다이얼로그 배치
│   │   ├── date.ts                   # date-fns 기반 날짜 계산 (유일한 날짜 로직 위치)
│   │   ├── consumable.ts             # 품목 생성/검증/정렬/긴급도
│   │   ├── notifications.ts          # 권한/채널/스케줄(직렬 큐)/syncAllNotifications
│   │   ├── affiliate.ts              # 원격 설정 fetch + 3단계 링크 매칭 + 대가성 문구
│   │   └── backup.ts                 # 백업 JSON 직렬화/검증
│   └── components/
│       ├── ConsumableCard.tsx        # D-Day 카드, 교체 완료/구매 버튼
│       ├── ItemFormModal.tsx         # 추가/수정 모달 (+ 대가성 문구)
│       ├── BackupModal.tsx           # JSON 내보내기/가져오기
│       ├── AdComponents.tsx          # AdBannerPlaceholder, InterstitialAdModal (Mock)
│       ├── AffiliateDisclosure.tsx   # 공정위 대가성 문구 (11px 회색)
│       ├── GlassSurface.tsx          # Liquid Glass 공통 표면: card / clear / thick (iOS 블러 / Android 폴백)
│       ├── LiquidGlassButton.tsx     # 원형 버튼: iOS 26+ 네이티브 GlassView / 그 외 GlassSurface 폴백
│       ├── AmbientBackground.tsx     # 화이트-실버 미세 세로 그라데이션 배경
│       ├── SheetModal.tsx            # 모달 공용 레이아웃 (iOS 시스템 pageSheet / Android 단일 트리 시트↔힌지 회피 카드)
│       ├── AppIcon.tsx / ItemIcon.tsx # 아이콘 키 렌더링 / 원형 아이콘
│       └── Chip.tsx                  # 선택형 칩
├── assets/
│   ├── expo.icon/                    # iOS 26 Icon Composer 번들 (글리프 SVG 레이어 → 시스템이 리퀴드 글래스 적용)
│   └── images/                       # icon / android-icon-* / splash-icon / favicon (블루→민트 글래스 아이콘)
├── docs/affiliate-config.sample.json # 제휴 원격 설정 템플릿
├── app.json                          # name: "리셋데이", slug: "reset-day-app"
└── CLAUDE.md
```

- 렌더링 중 D-Day 계산은 `useToday()` 값을 `baseDate`로 넘긴다 (React Compiler 메모이제이션으로 자정 이후 값이 고정되는 것 방지).
- 아이콘은 `const Icon = getIconComponent()` 형태로 렌더 중 컴포넌트를 만들지 말고 `<AppIcon name=... />`를 사용한다 (`react-hooks/static-components` 규칙).

---

## 6. Data Flow (Mermaid)

```mermaid
graph TD
    A[앱 실행] --> B[src/app/_layout.tsx 마운트]
    B --> C[zustand persist 하이드레이션<br/>AsyncStorage 'reset-day-storage']
    C -->|OS 백업 복원 데이터 포함| D{hasHydrated?}
    D -->|Yes| E[알림 권한 요청 / Android 채널 생성]
    E --> F[syncAllNotifications]
    F --> F1[기존 스케줄 전체 취소]
    F1 --> F2[품목 순회: nextReplaceDate가 미래인 항목만<br/>오전 9시 로컬 알림 재예약]
    F2 --> F3[새 notificationId 일괄 store 반영]
    B --> G[affiliate: 원격 JSON fetch<br/>GitHub Gist]
    G -->|성공| G1[AffiliateConfig 적용 + 캐시]
    G -->|실패/타임아웃| G2[로컬 폴백 isEnabled=false]

    D -->|Yes| H[src/app/index.tsx 메인 리스트]
    H --> I[프리셋 원터치 추가 / ItemFormModal]
    I --> J[store.addItem / updateItem<br/>date-fns로 nextReplaceDate 계산]
    J --> K[scheduleItemNotification]
    J --> C2[(AsyncStorage 자동 저장)]

    H --> L[ConsumableCard: '오늘 교체 완료']
    L --> M[lastReplacedDate=오늘 → 다음 주기 재계산<br/>기존 알림 취소 후 재예약]
    M --> C2
    M --> N{교체 완료 누적 3회?}
    N -->|Yes| O[InterstitialAdModal Mock 표시 → 카운터 리셋]

    H --> P[ConsumableCard: 구매 버튼]
    P --> P0{D-Day ≤ 3?}
    P0 -->|Yes| P00[주황/빨강 강조<br/>⚡ 최저가로 로켓배송 받기]
    P0 -->|No| P01[기본 구매 버튼]
    P00 --> Q
    P01 --> Q{item.purchaseUrl 있음?}
    Q -->|1순위 Yes| R[사용자 URL]
    Q -->|No| S{AffiliateConfig.isEnabled<br/>&& 키워드 매칭?}
    S -->|2순위 Yes| T[파트너스 베스트셀러 단축 링크]
    S -->|3순위 No| U[encodeURIComponent 품목명<br/>동적 검색 링크]
    R --> V[expo-linking openURL]
    T --> V
    U --> V

    H --> W[BackupModal]
    W -->|내보내기| X[JSON 직렬화 → expo-clipboard / Share]
    W -->|가져오기| Y[JSON 검증 → importItems]
    Y --> C2
    Y --> F

    H --> Z[하단 AdBannerPlaceholder Mock<br/>+ 공정위 대가성 문구 11px 회색]
```

---

## 7. Commands

```bash
npx expo start              # 개발 서버 (Expo Go)
npx expo install <package>  # 패키지 설치 (유일하게 허용된 방법)
npx expo install --fix      # SDK 호환 버전 정렬
npx tsc --noEmit            # 타입 체크
npx expo lint               # 린트
npx expo-doctor             # 설정/의존성 진단
```

---

## 8. 출시 전 체크리스트 (요약)

- [ ] `AdComponents.tsx` 내부를 `react-native-google-mobile-ads`로 교체 + `app.json` 플러그인/App ID 설정 → dev/production build로 전환
- [ ] `AFFILIATE_REMOTE_CONFIG_URL`에 Gist raw URL 설정 → 원격 JSON `isEnabled: false` 상태로 심사 제출 → 승인 후 `true` (원격 미설정 시 로컬 `DEFAULT_AFFILIATE_CONFIG.isEnabled`를 `false`로)
- [ ] `lptag` 검색 링크 실적이 쿠팡 파트너스 리포트에 집계되는지 확인
- [ ] 첫 iOS 빌드에서 `assets/expo.icon` 아이콘이 의도대로 렌더링되는지 확인 (Expo Go에서는 앱 아이콘이 보이지 않음)
- [ ] 대가성 문구가 메인 푸터·상세 모달에 노출되는지 확인
- [ ] 새 기기 복원 시나리오에서 `syncAllNotifications`로 알림이 재예약되는지 확인
