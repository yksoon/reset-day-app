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
| App Version | `expo-application` (스토어 빌드의 네이티브 버전·빌드 번호 표시, §3.5) |
| i18n | `expo-localization` (기기 언어 감지) + 자체 사전 `src/i18n/` (ko·en·ja·zh, 외부 i18n 라이브러리 없음) |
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
5. **Expo Go 호환성 유지:** Expo Go에 포함되지 않은 네이티브 모듈(예: `react-native-google-mobile-ads`)을 정적 import하지 않는다. AdMob은 `src/utils/admob.ts`의 런타임 어댑터로만 지연 로드하며, Expo Go에서는 Mock UI로 동작한다 (§4.1 참고).
6. 작업 완료 전 `npx tsc --noEmit` 와 `npx expo lint` 를 통과시킨다.
7. 비즈니스 로직(날짜 계산, 알림, 제휴 링크)은 컴포넌트에 직접 쓰지 말고 `src/utils/` 또는 store 액션으로 분리한다.
8. **화면 문구를 하드코딩하지 않는다.** 모든 사용자 노출 문구(Alert·접근성 라벨 포함)는 `src/i18n/messages/ko.ts`에 키를 추가하고 `en`·`ja`·`zh`에도 같은 키를 채운 뒤 `useI18n()`의 `t`로 읽는다 (§3.9).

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
  - **카테고리 포인트 컬러는 `colors.category[카테고리]`** (`theme.ts` 팔레트 토큰, 라이트/다크 별도). 욕실 `#3DA9FC` · 주방 `#FF8A3D` · 생활/가전 `#8B5CF6` · 자동차 `#14B8A6` · 기타 퓨셔/플럼 라이트 `#C026D3` / 다크 `#E879F9` (2026-11-13, 예전 회색 `#94A3B8`은 `colors.input`과 구분되지 않아 교체). 구독 `#E11D74`(라이트, 흰 배경 4.54:1) / `#F472B6`(다크), danger와 색상환 분리 (2026-12-16).
    - 다섯 색은 색상환에서 겹치지 않게 둔다. 회색 계열은 쓰지 않는다 (비선택 필과 구분 불가). 틴트는 `${color}22`처럼 hex 알파를 붙이므로 6자리 hex만 쓴다.
    - `ItemFormModal` 카테고리 칩: `Chip accentColor`로 카테고리 색 점을 표시하고, 선택은 차콜 캡슐(`chipSelected`) + 굵은 글씨 + 점 둘레 링. 아이콘 그리드 선택 칸은 카테고리 색 틴트 `29`(약 16%) + 2pt 테두리.
  - iOS만 `BlurView` 사용. Android는 블러 없이 `*Fallback`(불투명도↑)으로 폴백 — SDK 58 Android 블러는 `BlurTargetView`가 필요하고 리스트 성능 비용이 크다.
- **Edge-to-Edge:** 각 탭 화면(소모품·구독)의 리스트는 상태바 뒤부터 하단 탭 바 위까지 깔고, 여백은 `contentContainerStyle`로만 준다. 광고는 리스트 맨 끝에 정박한다.
  - 상단 여백은 `Math.max(insets.top, 20) + spacing.lg` 이상 (insets가 0으로 보고되는 환경 대비).
  - **상단에 고정 블러/오버레이를 두지 않는다.** 고정 사각형 블러의 끝선이 스크롤되는 큰 타이틀을 칼로 자른 것처럼 보이게 만든다 (실기기 확인).
  - **AdMob 배너는 플로팅하지 않는다 (4곳, 2026-12-14 승인).** ① 소모품 목록 `ListFooterComponent`(대가성 문구 아래, 스크롤 콘텐츠 맨 끝) ② 구독 목록 `ListFooterComponent`(같은 규칙) ③ 소모품·구독 추가 모달 스크롤 맨 끝(`InlineAdBanner`, 추가 모드만) ④ 설정 탭 맨 위(`InlineAdBanner`, 테마 그룹 앞). 목록 끝 배너(①②)는 해당 탭에 항목이 있을 때만 노출하고 빈 목록이면 숨긴다. 추가 모달의 sticky 푸터(저장 버튼) 안에는 넣지 않는다. 화면 위 고정 광고 레이어를 두지 않는다.
  - FAB은 `bottom: insets.bottom + spacing.lg`(홈 인디케이터 바로 위). 리스트 `paddingBottom`은 끝까지 스크롤했을 때 배너가 FAB에 가리지 않도록 FAB 높이만큼 확보한다.
- **터치 차단 금지:** 배경·장식용 절대 위치 레이어(`AmbientBackground`, `GlassSurface` 내부 블러/막/하이라이트/테두리)는 반드시 `pointerEvents="none"`. 화면 위에 터치를 받는 투명 레이어를 두지 않는다.
- **루트 레이아웃은 `Slot`**이고, 그 아래 하단 탭은 Native Tabs 3탭(소모품·구독·설정)이다. 탭 import 경로·아이콘 API는 SDK 58 문서(`expo-router/unstable-native-tabs` 또는 `native-tabs`)로 확인한다. 네이티브 `Stack`은 `headerShown: false`여도 숨은 내비게이션 바가 iOS 상단 터치를 가로챌 수 있어 쓰지 않는다. 화면 이동이 필요해지면 `Stack` + `headerShown: false`로 전환하고 상단 터치를 실기기에서 재확인한다.
- 넉넉한 여백, 큰 라운드(16~28), 명확한 위계의 타이포그래피, 한 화면 한 목적.
- 라이트/다크 모드는 `theme.ts`의 토큰으로 대응한다. 색은 항상 `useAppTheme()`로 읽는다 (`useColorScheme()` 직접 사용 금지).
  - 사용자 테마 선택(설정 > 화면 테마: 시스템/라이트/다크)은 `src/store/useSettingsStore.ts`(`reset-day-settings`)에 저장되고,
    `Appearance.setColorScheme()`으로 네이티브(BlurView·pageSheet·GlassView·키보드)까지 함께 덮어쓴다.
- **오른쪽 위 구석에 핵심 버튼을 두지 않는다.** 실기기(iPhone)에서 이 영역의 터치가 앱에 전달되지 않는 현상을 확인했다. 닫기 버튼은 왼쪽 위.
  - 타이틀 오른쪽에 둔 `⚙️` 버튼도 Expo Go 실기기에서 눌리지 않았다 (안전 영역 상단에서 약 38pt 아래였는데도). 그래서 화면 상단에는 설정 진입 버튼을 두지 않고, 설정은 하단 '설정' 탭으로 연다 (2026-12-14, 기존 `[⚙️ 설정]` 캡슐 폐기).
- **탭 구조 (2026-12-14):** 하단 Native Tabs 3탭 = 소모품 · 구독 · 설정. 부가 기능(테마·언어·알림·백업·앱 정보)은 설정 탭의 `SettingsContent` 한 곳에 모은다. 탭을 더 늘리지 않으며, 탭 추가는 사용자 승인 후 한다.

### 공통 UI 프리미티브 (2026-12-07 개편, `docs/redesign-2026-12.md`)
- 화면은 인라인 스타일을 늘리지 말고 `Button`·`Badge`·`IconButton`·`TextField`·`EmptyState`·`Toast`·`Typography`(H1·H2·Body·Soft·Caption)·`FadeIn`을 조립한다. 크기·굵기는 `theme.ts`의 `type`·`touch`·`motion` 토큰.
- 흰 배경(카드) 위 작은 글자는 의미색 `*Strong`(`successStrong` 등), 막대·아이콘·solid 배경은 기본색. 모션은 `useReduceMotion()`을 존중한다. 햅틱(`expo-haptics`)은 네이티브라 새 빌드 때 검토.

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
  notificationIds?: string[]; // expo-notifications 스케줄 ID 목록 (시점별 최대 4개)
  /** @deprecated v1 단일 ID — 하이드레이션 시 notificationIds로 이전 */
  notificationId?: string | null;
  purchaseUrl?: string;       // 사용자 지정 구매 링크 (선택)
}
```

- `nextReplaceDate`는 **항상 `lastReplacedDate` + `cycleDays`로 파생 계산**하여 저장한다 (수동 입력 금지).
- `notificationIds`는 기기 종속 값이므로 백업 JSON 복원 / 기기 변경 후에는 신뢰하지 않고 전체 재예약 결과로 덮어쓴다. 백업 내보내기에는 포함하지 않는다.
- store `version: 4` + `migrate`: v1의 `notificationId`를 `notificationIds`로 옮긴다(남은 실제 예약은 전체 재예약 `cancelAll`에서 정리). v3에서 전면 광고 카운터 `replaceCount`를 버린다. v4에서 위젯 스트릭용 `dailyLog`를 추가한다(백업 JSON에는 넣지 않음).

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
- 주요 액션: `addItem`, `addFromPreset`, `updateItem`, `removeItem`, `markReplacedToday`, `importItems`, `resyncNotifications`.
- 상태를 바꾸는 액션은 모두 **상태 반영 → `resyncNotifications()`(전체 재예약)** 순서로 처리한다.
  iOS 64개 한도 때문에 "어떤 알림을 예약할지"는 전체 품목을 함께 보고 정해야 하므로 단건 예약/취소 API를 쓰지 않는다.
- 재예약 결과를 반영할 때, 그 사이 수정·삭제된 품목(스냅샷과 다른 객체)은 건너뛴다. 그 변경이 다시 요청한 재예약이 최종 상태를 맞춘다.
- `persist`의 `version` + `migrate`를 사용해 스키마 변경에 대비한다.
- 하이드레이션 완료 여부(`hasHydrated`)를 노출하여, 하이드레이션 전에 알림 동기화가 실행되지 않도록 한다.

### 3.4 알림 — `src/utils/notifications.ts`

- 권한 요청, Android 알림 채널 생성, 시점별 문구, 전체 재예약을 담당.
- **알림 설정** (`useSettingsStore`, `reset-day-settings` v5 — v4 `language`, v5 `hasSeenOnboarding` 추가):
  `notificationsEnabled`(기본 true) / `notifyDaysBefore`(7·3·1·0 중 1개 이상, 기본 `[3, 0]`) / `notifyHour`·`notifyMinute`(기본 9:00).
- 알림 시각: 교체일 `daysBefore`일 전 `notifyHour:notifyMinute` (로컬, `getReminderDate()` — date-fns `subDays`/`setHours`/`setMinutes`).
- 시점별 문구 (`buildReminderContent(item, daysBefore, language)`, 문구는 `i18n/messages/*.notifications` — 아래는 ko):
  - D-7 `📦 [품목명] 교체 일주일 전이에요! 미리 여분을 준비해 두세요.`
  - D-3 `🛒 [품목명] 교체 3일 전입니다. 새 소모품을 미리 준비해 볼까요?`
  - D-1 `⏰ 내일은 [품목명] 교체 날이에요!`
  - D-Day `✨ 오늘은 [품목명] 교체 날입니다! 상쾌하게 리셋해 보세요.`
- **`rescheduleAllNotifications(getSnapshot)` — 유일한 예약 경로 (멱등):**
  1. `cancelAllScheduledNotificationsAsync()`로 기존 예약 전체 정리 (v1 단일 ID 예약 포함),
  2. `planReminders()`: 마스터 OFF면 0개. 아니면 (품목 × 선택 시점) 중 **미래 시각만** 후보로 모으고,
  3. **가장 빨리 오는 순서로 최대 60개**(`MAX_SCHEDULED_NOTIFICATIONS`, iOS 64개 한도 방어)만 예약하고,
  4. itemId별 `notificationIds`를 store에 반영한다.
  - 직렬 큐 + 요청 병합: 대기 중인 요청이 있으면 합쳐지고, 실행 시점에 최신 품목·설정을 읽는다 (스테퍼 연타 대응).
  - 60개 밖으로 밀린 알림은 이후 앱 실행·변경 때 다시 계산되어 예약된다.
- **재예약 트리거:** ① 하이드레이션 완료 후 1회(기기 변경·OS 백업 복원 대비) ② 모든 품목 변경 액션 ③ JSON 복원 ④ 알림 설정 변경 ⑤ **언어 변경**(Android 채널 이름도 `ensureAndroidChannel(language)`로 갱신 후 재예약) — ④⑤는 `_layout.tsx`의 `useSettingsStore.subscribe`.
  - 알림 문구 언어는 `NotificationPreferences.language`(`selectNotificationPreferences`가 `resolveLanguage(settings.language)`로 채움)로 전달된다. 예약 시점의 언어로 고정되므로 언어를 바꾸면 반드시 전체 재예약한다.
- 설정에서 알림을 다시 켜면 권한을 요청하고, 거부 상태면 `Linking.openSettings()` 안내 Alert를 띄운다.

### 3.5 설정 모달 & 1초 JSON 수동 백업/복원 — `src/components/SettingsModal.tsx`

하단 '설정' 탭에서 연다(설정 탭 화면 = `SettingsContent`, 이전 `SettingsModal` 구성을 그대로 옮긴다). 섹션 순서 맨 위에 광고 `InlineAdBanner`(§4.1 ④), 그 아래: ① 화면 테마(시스템/라이트/다크 세그먼트, `useSettingsStore`에 영구 저장) ①-2 언어(`시스템 / 한국어 / English / 日本語 / 中文` 칩, §3.9) ② 푸시 알림 설정(마스터 스위치 · 알림 시점 칩 복수 선택(최소 1개) · 알림 시간 `TimePicker`(프리셋 칩 + 오전/오후 + 시/분 스테퍼, 5분 단위), OFF면 하위 옵션 비활성) ③ 데이터 백업 및 복원 ④ 앱 정보(버전 `getAppVersionLabel()` · `[앱 사용 가이드 보기]` · 로컬 알림 안내) ⑤ 약관 및 정책(`[서비스 이용약관]`·`[개인정보처리방침]` → `LegalDocumentModal` 인앱 전문, 오프라인 열람 + '웹에서 보기').

- **버전 표시 — `src/utils/appVersion.ts` `getAppVersionLabel()`:** 스토어에 올라간 값과 같게 `1.0.0 (2)` 형태로 보여준다.
  - EAS production은 `appVersionSource: "remote"` + `autoIncrement`라 빌드 번호가 app.json에 없다 → `expo-application`의 `nativeApplicationVersion`(iOS `CFBundleShortVersionString` / Android `versionName`)과 `nativeBuildVersion`(`CFBundleVersion` / `versionCode`)을 읽는다.
  - **Expo Go·웹은 `expoConfig.version`으로 폴백**한다 (Expo Go에서 expo-application은 Expo Go 앱 자신의 버전을 돌려준다). 네이티브 값이 없을 때도 같은 폴백.
  - ⛔ 설정 화면에서 `Constants.expoConfig.version`을 직접 읽지 않는다.

### 3.5.0 최초 실행 가이드(온보딩) — `src/components/OnboardingModal.tsx` + `OnboardingPreviews.tsx` (2026-11-13)

- **언제 뜨나:** `useSettingsStore.hasSeenOnboarding`(settings **v5**, 기본 `false`)이 false면 메인 화면(`index.tsx`)이 자동으로 연다. 루트 레이아웃이 하이드레이션 뒤에만 화면을 그리므로 저장값이 복원된 뒤 판단된다. 닫기(X·스와이프)와 `[리셋데이 시작하기]` 모두 `hasSeenOnboarding: true`로 저장.
  - 추가·설정 모달이 떠 있으면 기다린다 (네이티브 모달은 한 번에 하나). v4 이하에서 업데이트한 기존 사용자도 migrate에서 false → 가이드를 한 번 본다.
  - **알림 권한 요청은 가이드를 닫은 뒤로 미룬다** (`_layout.tsx` effect가 `hasSeenOnboarding`이 true일 때만 `requestNotificationPermission()`). 시스템 권한 팝업이 가이드를 가리지 않게. 알림 재예약 자체는 그대로 실행.
  - 설정 > 앱 정보 > `[앱 사용 가이드 보기]`로 다시 연다 (약관 모달처럼 설정 시트 위에 겹쳐 연다).
- **구성:** `SheetModal` 하나(라우트 추가 없음, 단일 화면 유지) 안에 4개 스텝 카드를 한 스크롤로 보여준다(페이지 넘김 없음). 하단 고정 `[리셋데이 시작하기]`.
  ① 1초 소모품 등록 ② 맞춤 알림 & 원터치 리셋 ③ 최저가 구매 & 홈 화면 위젯 ④ 기기 내부 저장 & 1초 백업.
- **미니 앱 화면 프리뷰 (정적 PNG 금지):** 각 카드 위의 프리뷰는 실제 화면 요소(`GlassSurface`·`ItemIcon`·D-Day 배지·버튼·위젯 링/체크박스)를 축소해 컴포넌트로 그린다 → **현재 언어(`t`)·테마(`colors`)가 프리뷰 글자·색에 실시간 반영**된다.
  - 샘플 품목명은 `localizePreset`, 문구는 실제 화면과 같은 키(`t.card.*`·`t.home.*`·`t.notifications.*`)를 재사용하고 프리뷰 전용 문구만 `t.onboarding.preview.*`. ③의 구매 버튼은 `t.card.buyUrgent`(ko '로켓배송' / en 'Buy Now' …).
  - 프리뷰 전용 토큰: `fontSize.micro`(9)·`fontSize.tiny`(10), 위젯 색 `colors.widgetPreview*`(실제 위젯처럼 라이트/다크 모두 딥 그린). 프리뷰는 `pointerEvents="none"` + 접근성 숨김(장식).
  - 화면 디자인(카드·버튼·위젯)을 바꾸면 프리뷰도 함께 맞춘다.

### 3.5.0-1 설정 가이드(알림·위젯) — `src/components/SetupGuideModal.tsx` + `SetupGuidePreviews.tsx` (2026-11-15)

- **진입:** 설정 > 앱 정보 > `[알림 설정 가이드]`·`[홈 화면 위젯 가이드]` + 푸시 알림 섹션 아래 링크 `알림이 오지 않나요?`(하위 옵션 비활성과 무관하게 항상 누를 수 있음). 온보딩처럼 설정 시트 위에 겹쳐 연다.
- **구성:** `SheetModal` + `[iPhone | Android]` 세그먼트(기본값은 현재 기기 OS) + 4단계 카드 + '알아두면 좋아요' 팁. 문구는 `t.setupGuide.*`(4개 언어).
  - 알림 iOS: 앱 스위치 → 설정 > 앱 > 앱 > 알림 → 알림 허용·배너 스타일 → 집중 모드·예약된 요약 / Android: 앱 스위치 → 권한 팝업 → 알림 카테고리(`t.notifications.channelName`) → 배터리 '제한 없음'.
  - 위젯 iOS: 편집 > 위젯 추가 → 검색 → 위젯 선택 → 체크 / Android: 홈 길게 누르기 > 위젯 → 앱 찾기 → 끌어다 놓기 → `+ ✓ ↻` 버튼.
  - 하단 버튼: 알림 가이드 + 현재 기기 OS 탭이면 `Linking.openSettings()`(기기 설정 열기), 그 외는 닫기.
- **이미지:** 온보딩 프리뷰와 같이 정적 스크린샷 대신 OS 화면을 축소해 컴포넌트로 그린다(언어·테마 실시간 반영, `PreviewFrame` 재사용). 앱 아이콘만 `assets/images/icon.png`.
- **앱 이름:** 기기에 보이는 이름은 `getAppDisplayName()` — **기기 언어**별 홈 화면 이름(§3.9 '앱 표시 이름'). 앱 언어의 `t.appName`과 다르면 `t.setupGuide.appLabelNote`로 "기기에서는 '<이름>'으로 보인다"고 안내한다.
- 위젯 이름 `t.setupGuide.widgetNames`는 네이티브(`Strings.swift`·`res/values-*`)와 같은 값이어야 한다. 위젯·OS 메뉴 구성이 바뀌면 일러스트와 문구를 함께 고친다.

### 3.5.1 개인정보처리방침 · 서비스 이용약관 — `docs/legal/` + `scripts/build-legal-docs.mjs`

- **원본은 한 곳:** `docs/legal/config.json`(앱명·개발자·문의 이메일·시행일·공개 URL) + `docs/legal/*.template.md`(`{{CONTACT_EMAIL}}` 등 자리표시자).
- `node scripts/build-legal-docs.mjs` → `docs/privacy-policy.md`·`docs/terms-of-service.md`(저장소 열람용), `docs/index.html`·`docs/privacy.html`·`docs/terms.html`(Pages 배포용), `src/constants/legal.generated.ts`(인앱)를 생성한다. **생성 파일은 직접 수정하지 않는다.**
- 문서 기준: 배너 광고(맞춤형 허용) 4위치(소모품 목록 하단·구독 목록 하단·소모품·구독 추가 화면 하단·설정 화면 상단, AdMob, ATT 요청 없음, 2026-12-14 개정안 — 게시본 반영은 `deploy-site.sh` 승인 후) · 기기 내부 저장(AsyncStorage) · 로컬 알림 · 쿠팡 파트너스 수수료 고지. 시행일 2026년 11월 9일.

### 3.5.2 공개 사이트 — GitHub Pages `yksoon.github.io` (Public 저장소 `yksoon/yksoon.github.io`)

앱 저장소는 Private이라, 외부에 공개해야 하는 파일은 Pages 저장소 루트 한곳에서 호스팅한다.

| 파일 | URL | 원본 (앱 저장소) |
| --- | --- | --- |
| 랜딩(개발자 웹사이트·지원 URL) | https://yksoon.github.io/ | `docs/index.html` |
| 개인정보처리방침 | https://yksoon.github.io/privacy.html | `docs/privacy.html` |
| 서비스 이용약관 | https://yksoon.github.io/terms.html | `docs/terms.html` |
| AdMob app-ads.txt | https://yksoon.github.io/app-ads.txt | `docs/app-ads.txt` |
| 쿠팡 제휴 원격 설정 | https://yksoon.github.io/affiliate-config.json | `docs/affiliate-config.sample.json` |

- **배포:** `bash scripts/deploy-site.sh "<메시지>"` — 문서 재빌드 → JSON 검증 → `../yksoon.github.io` 클론에 5개 파일 + `.nojekyll` 복사 → commit/push. 반영까지 1~2분, CDN 캐시 최대 10분.
- **Pages 저장소 파일을 직접 고치지 않는다.** 항상 앱 저장소 원본을 고치고 배포 스크립트로 덮어쓴다.
- 예전 공개 Gist(약관 2개, 제휴 설정 `458a82ba…`)는 더 이상 앱이 읽지 않는다. 이미 배포된 구버전 앱이 없다면 정리해도 된다.
- 앱 동작이 바뀌면(맞춤형 광고·ATT 도입, 분석 SDK, 새 네트워크 요청·권한) 개인정보처리방침과 스토어 개인정보 라벨(App Privacy / 데이터 보안)을 함께 고친다.

### 3.6 마지막 교체일 입력 — `ItemFormModal` + `src/components/MiniCalendar.tsx`

- 숫자 키패드(`number-pad`, `maxLength={10}`) + `formatDateInput()`(utils/date.ts)으로 숫자 8자리를 `YYYY-MM-DD`로 자동 하이픈 처리.
- 입력창 오른쪽 달력 버튼 → date-fns 기반 인라인 월간 미니 달력 (이전/다음 달, 미래 날짜·미래 달 비활성화, 탭 시 즉시 반영 후 닫힘).
- 빠른 선택 칩: `오늘` / `어제` / `일주일 전` (기준일은 `useToday()`).

### 3.6.1 품목 수정 모달 헤더

- 수정 모드에서는 `SheetModal`의 `eyebrow`('소모품 수정') + `titleIcon`(품목 아이콘·카테고리 색) + `title`(**원래 품목명 `item.name`**, 한 줄 말줄임).
- 헤더 이름은 prop `item`에서 읽는다 — 입력창의 `name` 상태를 쓰지 않으므로 타이핑 중에도 원래 이름이 유지된다.

### 3.6.1-1 카드 교체 버튼 ↔ 경과일 표시 — `ConsumableCard` (2026-12-05)

- **D-3 이하(임박·지남, `level !== 'normal'`)**: 구매 강조 버튼 + `[오늘 교체 완료]` 버튼 (확인 Alert → `markReplacedToday`).
- **D-4 이상(여유)**: 교체 버튼 대신 **교체 후 지난 일수** 칩(누를 수 없음, `successSoft`): 0일 `오늘 교체했어요` / 1일 이상 `교체한 지 N일`(`t.card.replacedDaysAgo`, 계산은 `getDaysSinceReplaced`).
  - 앞당겨 교체한 경우에는 카드를 눌러 수정 모달에서 마지막 교체일을 고친다.

### 3.6.2 '내 소모품' 보기 방식 — `[임박순 | 카테고리별]` (`GlassToggle`)

- `useSettingsStore`의 `listViewMode`('urgency' 기본 | 'category')와 `collapsedCategories`에 영구 저장 (settings v2).
- **임박순:** D-Day 오름차순 단일 리스트.
- **카테고리별:** `groupByCategory()`(utils/consumable.ts) — 고정 카테고리 순서, 품목 1개 이상인 카테고리만, 섹션 내부는 임박순.
  `CategorySectionHeader`(`[아이콘] 욕실 (3)` + 지남/임박 요약 + Chevron) 탭으로 접기/펴기.
- 그룹 헤더는 **`전체` 칩일 때만** 쓴다. 특정 카테고리 칩이면 헤더 없이 그 카테고리 리스트를 바로 보여준다. 카테고리별로 전환하면 필터가 자동으로 `전체`가 된다.
- 단일 FlatList 원칙 유지: 섹션 헤더도 행(`ListRow` kind 'header')으로 끼워 넣는다 (`SectionList`·리스트 재생성 금지).

### 3.7 JSON 백업/복원 상세 (`SettingsModal` ② 섹션)

- 목적: OS 교차 기기 변경(아이폰 ↔ 갤럭시)처럼 OS 백업이 동작하지 않는 경우 대비.
- **내보내기:** 전체 품목을 `{ app: 'reset-day', version, exportedAt, items }` 형태 JSON 문자열로 직렬화 → `expo-clipboard`로 복사 + `Share` API로 공유 옵션 제공.
- **가져오기:** 클립보드/입력창의 JSON 붙여넣기 → 스키마 검증(필수 필드, 날짜 형식, `cycleDays > 0`) → 덮어쓰기 확인 Alert → `importItems` → **`rescheduleAllNotifications`로 알림 일괄 재예약.**
- 잘못된 JSON은 앱을 크래시시키지 않고 사용자 친화적 에러 메시지를 보여준다.

### 3.8 홈 화면 위젯 — iOS WidgetKit · Android Glance (설계·상세: `docs/widgets/ARCHITECTURE.md`)

| 위젯 | 크기 | 내용 |
| --- | --- | --- |
| iOS `RoutineWidget` '오늘의 리셋' | systemSmall | 오늘 교체할 품목(D-Day ≤ 0) 최대 3개 + 체크박스(`ToggleRoutineIntent`) (자정 카운트다운은 2026-12-04 제거 — 설명 없는 숫자라 의미가 전달되지 않음) |
| iOS `DashboardWidget` '관리 대시보드' | systemSmall · systemMedium | 관리 양호율 링 + 연속 '지연 0' 일수 + 최근 7일 + 다음 교체 품목 |
| Android `ControlWidget` '하루를 리셋하다' | 4x2 | 양호율 게이지 + 오늘 교체 요약 + `+`(앱 추가 모달) / `✓`(가장 임박한 품목 교체 완료) / `↻` |
| Android `AchievementWidget` '오늘의 달성' | 2x2 | 양호율 링 + 불꽃 연속 일수 |

- **진실의 원천은 store 하나.** 앱은 품목이 바뀔 때마다 `WidgetSnapshot`(`src/types/widget.ts`)을 공유 저장소에 쓰고 위젯을 리로드한다 (`src/utils/widgetSync.ts`).
  - iOS: App Group `group.com.yksoon.resetday` `UserDefaults` / Android: 앱 공용 DataStore `reset_day_widget`. 키 `rd.widget.snapshot.v1`, `rd.widget.pendingActions.v1`.
- **위젯 → 앱:** 위젯 체크는 스냅샷을 낙관적으로 고치고 `pendingActions` 큐에 쌓는다. 앱이 실행·복귀(`AppState active`)할 때 큐를 비우며 `applyWidgetActions` → 알림 전체 재예약. 이미 그날 교체된 품목은 건너뛴다(멱등).
- **통계는 위젯이 직접 계산한다** (D-Day·양호율·스트릭). 앱은 `history`(기준일 이전 14일)·`streakBefore`만 넘긴다. JS(`widgetSnapshot.ts`)·Swift(`Models.swift`)·Kotlin(`WidgetModels.kt`)의 규칙을 **항상 함께** 바꾼다.
  - '지연 0'인 날 = 그날 `lastReplacedDate ≤ 날짜 && nextReplaceDate < 날짜`인 품목이 없음. 앱이 관찰한 날은 `dailyLog` 값이 우선. 기록 시작일 이전은 세지 않는다.
- **위젯 다국어 (2026-11-13):** 스냅샷에 `language`(`'ko'|'en'|'ja'|'zh'`, 앱 설정을 `resolveLanguage`로 푼 값)를 싣는다. 언어 설정이 바뀌면 `widgetSync`가 `useSettingsStore` 구독으로 `syncWidgetSnapshot()`을 다시 부르고, 기기 언어 변경('system')은 앱 복귀 시 sync가 반영한다.
  - 추가 필드라 스냅샷 `version`은 1 그대로다. Swift `language: String?`·Kotlin `language: String? = null`로 받고, 없거나 모르는 값이면 **기기 언어 → 없으면 영어**(앱과 같은 규칙).
  - 위젯이 스스로 스냅샷을 다시 쓸 때(체크 낙관적 갱신)도 `language`를 보존한다 (Swift Codable · Kotlin `copy`).
  - 문구 위치: iOS `targets/widget/Strings.swift`(`WidgetLanguage`·`WidgetStrings`, 요일 라벨·갤러리 샘플 품목명 포함) / Android `WidgetStrings.kt`. 새 문구는 **4개 언어를 함께** 넣는다.
  - 위젯 선택 화면 이름·설명: iOS는 `configurationDisplayName(WidgetLanguage.current…)`(저장된 스냅샷 언어 → 없으면 기기 언어), Android는 OS 리소스 `res/values`(**기본 영어**)·`values-ko`·`values-ja`·`values-zh`가 기기 언어로 고른다.
  - 번역하지 않는 것: 품목명(사용자 입력), D-Day 배지, `ToggleRoutineIntent`의 title·description(`isDiscoverable = false`라 사용자에게 보이지 않음), 확장 `displayName`.
- **Expo Go:** 브리지 모듈(`modules/reset-day-widget`)은 `requireOptionalNativeModule`이라 null → 동기화는 `dailyLog` 기록만 한다. 위젯 확인은 development 빌드에서.
- **iOS 위젯 간격 (2026-12-05):** 모든 위젯에 `.contentMarginsDisabled()` + `WidgetMetrics`(`Theme.swift`: 가장자리 12 · 카드 안쪽 8×6 · 카드 모서리 10 · 행 간격 5)를 쓴다. 숫자를 뷰에 직접 쓰지 않는다.
  - '오늘의 리셋' 완료 행은 '완료' 글자 없이 민트 체크 + 흐린 이름(이름 폭 확보, 접근성 라벨에는 '완료' 포함). 미완료 행만 D-Day 배지.
- **CNG 유지:** iOS 위젯 코드는 `targets/widget/`(`@bacons/apple-targets`), Android 위젯은 로컬 모듈의 `android/` 안(매니페스트·`res/` 병합)에 둔다. `ios/`·`android/`를 직접 고치지 않는다.
- Android 위젯 코드는 minSdk 24 때문에 `java.time`을 쓰지 않는다 (`LocalDay.kt`).
- ⚠️ 한계: Android는 위젯 ✓ 후 앱을 열기 전까지 해당 품목의 예정 알림을 지울 수 없다 (expo-notifications 내부 예약). iOS는 `userInfo["body"]["itemId"]`로 지운다.


### 3.9 다국어(i18n) — `src/i18n/` (2026-11-13)

- **지원 언어:** `ko`·`en`·`ja`·`zh`(간체). 설정 `language: 'system' | 'ko' | 'en' | 'ja' | 'zh'`(기본 `'system'`, `reset-day-settings` v4 — 이전 버전은 migrate에서 `'system'`).
  - `'system'`이면 `expo-localization`의 첫 번째 기기 언어(`languageCode`)가 ko·en·ja·zh 중 하나면 그 언어, **그 외는 `en`** (`resolveLanguage` / `deviceLanguage`, `src/i18n/resolve.ts`). zh는 간체·번체 모두 `zh`.
- **구조:** `types.ts`(언어 타입) · `resolve.ts`(기기 언어 해석) · `messages/ko.ts`(**원본**, `Messages` 타입) · `messages/{en,ja,zh}.ts`(`: Messages`로 같은 키 강제) · `index.ts`(`MESSAGES`·`getMessages`·`localizePreset`·`formatBackupError`) · `useI18n.ts`(`{ lang, t }` 훅, 훅 밖은 `getCurrentLanguage()`).
  - 숫자·이름을 끼우는 문구는 함수 값(`t.home.summaryOverdue(n)`). 새 키는 ko에 먼저 추가하면 다른 3개 언어가 tsc 에러로 누락을 알려 준다.
  - `src/utils/`는 문구를 만들지 않는다: `validateDraft`는 `DraftErrorCode`, `parseBackup`은 `BackupError`를 돌려주고 화면이 `t.draftErrors[code]`·`formatBackupError(t, error)`로 바꾼다. 알림·Android 채널·구매 Alert처럼 utils가 직접 문구를 쓰는 곳은 `language`를 인자로 받아 `getMessages(language)`를 쓴다.
  - 순환 import 금지: `src/utils/*`·store는 `useI18n.ts`를 import하지 않는다 (`@/i18n` index·`resolve`만).
- **데이터 호환성:** `ConsumableCategory` 값(`'욕실' | '주방' | '생활/가전' | '자동차' | '기타'`)·필터 키 `'전체'`는 저장·로직용 내부 키로 그대로 두고, 화면에만 `t.categories[category]`·`t.allCategories`를 쓴다. 저장 데이터·백업 JSON 형식은 바뀌지 않았다.
- **프리셋:** `ConsumablePreset.id`(`PresetId` 8종)를 추가했다. 칩 이름과 탭해서 만들어지는 품목명은 `localizePreset(preset, lang)` → `t.presets[id]`(현재 언어). `presets.ts`의 `name`은 한국어 원본.
  - **중복 판정은 4개 언어 이름 모두로 한다** (`isPresetRegistered(id, registeredNames)` / `presetNameVariants(id)`, `normalizeName` 기준). 한국어로 '칫솔'을 추가한 뒤 영어로 바꿔도 'Toothbrush'는 '추가됨'이다. 저장 데이터에는 프리셋 ID를 남기지 않는다(스키마 변경 없음).
- **날짜 표시:** `formatDisplayDate`·`formatFullDate`·`formatMonthLabel`·`formatTimeOfDay`는 `language`가 **필수 인자**다 (date-fns `ko`·`enUS`·`ja`·`zhCN`).
  - 예) `11월 23일 (월)` / `Nov 23 (Mon)` / `11月23日(月)` / `11月23日 周一`, 시각 `오전 09:00` / `9:00 AM` / `午前9:00` / `上午9:00`. 저장 형식은 항상 `YYYY-MM-DD`. D-Day 배지(`D-3`·`D-Day`·`D+2`)는 모든 언어 공통.
- **법적 문서:** 전문은 한국어 원본(정본)만 있다. 다른 언어에서는 제목·버튼만 번역하고 문서 위에 '한국어가 정본' 안내(`t.legal.koreanOnlyNote`)를 띄운다. 번역본을 만들면 `docs/legal/` 원본과 빌드 스크립트를 함께 고친다.
- **번역하지 않는 것:** 품목명(사용자 입력), 콘솔 로그, 쿠팡 전용 한국어 상수(`AFFILIATE_DISCLOSURE`·`PRIVATE_RELAY_TIP` — ko에서만 노출). 홈 화면 위젯 문구는 §3.8 '위젯 다국어'.
- **앱 표시 이름·지원 언어 (2026-12-05, 네이티브 → 새 빌드 필요):** app.json `locales` → `languages/{ko,en,ja,zh-Hans}.json`(`ios.CFBundleDisplayName`·`android.app_name`) = 리셋데이 / ResetDay / リセットデイ / 重置日. 기본값(app.json `name`)은 '리셋데이'.
  - iOS: `ios.infoPlist.CFBundleAllowMixedLocalizations: true` + `expo-localization` 플러그인 `supportedLocales.ios: [ko, en, ja, zh-Hans]` → `CFBundleLocalizations` (App Store '언어' 목록이 이것으로 정해진다). 그 외 기기 언어는 개발 지역(en) 이름 'ResetDay'.
  - Android: `supportedLocales.android`는 **넣지 않는다** — 플러그인이 `resourceConfigurations`로 나머지 언어 리소스를 걸러 내 위젯 `values-zh` 등이 빠질 수 있다. 앱 이름만 `values-b+xx/strings.xml`로 현지화된다 (그 외 언어는 기본값 '리셋데이').
  - 이름을 바꾸면 `languages/*.json`만 고친다 (`getAppDisplayName`이 같은 파일을 읽는다).
- **구매 링크 분기:** §4.2 맨 위 "언어별 분기" 참고 (ko = 쿠팡 파트너스 / en·ja·zh = 구글 쇼핑).

---

## 4. Monetization Architecture

> 수익화 상수(쿠팡 파트너 ID, 원격 설정 URL, 키워드 링크 슬롯, AdMob ID)는 모두 **`src/constants/monetization.ts`** 한 곳에서 관리한다.

### 4.1 AdMob 광고 (런타임 자동 전환 어댑터) — `src/components/AdComponents.tsx` + `src/utils/admob.ts`

- 화면 코드는 오직 `AdComponents.tsx`의 export만 사용한다 (Props 고정):
  - `AdBannerPlaceholder` — 메인 리스트 푸터(스크롤 콘텐츠 맨 끝)의 배너 (320×50, 50pt 높이 점유). **광고 위치는 이 배너 계열 4곳뿐이다** (2026-12-14 승인): 소모품 목록 푸터·구독 목록 푸터 `AdBannerPlaceholder`(빈 목록이면 숨김), 소모품·구독 추가 모달 하단 `InlineAdBanner`, 설정 탭 상단 `InlineAdBanner`(`AdComponents.tsx`, 가용 폭 < 320이면 미표시). 전면·보상형 광고는 없다.
  - ⛔ 전면·보상형 광고는 넣지 않는다 (2026-11-09 결정, `InterstitialAdModal`·교체 완료 카운터 제거). 다시 넣으려면 개인정보처리방침도 함께 고친다.
- `src/utils/admob.ts`가 런타임 환경을 감지한다:
  - **Expo Go / 웹 / 패키지 미설치 / 네이티브 모듈 미링크** → `googleMobileAds === null` → Liquid Glass **Mock UI**.
  - **EAS Build + 패키지 설치** → `try { require('react-native-google-mobile-ads') }`로 지연 로드 → **실제 광고**.
  - 판별 순서: `Platform`(ios/android) → `isRunningInExpoGo()` → `TurboModuleRegistry.get('RNGoogleMobileAdsModule')` → `require`.
  - Metro는 try/catch 안의 `require`를 옵셔널 의존성으로 처리하므로(`allowOptionalDependencies`) 패키지가 없어도 번들 에러가 나지 않는다.
  - ⚠️ `react-native-google-mobile-ads`를 **절대 정적 `import` 하지 않는다** (Expo Go 크래시). 새 API가 필요하면 `admob.ts`의 최소 타입 선언에 추가해 쓴다.
- 광고 ID: `ADMOB_CONFIG` (`monetization.ts`). **✅ 실제 ID 반영 완료 (2026-11-09)** — `react-native-google-mobile-ads` 설치 + `app.json` 플러그인 설정까지 끝났다.

  | 항목 | iOS | Android |
  | --- | --- | --- |
  | 앱 ID (`~`) | `ca-app-pub-9266769830924125~3005723586` | `ca-app-pub-9266769830924125~7462000038` |
  | 배너 단위 ID (`/`) | `ca-app-pub-9266769830924125/1299986179` | `ca-app-pub-9266769830924125/3814468879` |

  - `getAdUnitId()`: **`__DEV__`에서는 무조건 Google 테스트 ID**(`TestIds`, 모듈이 없으면 같은 값의 `ADMOB_TEST_UNIT_IDS`) — 무효 트래픽으로 인한 계정 정지 방지. 프로덕션(`!__DEV__`)에서만 실제 단위 ID.
  - **맞춤형 허용:** `requestNonPersonalizedAdsOnly: false`. ATT 미요청이라 iOS IDFA는 쓰지 않고 Android 광고 ID는 기기 설정에 따른다. UMP(AdsConsent) 도입(1.1.1) — `src/utils/adsConsent.ts`, EEA·UK는 동의 후에만 광고 요청, 설정 '광고 개인정보 옵션'에서 변경.
  - App ID는 `ADMOB_CONFIG.appId`와 `app.json` 플러그인(`iosAppId`/`androidAppId`) **두 곳이 같은 값**이어야 한다.
- `app.json` 플러그인 설정 (`npx expo config --type introspect`로 Info.plist 반영 확인):
  - ⛔ `userTrackingUsageDescription`(iOS `NSUserTrackingUsageDescription`)은 **넣지 않는다** (2026-11-09 제거). ATT 팝업을 띄우지 않는데 문구만 있으면 Apple 심사 반려(Guideline 5.1.2) 사유가 된다. introspect 결과에 `NSUserTrackingUsageDescription`이 없어야 한다.
  - `skAdNetworkItems` → iOS `SKAdNetworkItems` 50개 (Google `cstr6suwn9` + Google 권장 서드파티 구매자 목록, https://developers.google.com/admob/ios/3p-skadnetworks 2026-11-09 기준). 플러그인은 이 옵션이 없으면 아무것도 넣지 않으므로 **목록을 지우지 않는다**. Google이 목록을 갱신하면 같이 갱신한다.
- 실광고 로드 실패 시: 배너는 Mock 자리표시자로 자리를 유지한다 → 사용자 흐름을 막지 않는다.
- ATT: 사용하지 않는다 (권한 요청·문구 모두 없음, `NSUserTrackingUsageDescription` 금지). 맞춤형 광고 허용 상태(`requestNonPersonalizedAdsOnly: false`)이며 UMP 도입(1.1.1, canRequestAds일 때만 SDK 초기화·배너). ATT를 추가하려면 `expo-tracking-transparency` + 문구를 넣고 방침(§3.5.1)·스토어 라벨도 고친다.

#### AdMob 실광고 동작 확인 (EAS Build)

1. ✅ AdMob 콘솔 앱·배너 단위 발급 / ✅ `ADMOB_CONFIG` 반영 / ✅ `npx expo install react-native-google-mobile-ads` / ✅ `app.json` 플러그인(App ID·SKAdNetwork, ATT 문구 없음)
2. ✅ `app-ads.txt` 게시: https://yksoon.github.io/app-ads.txt (§3.5.2). 스토어의 '개발자 웹사이트'를 `https://yksoon.github.io/`로 등록해야 AdMob이 찾는다.
3. 개발 빌드: `npx eas-cli@latest build --profile development` → **테스트 광고**가 뜨는지 확인 (Expo Go에서는 계속 Mock UI).
4. 프로덕션 빌드: `npx eas-cli@latest build --profile production` → 실제 광고. 승인 직후에는 광고가 바로 채워지지 않을 수 있다(수 시간~수일).
5. 스토어 게시 후 AdMob 콘솔 > 앱 > app-ads.txt에서 인증 상태 확인 (최대 24시간). 내용: `google.com, pub-9266769830924125, DIRECT, f08c47fec0942fa0` — 도메인 루트만 인정된다.
6. ⚠️ 프로덕션 빌드를 내 기기에서 테스트할 때는 실제 광고를 반복 노출·클릭하지 않는다. 필요하면 AdMob 콘솔에 테스트 기기를 등록한다.

### 4.2 쿠팡 파트너스 하이브리드 연결 — `src/utils/affiliate.ts`

#### 언어별 분기 (2026-11-13) — `openPurchaseLink(item, lang)` / `resolvePurchaseLink(item, config, lang)`
- **공통 1순위:** 사용자가 넣은 유효한 `item.purchaseUrl` → 언어와 무관하게 연다 (`link.coupang.com`이면 아래 Safari 없는 경로).
- **한국어(`ko`):** 아래 쿠팡 파트너스 하이브리드 연결을 **그대로** 쓴다 (111종 슬롯 → `fetch` → `coupang://` 추출 → `coupang://search` → 미설치 시 홈 단축 링크). 이 경로의 동작은 언어 분기 도입 전과 같다.
- **영어·일본어·중국어(`en`·`ja`·`zh`):** 쿠팡을 거치지 않고 구글 쇼핑 검색을 `Linking.openURL`로 바로 연다 — `buildGoogleShoppingUrl()`:
  `GOOGLE_SHOPPING_SEARCH_URL` = `https://www.google.com/search?tbm=shop&q={품목명}&hl={hl}`, `hl`은 `GOOGLE_SHOPPING_HL`(`en`·`ja`·`zh-CN`) (`monetization.ts`). 제휴·트래킹 없음 → 수익 없음.
  - 구매 버튼 문구: 기본 `Find Best Price` / `最安値をチェック` / `查看最低价`, D-3 이하 강조 `⚡ Buy Now` / `⚡ 今すぐ購入` / `⚡ 立即购买` ('로켓배송' 문구는 ko 전용).
- **공정위 대가성 문구(`AffiliateDisclosure`)는 ko에서만 렌더링한다** (메인 푸터·`ItemFormModal`). en·ja·zh는 쿠팡 파트너스를 거치지 않으므로 숨긴다(컴포넌트가 `null`). ko에서는 기존대로 삭제·숨김 금지.
- 설정 '앱 정보'의 `PRIVATE_RELAY_TIP`(쿠팡 비공개 릴레이 안내)도 ko에서만 보인다.
- 아래 내용은 모두 **ko 경로**의 사양이다.

**최종 구조: 핵심 15종 + 생활 소모품 48종 + 세부 품목 47종 + 추가 품목(총 111종)은 공식 단축 링크로 직행, 그 외 모든 사용자 정의 품목은 안내 팝업 없이 쿠팡 앱 검색창으로 직행.**
- ⛔ 쿠팡 웹 검색 URL 금지 (`www.coupang.com/np/search`, `m.coupang.com/nm/search`, `applink.coupang.com` 등) — 아이폰 사파리 리다이렉트 중 `%` 인코딩이 깨져 Akamai `Access Denied`(요청하신 페이지의 사용권한이 없습니다)가 난다 (실기기 확인).
  사용자가 직접 넣은 `purchaseUrl`도 이 패턴(`BLOCKED_PURCHASE_URL_PATTERNS`)이면 무시하고 다음 단계로 넘긴다.
- ⚠️ 검색 결과 URL(`np/search?q=...`)로 만든 단축 링크는 `link.coupang.com`이어도 내부적으로 `applink`로 리다이렉트되어 같은 차단 에러가 날 수 있다. 새 링크는 **단일 상품 상세페이지**로 만들고, 아이폰 실기기에서 열리는지 확인한 뒤 등록한다.
- ⚠️ `coupang://search` 딥링크 경로는 파트너스 트래킹이 붙지 않아 수익이 집계되지 않는다 → 자주 쓰는 품목은 슬롯 키워드·링크로 커버한다.

구매 버튼 클릭 시 (`resolvePurchaseLink` / `openPurchaseLink`, **안내 팝업 없음**):

1. **1순위:** 사용자가 직접 입력한 `item.purchaseUrl`(예전 에러 주소 제외) → 바로 연다.
2. **2순위 (제휴 ON):** 111종 복합 키워드에 매칭되는 공식 단축 링크 → **Safari 없이** 앱 내부 fetch로 `coupang://` 딥링크를 추출해 연다 (아래 "Safari를 띄우지 않는 단축 링크 열기"). 쿠팡 앱이 없으면 검색어 복사 + 쿠팡 홈 단축 링크(슬롯 링크는 웹으로 열지 않음).
3. **3순위 (그 외 모든 품목):**
   1. `Clipboard.setStringAsync(item.name)`으로 품목명을 **조용히** 복사한다 (Alert 없음, 실패해도 무시).
   2. 쿠팡 앱 검색 딥링크 `coupang://search?q=${encodeURIComponent(item.name)}`를 `Linking.openURL`로 연다.
   3. 앱이 없어 실패(catch)할 때만 `defaultHomeLink`(기본 `DEFAULT_COUPANG_HOME_LINK` = `https://link.coupang.com/a/iuhxbjtYzs`)를 연다.
- **제휴 OFF(`isEnabled: false`, 비상용 킬스위치 작동 시):** 2순위를 건너뛰고 같은 딥링크를 시도한다. 실패하면 트래킹 없는 `COUPANG_PLAIN_HOME_URL`(`https://www.coupang.com/`)을 연다.
- `canOpenURL`은 쓰지 않는다 (iOS는 `LSApplicationQueriesSchemes` 등록이 필요하고 Expo Go에서는 불가).
- 모든 경로가 실패했을 때만 '링크를 열 수 없어요' Alert를 띄운다 (`openPurchaseLink`가 처리, 화면은 호출만).

#### Safari를 띄우지 않는 단축 링크 열기 (`openPartnerLinkWithoutSafari` / `resolvePartnerDeepLink`)

- **원인 (실기기 확인):** 쿠팡 앱이 완전히 종료된 상태에서 `Linking.openURL('https://link.coupang.com/...')`를 호출하면, iOS가 유니버설 링크 대신 **Safari를 먼저** 연다. 이때 iCloud 비공개 릴레이·VPN이 켜져 있으면 Safari가 프록시 IP(Cloudflare 140.248.x.x 등)로 나가서 쿠팡 Akamai **403 Access Denied**가 난다.
  반면 **앱 내부 `fetch`는 비공개 릴레이를 타지 않아** 파트너스 서버에 정상 도달한다(200/302).
- ⛔ 따라서 **`link.coupang.com` 단축 링크를 `Linking.openURL`로 바로 열지 않는다.** 매칭 슬롯 링크와 사용자가 넣은 `link.coupang.com` 링크 모두 아래 순서를 따른다.
  1. 앱 내부 `fetch(shortUrl, { method: 'GET', redirect: 'follow' })`로 리다이렉트를 따라간다 (타임아웃 `AFFILIATE_LINK_RESOLVE_TIMEOUT_MS` = 2000ms).
  2. `extractCoupangDeepLink(response.url, body)`로 최종 URL·본문에서 `coupang://` 딥링크를 추출해 연다.
     - 추출 전에 HTML 엔티티(`&amp;`)·JS 이스케이프(`\/`, `\uHHHH`, **`\xHH`**)를 푼다. 쿠팡 랜딩 페이지는 딥링크를 `'coupang\x3A\x2F\x2Fmlp\x3F…'`로 넣어 둔다 (2026-11-09 확인).
       URL 인코딩(`coupang%3A%2F%2F`)은 별도 후보로만 풀어 낸다 (바깥 딥링크의 `rUrl=` 파라미터를 깨지 않도록).
     - 후보가 여러 개면 `lptag=`(인코딩된 `lptag%3D` 포함)가 붙은 것을 우선한다.
  3. 추출 실패(딥링크 없음·타임아웃·네트워크 오류) → `coupang://search?q=<슬롯 대표 검색어>`로 쿠팡 앱을 직접 깨운다 (콜드 스타트 OK).
     - 검색어는 `getSearchQuery()`: 매칭된 슬롯의 `searchQuery ?? label`(예: `'광순 칫솔'` → `'칫솔'`), 원격 전용 키워드는 키워드 자체, 미매칭이면 품목명 그대로.
  4. `coupang://`가 모두 실패할 때(**쿠팡 앱 미설치**)만 웹 브라우저로 연다 (`webFallback`, 2026-11-13).
     - **매칭 슬롯(`'home'`):** 슬롯 단축 링크를 웹으로 열지 않는다. 슬롯 링크는 대부분 `np/search` 검색 결과 기반이라 모바일 브라우저 리다이렉트 중 `applink` 인코딩이 깨져 '요청하신 페이지의 사용권한이 없습니다'가 난다.
       → 미매칭 품목과 같이 검색어(`getSearchQuery()`)를 `Clipboard`로 **조용히 복사**하고 쿠팡 홈 `getWebHomeUrl()`(제휴 ON `defaultHomeLink` / OFF `COUPANG_PLAIN_HOME_URL`)을 연다 (`openWebHome`).
     - **사용자가 넣은 `link.coupang.com` 링크(`'shortUrl'`):** 그 링크를 그대로 연다 (사용자가 고른 상품 페이지).
     - 단, 앱 요청까지 `403`·`Access Denied`였다면(VPN 등) 열어도 403이므로 'VPN/비공개 릴레이를 잠시 꺼주세요' Alert(`[닫기]` / `[그래도 열기]`)를 띄운다. 홈 링크는 슬롯 요청에서 이미 차단이 확인됐으면 다시 확인하지 않는다.
     - 1~3단계(앱 내부 fetch → 추출 딥링크 → `coupang://search`)는 쿠팡 앱 설치 기기에서 잘 동작하므로 바꾸지 않는다.
- **네트워크 오류는 '차단'으로 보지 않는다.** 리다이렉트가 `coupang://` 같은 비 HTTP 스킴으로 가면 iOS `fetch`가 네트워크 오류를 낸다. 이것을 차단으로 오판하면 앱 미설치 사용자가 웹 폴백 대신 잘못된 안내를 보게 된다.
- 추출 결과는 단축 링크별로 `AFFILIATE_LINK_RESOLVE_CACHE_MS`(10분) 동안 재사용한다 (재탭 즉시 열기, 판정은 `isWithinMs`). 타임아웃·오류 결과는 캐시하지 않는다.
- 미매칭 품목은 처음부터 `coupang://search`를 열므로 `fetch`하지 않는다. 앱이 없어 홈 단축 링크로 갈 때만 같은 차단 확인을 한다.
- ⚠️ 쿠팡 앱도 없고 비공개 릴레이가 켜진 기기에서는 마지막 웹 폴백에서 403이 날 수 있다 → 설정 모달 '앱 정보'에 `PRIVATE_RELAY_TIP` 안내를 유지한다 ("💡 쿠팡 연결 시 '권한 없음' 화면이 뜨면 iPhone 설정 > iCloud > 비공개 릴레이를 잠시 꺼주세요.").
- ⚠️ 추출한 `coupang://` 딥링크나 `coupang://search` 경로로 들어간 구매가 파트너스 실적(AF6940907)으로 집계되는지는 쿠팡 리포트로 확인해야 한다. 트래킹 쿠키는 앱 `fetch`의 쿠키 저장소에 남고 쿠팡 앱으로 넘어가지 않을 수 있다.

#### 슬롯 111종(핵심 15 + 생활 48 + 세부 47 + 추가 1) & 매칭 규칙 — `PRODUCT_LINK_SLOTS` (`src/constants/monetization.ts`) + `matchKeywordLink`

| 슬롯 | 단축 링크 | 복합 키워드 |
| --- | --- | --- |
| 칫솔 | `iuhzp5dTCS` | 칫솔 |
| 샤워기 필터 | `iuhA2toIAS` | 샤워기필터, 샤워필터, 샤워헤드필터 |
| 주방 수세미 | `iuhCTxkOQ0` | 주방수세미, 수세미, 설거지수세미 |
| 정수기 필터 | `iuhDLadTYO` | 정수기필터, 언더싱크필터, 직수정수기필터 |
| 에어컨 필터 | `iuhFbLtfzg` | 에어컨필터 |
| 렌즈 세척액 | `iuhFQqmPKe` | 렌즈세척액, 렌즈보존액 |
| 자동차 와이퍼 | `iuhGGEjiCa` | 자동차와이퍼, 와이퍼, 차량용와이퍼 |
| 자동차 엔진오일 | `iuhHJBrZxA` | 자동차엔진오일, 엔진오일 (바이크 키워드 있으면 제외) |
| 브리타 필터 | `iuk2I5YU1Y` | 브리타필터, 브리타, 브리타리필, 막스트라 (priority 1) |
| 세면대 필터 | `iuk3kWZvB6` | 세면대필터, 수전필터 |
| 공기청정기 필터 | `iuk3TbvTSC` | 공기청정기필터, 공청기필터 |
| 면도날 | `iuk4pk1DEW` | 면도날, 면도기날 |
| 물걸레 청소포 | `iuk41PWyrs` | 물걸레청소포, 청소포 |
| 돌돌이 리필 | `iuk5ANqGoS` | 테이프크리너, 테이프크리너리필, 돌돌이, 돌돌이리필, 찍찍이리필 |
| 제습제 | `iuk56i15YO` | 제습제, 옷장제습제 |

**생활 소모품 48종** (2026-11-09 간편 링크로 쿠팡 검색 결과 URL `np/search?q=<검색어>`에서 발급, `iw8…`). 키워드 전체는 `PRODUCT_LINK_SLOTS` 참고.
- 가전: 청소기 필터, 로봇청소기 소모품, 가습기 필터, 건조기 필터, 세탁조 클리너, 비데 필터, 커피 필터, 커피 캡슐, 탄산 실린더
- 구강·욕실·위생: 치실, 치약, 가글, 샴푸, 바디워시, 핸드워시, 샤워볼, 수건, 면봉, 화장솜, 쉐이빙폼, 생리대, 기저귀, 콘택트렌즈, 마스크, 변기 세정제
- 주방·세탁·생활: 화장지, 키친타월, 물티슈, 주방세제, 식기세척기 세제, 세탁세제, 섬유유연제, 쓰레기봉투, 지퍼백·위생백, 고무장갑, 행주, 배수구 거름망, 배수구 클리너, 건전지, LED 전구, 방향제·탈취제, 모기향·모기약, 프린터 잉크·토너, 생수
- 자동차: 워셔액, 자동차 배터리 / 반려동물: 고양이 모래, 배변패드
- 겹침 방지: `'마스크'`(마스크팩)·`'토너'`(화장품)·`'콘택트렌즈'`(렌즈세척액과 동률)는 키워드로 넣지 않는다. 화장지 슬롯은 `휴지통`, 샴푸 슬롯은 `강아지`·`고양이`·`애견`·`반려견`·`반려묘`가 있으면 제외한다.

**세부 품목 47종** (2026-11-09 발급, `iw9…`). 상위 슬롯과 검색 결과가 달라야 하는 하위 품목·브랜드를 따로 뺐다. 상위 슬롯 키워드보다 길어서 더 긴 키워드 규칙으로 이긴다.
- 핵심 15종에서: 전동칫솔모(전동칫솔·칫솔모·칫솔헤드), 치간칫솔, 일회용 수세미, 차량용 에어컨 필터(캐빈필터), 렌즈 케이스, 리뉴, 주방 수전 필터(싱크대필터), 정전기 청소포, 질레트, 도루코, 물먹는하마
- 생활 48종에서: 로봇청소기 물걸레·먼지봉투, 다이슨 필터, 가습기 심지, 비데 노즐, 네스프레소, 돌체구스토, 구강세정기 팁, 린스, 팬티라이너, 탐폰, 입는 생리대, 컬러렌즈, 한달 렌즈, 덴탈 마스크, 락스, 욕실 세정제, 각티슈, 식기세척기 린스, 캡슐 세제, 종량제 봉투, 음식물 쓰레기봉투, 위생백, 주방 랩, 일회용 위생장갑, 니트릴 장갑, AA·AAA 건전지, 형광등, 차량용 방향제, 섬유 탈취제, 디퓨저 리필, 모기 기피제, 프린터 토너, 두부 모래, 벤토나이트 모래
- 브랜드 슬롯(질레트·도루코·리뉴)은 `'질레트 면도날'`처럼 품목명과 같이 쓰면 길이가 같아 상위 슬롯이 이기므로 `질레트면도날` 같은 결합 키워드를 함께 둔다. 새 세부 슬롯을 만들면 상위 슬롯에서 해당 키워드를 빼고 경계 사례를 다시 확인한다.

- `DEFAULT_KEYWORD_LINKS`(키워드 → 링크)는 위 슬롯에서 파생된다. 원격 설정 `keywordLinks`의 기본값이다.
- 매칭 순서: 품목명을 **공백 제거 + 소문자**로 정규화한다 → 품목명에 키워드가 **포함**된 후보를 모은다 → 그 슬롯의 제외 키워드에 걸린 후보는 뺀다 → **priority 높은 순, 같으면 더 긴 키워드 순**으로 하나를 고른다.
  - **카테고리 보정 (`CATEGORY_MATCH_PREFIX`):** 품목 카테고리가 `자동차`면 품목명 앞에 `차량용`을 붙여 매칭한다. 예) 카테고리 자동차 + `'에어컨 필터'` → 차량용 에어컨 필터, `'방향제'` → 차량용 방향제, `'배터리'` → 자동차 배터리. 다른 카테고리는 이름만 본다.
  - 추가 품목: 미닉스 필터(`ixcJD4nCjQ`, 미닉스·미닉스필터 — 음식물처리기 필터).
  - 제외 키워드: 엔진오일 슬롯은 `슈퍼커브`·`오토바이`·`바이크`·`스쿠터`·`이륜차`·`모터사이클`·`pcx`가 있으면 제외한다.
  - 예) `'브리타 정수기 필터'` → 브리타 / `'거실 에어컨 필터'` → 에어컨 필터 / `'자동차 에어컨 필터'` → 차량용 에어컨 필터 / `'남편 전동칫솔모'` → 전동칫솔모.
  - 예) `'슈퍼커브 필터'`·`'슈퍼커브 엔진오일'`·`'강아지 샴푸'`·`'휴지통'`·`'마스크팩'`·`'토너'` → 매칭 없음 → 쿠팡 앱 검색.
- ⛔ **`'필터'`·`'오일'`·`'렌즈'`·`'샤워기'`·`'에어컨'`·`'청소'` 같은 1단어 일반 명사를 단독 키워드로 넣지 않는다.** 키워드를 추가하면 위 경계 사례가 그대로 앱 검색으로 가는지 확인한다.
- 제외 키워드·priority 규칙은 앱 코드의 슬롯 정의에만 있다. 원격으로 추가한 키워드는 규칙 없이(priority 0) 매칭된다.

```ts
export interface AffiliateConfig {
  isEnabled: boolean;
  keywordLinks: Record<string, string>; // 로컬 DEFAULT_KEYWORD_LINKS + 원격 keywordLinks 병합 — 공식 단축 링크만
  defaultHomeLink: string;              // 쿠팡 앱이 없을 때 여는 쿠팡 홈 공식 단축 링크
}
```

- **상수 위치 (`src/constants/monetization.ts`):** `COUPANG_PARTNER_ID`(`'AF6940907'`), `AFFILIATE_CONFIG_URL`, `AFFILIATE_LOCAL_ENABLED`, `COUPANG_PARTNER_LINK_PREFIX`, `COUPANG_APP_SEARCH_DEEPLINK`, `DEFAULT_COUPANG_HOME_LINK`, `COUPANG_PLAIN_HOME_URL`, `BLOCKED_PURCHASE_URL_PATTERNS`, `PRODUCT_LINK_SLOTS`, `DEFAULT_KEYWORD_LINKS`.
  - 키워드 링크·홈 링크(원격 포함)는 `https://link.coupang.com/` 접두사일 때만 인정한다.
- **원격 제어:** 원격 JSON(`AFFILIATE_CONFIG_URL` = https://yksoon.github.io/affiliate-config.json, §3.5.2)에서 `isEnabled`·`keywordLinks`·`defaultHomeLink`를 가져온다.
  - **캐시 우회:** `fetch(url?t=<시각>, { cache: 'no-store', headers: Cache-Control/Pragma no-cache })` — 기기 HTTP 캐시와 Pages CDN(10분) 캐시를 모두 피한다. 앱 실행당 1회만 요청한다.
  - 값을 바꾸려면 `docs/affiliate-config.sample.json`을 고치고 `bash scripts/deploy-site.sh`로 배포한다.
  - 원격 JSON 템플릿: `docs/affiliate-config.sample.json` (111종 키워드 링크 262개 + `defaultHomeLink`). **`DEFAULT_KEYWORD_LINKS`에서 생성하므로** 슬롯을 바꾸면 샘플도 다시 생성해 동기화한다.
  - `isEnabled`·`defaultHomeLink`는 원격 값이 우선한다. `keywordLinks`는 로컬 맵에 원격 맵을 덮어써 병합한다.
  - 예전 필드(`productLinks`, `searchUrlTemplate`, `partnerTag`)는 무시한다. 캐시에는 원격 원본 JSON을 저장한다.
  - 타임아웃 적용, 실패 시 **로컬 폴백 설정** 사용. 원격 설정 실패가 앱 사용을 막아서는 안 된다.
  - **`isEnabled`는 비상용 킬스위치(Kill Switch)다 — 평소·스토어 심사 제출 시 모두 `true`.**
    - 실물 상품 외부 구매 링크(쿠팡 파트너스)는 유틸리티 앱에서 허용되는 기능이므로, 심사 때만 껐다가 승인 후 켜지 않는다. 심사 중과 출시 후 동작이 다르면 오히려 오해(Guideline 2.3.1 '숨겨진 기능')를 살 수 있다.
    - `false`로 바꾸는 경우는 **쿠팡 링크 장애**(단축 링크 차단·리다이렉트 오류 다발)나 **쿠팡 파트너스 정책 변경** 등 긴급 상황뿐이다. 이때 매칭 링크를 건너뛰고 일반 쿠팡 앱 검색 → 트래킹 없는 쿠팡 홈으로 전환된다.
    - 원격 값이 로컬보다 우선하므로 앱 재빌드 없이 즉시 전환된다. 로컬 폴백 `AFFILIATE_LOCAL_ENABLED`도 `true`로 둔다.
- **동적 버튼 UX:**
  - 기본: 일반 톤 구매 버튼.
  - **D-3 이하(지난 경우 포함)**: 주황/빨간색 강조 + 문구 `[⚡ 최저가로 로켓배송 받기]`.
- **필수 공정위 대가성 문구 (한국어에서 삭제·숨김 금지 — en·ja·zh는 쿠팡 미연결이라 숨김, 위 '언어별 분기'):**
  - 메인 리스트 하단 푸터 및 상세(편집) 모달에 상시 노출(ko), **11px 회색 텍스트**:
  - `"제공되는 구매 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."`

---

## 5. Directory Structure

> ⚠️ SDK 58 기본 템플릿은 라우트를 **`src/app/`** 에 둡니다 (`tsconfig` 경로 별칭 `@/*` → `./src/*`). 루트 `app/` 대신 `src/app/`을 라우트 폴더로 사용합니다.

```
reset-day-app/
├── src/
│   ├── app/                          # Expo Router 라우트 (화면 전용)
│   │   ├── _layout.tsx               # 루트 레이아웃(Slot): 하이드레이션 대기 → 전체 알림 재예약, 알림 설정 변경 구독
│   │   └── index.tsx                 # 메인: 카드 리스트, 프리셋, FAB, 대가성 문구 푸터, 하단 배너
│   ├── i18n/                         # 다국어 (§3.9): types · resolve(기기 언어) · useI18n 훅 · index
│   │   └── messages/                 # ko.ts(원본·Messages 타입) · en.ts · ja.ts · zh.ts
│   ├── types/
│   │   ├── consumable.ts             # ConsumableItem, ConsumableCategory, PresetId
│   │   └── widget.ts                 # WidgetSnapshot, WidgetPendingAction (위젯 계약)
│   ├── constants/
│   │   ├── monetization.ts           # 쿠팡 파트너스 ID·원격 설정 URL·키워드 링크 슬롯 + ADMOB_CONFIG
│   │   ├── theme.ts                  # 디자인 토큰 (colors, spacing, radius, fontSize, shadow) + useAppTheme(테마 설정 반영)
│   │   ├── presets.ts                # 추천 프리셋 8종 + 빠른 주기 선택값
│   │   └── icons.ts                  # 아이콘 키 → lucide 컴포넌트 맵
│   ├── store/
│   │   ├── useConsumableStore.ts     # zustand + persist(AsyncStorage), 알림과 쌍으로 동작하는 액션
│   │   └── useSettingsStore.ts       # 화면 테마·언어·리스트 보기 방식·접힌 카테고리·알림 설정·가이드 확인 persist(v5), Appearance 오버라이드
│   ├── hooks/
│   │   └── useToday.ts               # 오늘 날짜 (앱 복귀 시 자정 경과 반영)
│   ├── utils/
│   │   ├── useResponsiveLayout.ts    # 4방향 insets + 창 폭 기반 Compact/Expanded, 힌지 정렬 2열 폭, 다이얼로그 배치
│   │   ├── date.ts                   # date-fns 기반 날짜 계산 (유일한 날짜 로직 위치)
│   │   ├── consumable.ts             # 품목 생성/검증/정렬/긴급도
│   │   ├── notifications.ts          # 권한/채널/시점별 문구/rescheduleAllNotifications(직렬 큐·병합·60개 상한)
│   │   ├── affiliate.ts              # 원격 설정 fetch + 3단계 링크 매칭 + 대가성 문구
│   │   ├── admob.ts                  # AdMob 런타임 어댑터 (Expo Go 감지 → Mock / 네이티브 → 실광고)
│   │   ├── backup.ts                 # 백업 JSON 직렬화/검증
│   │   ├── appVersion.ts             # 스토어 빌드 버전 표시 (expo-application, Expo Go 폴백)
│   │   ├── widgetSnapshot.ts         # 위젯 스냅샷·스트릭 계산 (순수)
│   │   └── widgetSync.ts             # 앱 ↔ 위젯 동기화 (스냅샷 push · 액션 큐 반영)
│   └── components/
│       ├── ConsumableCard.tsx        # D-Day 카드, 교체 완료/구매 버튼
│       ├── ItemFormModal.tsx         # 추가/수정 모달 (+ 대가성 문구)
│       ├── SettingsModal.tsx         # 설정: 화면 테마 / 언어 / 푸시 알림 / JSON 백업·복원 / 앱 정보(버전·가이드) / 약관 및 정책
│       ├── OnboardingModal.tsx       # 최초 실행 가이드 (4스텝 카드 + 시작하기)
│       ├── OnboardingPreviews.tsx    # 가이드용 미니 앱 화면 프리뷰 (언어·테마 실시간 반영)
│       ├── SetupGuideModal.tsx       # 설정 가이드: 알림 설정·홈 화면 위젯 추가 (iPhone/Android 탭, 4단계)
│       ├── SetupGuidePreviews.tsx    # 설정 가이드용 OS 화면 일러스트 (언어·테마 실시간 반영)
│       ├── LegalDocumentModal.tsx    # 개인정보처리방침·이용약관 인앱 전문 (legal.generated.ts)
│       ├── TimePicker.tsx            # 인라인 알림 시간 선택기 (프리셋·오전/오후·시/분 스테퍼)
│       ├── SegmentedControl.tsx      # iOS 스타일 세그먼트 스위치
│       ├── GlassToggle.tsx           # 섹션 헤더용 컴팩트 유리 토글 (임박순 | 카테고리별)
│       ├── CategorySectionHeader.tsx # 카테고리별 보기 섹션 헤더 (접기/펴기)
│       ├── MiniCalendar.tsx          # date-fns 인라인 월간 미니 달력
│       ├── AdComponents.tsx          # AdBannerPlaceholder (Mock ↔ AdMob 자동 전환, 배너 전용)
│       ├── AffiliateDisclosure.tsx   # 공정위 대가성 문구 (11px 회색)
│       ├── GlassSurface.tsx          # Liquid Glass 공통 표면: card / clear / thick (iOS 블러 / Android 폴백)
│       ├── LiquidGlassButton.tsx     # 원형 버튼: iOS 26+ 네이티브 GlassView / 그 외 GlassSurface 폴백
│       ├── AmbientBackground.tsx     # 화이트-실버 미세 세로 그라데이션 배경
│       ├── SheetModal.tsx            # 모달 공용 레이아웃 (iOS 시스템 pageSheet / Android 단일 트리 시트↔힌지 회피 카드)
│       ├── AppIcon.tsx / ItemIcon.tsx # 아이콘 키 렌더링 / 원형 아이콘
│       └── Chip.tsx                  # 선택형 칩 (+ 개수 뱃지 count)
├── assets/
│   ├── expo.icon/                    # iOS 26 Icon Composer 번들 (글리프 SVG 레이어 → 시스템이 리퀴드 글래스 적용)
│   └── images/                       # icon / android-icon-* / splash-icon / favicon (블루→민트 글래스 아이콘)
├── docs/affiliate-config.sample.json # 제휴 원격 설정 템플릿
├── docs/legal/                       # 법적 문서 원본 (config.json + *.template.md)
├── docs/privacy-policy.md · terms-of-service.md · index.html · privacy.html · terms.html  # 생성물
├── docs/app-ads.txt                  # AdMob app-ads.txt (Pages 루트로 배포)
├── scripts/build-legal-docs.mjs      # 법적 문서·랜딩 빌드 → docs/* + src/constants/legal.generated.ts
├── scripts/deploy-site.sh            # yksoon.github.io 배포 (HTML 3 + app-ads.txt + affiliate-config.json)
├── modules/reset-day-widget/         # 로컬 Expo 모듈: 위젯 브리지(iOS·Android) + Android Glance 위젯
├── targets/widget/                   # iOS 위젯 확장 (SwiftUI·WidgetKit·App Intents, @bacons/apple-targets)
├── docs/widgets/                     # 위젯 아키텍처 문서·목업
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
    E --> F[rescheduleAllNotifications]
    F --> F1[기존 스케줄 전체 취소]
    F1 --> F2[품목 × 알림 시점 D-7/3/1/0 중 미래 시각만 후보<br/>빠른 순 최대 60개 · 설정 시각에 예약]
    F2 --> F3[새 notificationIds 일괄 store 반영]
    S1[SettingsModal 알림 설정 변경<br/>ON/OFF · 시점 · 시각] --> F
    B --> G[affiliate: 원격 JSON fetch<br/>yksoon.github.io/affiliate-config.json]
    G -->|성공| G1[AffiliateConfig 적용 + 캐시]
    G -->|실패/타임아웃| G2[마지막 성공 캐시 → 없으면 로컬 폴백<br/>AFFILIATE_LOCAL_ENABLED=true]

    D -->|Yes| H[src/app/index.tsx 메인 리스트]
    H --> I[프리셋 원터치 추가 / ItemFormModal]
    I --> J[store.addItem / updateItem<br/>date-fns로 nextReplaceDate 계산]
    J --> K[resyncNotifications → 전체 재예약]
    J --> C2[(AsyncStorage 자동 저장)]

    H --> L[ConsumableCard: '오늘 교체 완료']
    L --> M[lastReplacedDate=오늘 → 다음 주기 재계산<br/>전체 재예약]
    M --> C2

    H --> P[ConsumableCard: 구매 버튼]
    P --> P0{D-Day ≤ 3?}
    P0 -->|Yes| P00[주황/빨강 강조<br/>⚡ 최저가로 로켓배송 받기]
    P0 -->|No| P01[기본 구매 버튼]
    P00 --> Q
    P01 --> Q{item.purchaseUrl 있음?}
    Q -->|1순위 Yes| R[사용자 URL]
    Q -->|No / 예전 에러 주소| S{isEnabled &&<br/>111종 복합 키워드 매칭?}
    S -->|2순위 Yes| T[공식 단축 링크 → 앱 fetch로 coupang:// 추출<br/>→ coupang://search<br/>앱 없으면 검색어 복사 + 쿠팡 홈 단축 링크]
    S -->|3순위 No| U[품목명 조용히 클립보드 복사<br/>→ coupang://search 앱 검색<br/>앱 없으면 쿠팡 홈 단축 링크]
    R --> V[expo-linking openURL]
    T --> V
    U --> V

    H --> W[설정 탭 SettingsContent<br/>테마 / 백업·복원 / 앱 정보]
    W -->|내보내기| X[JSON 직렬화 → expo-clipboard / Share]
    W -->|가져오기| Y[JSON 검증 → importItems]
    Y --> C2
    Y --> F

    H --> Z[소모품·구독 목록 끝 AdBannerPlaceholder Mock<br/>+ 공정위 대가성 문구 11px 회색]
    I --> Z2[소모품·구독 추가 모달 맨 끝 InlineAdBanner<br/>sticky 푸터 밖, 추가 모드만]
    W --> Z3[설정 탭 맨 위 InlineAdBanner<br/>테마 그룹 앞]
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

# EAS (eas.json: development / preview(internal, Android APK) / production)
npx eas-cli@latest login                                     # 최초 1회 (본인 Expo 계정)
npx eas-cli@latest device:create                             # iOS preview: 테스트 아이폰 UDID 등록 (ad hoc)
npx eas-cli@latest build --profile preview --platform all    # iOS + Android 내부 배포 빌드
npx eas-cli@latest update --channel preview -m "<메시지>"     # 설치된 preview 빌드에 JS만 OTA 배포

# graphify (코드 지식 그래프, 프로젝트 범위 설치)
graphify extract . --code-only   # 그래프 생성 (로컬 AST, API 키·네트워크 불필요) → graphify-out/
graphify update .                # 코드 수정 후 갱신
graphify query "openPurchaseLink" / graphify path "A" "B" / graphify explain "X"
```

### 버전·OTA 정책 (2026-12-11, 같이돌봄 방식)
- `runtimeVersion: {policy: "fingerprint"}` — 네이티브 변경(패키지·플러그인·app.json 네이티브 필드)이 있으면 런타임이 바뀌어, 호환되지 않는 빌드에 OTA가 내려가지 않는다. 1.0.1부터 적용(1.0.0은 appVersion 정책 빌드라 `1.0.0` 런타임).
- 스토어 버전은 `app.json` `version`, 빌드 번호는 EAS remote `autoIncrement`.
- **마이너 단위 런타임 분리(1.1.0~):** 기능 추가 시 마이너 +1(사용자 결정), 버그·소폭 수정은 패치 +1. `fingerprint.config.js`가 `app.json` version의 major.minor를 extraSources로 fingerprint에 넣어, 1.1.x 패치끼리는 런타임 공유·1.0.x와는 분리된다(1.0.x는 이 파일 도입 전 커밋에서 계산된 `245b46df…` — 현재 트리에서 version만 1.0.x로 바꿔 재면 extraSources 때문에 다른 값이 나오므로 1.0.x 런타임 확인·OTA는 반드시 N-1 worktree(1.0.x 커밋)에서 한다, 1.1.x(ios)는 `72a6f3e1…`, 같은 마이너 안에서 네이티브가 바뀌면 달라짐). N+N-1은 '스토어 버전' 기준 그대로이며 마이너 경계에서 런타임이 갈려 N-1 백포트는 반드시 N-1 worktree에서 보낸다. EAS와 같은 로컬 재현: `npx expo-updates runtimeversion:resolve --platform ios`(JSON의 `runtimeVersion`). 파일은 커밋돼야 EAS에 반영된다. 주의: 이 출력의 `fingerprintSources[].hash`(예: `.gitignore`=d7262c93…)는 개별 소스 해시이지 런타임이 아니다.
- **OTA 지원 범위: 현재 스토어 버전(N) + 직전 스토어 버전(N-1).** 더 오래된 버전엔 OTA를 보내지 않는다. 새 기능은 N에만, N-1에는 버그·보안 수정만 백포트. 같은 번들을 다른 런타임에 보내지 않는다(없는 네이티브 모듈 호출 크래시).
- **릴리스 태그:** 스토어 버전마다 `vX.Y.Z` 태그 = 그 런타임 계열에서 마지막으로 OTA로 나간 커밋. 현재 `v1.0.0`(d44f6d8, 로컬). 새 스토어 버전을 낼 때 태그를 추가하고 N-2 이하는 지원 종료.
- N-1 백포트: N(main)에서 수정·검증·OTA → `git worktree add /tmp/rd-v<N-1> -b release/<N-1> v<N-1>` → cherry-pick → 검증 + fingerprint가 N-1 런타임과 정확히 같은지 확인 → 그 worktree에서 `eas update --channel production --environment production --non-interactive` → 태그 이동·worktree 제거.

### EAS 빌드 메모
- `eas.json`의 preview 프로필은 `distribution: internal` + `channel: preview`이고, Android는 `buildType: apk`(바로 설치)다. production 프로필은 `autoIncrement` + `appVersionSource: remote`다.
- iOS 내부 배포(ad hoc)에는 유료 Apple Developer 계정이 필요하다. 설치할 아이폰은 `device:create`로 먼저 등록하고 빌드해야 한다 (등록 후 추가한 기기는 재빌드 필요).
- `ios.bundleIdentifier` / `android.package` = **`com.yksoon.resetday`** (2026-11-09 확정). **스토어 출시 후에는 바꿀 수 없으니** 절대 바꾸지 않는다.
- `ios.config.usesNonExemptEncryption: false` → 수출 규정 질문 자동 처리 (HTTPS만 사용).
- iOS 식별값 (2026-12-04): `appleTeamId: JJ2PDB3Q6S`(`app.json` `ios.appleTeamId`, 위젯 확장 서명) · `ascAppId: 6842860281`(`eas.json` `submit.production.ios`, App Store Connect 앱 ID).
  푸시 알림 설정 프롬프트는 끈다(`cli.promptToConfigurePushNotifications: false`) — 로컬 알림만 쓰므로 APNs 키가 필요 없다.
- Android 권한: `android.permissions: []` + `blockedPermissions`(저장소 읽기/쓰기·`SYSTEM_ALERT_WINDOW`·카메라·마이크·위치)로 템플릿 기본 권한을 제거한다. 남는 권한은 `INTERNET`·`VIBRATE` + 라이브러리 병합분(알림 `POST_NOTIFICATIONS`·`RECEIVE_BOOT_COMPLETED`, AdMob `AD_ID`·`ACCESS_NETWORK_STATE`). 새 기능이 권한을 요구하면 여기서 확인하고 개인정보처리방침도 고친다.
- **Android 15 Edge-to-Edge (2026-11-12 점검):** SDK 58(RN 0.88, targetSdk 36)은 edge-to-edge가 항상 켜져 있어 `react-native-edge-to-edge`·`edgeToEdgeEnabled`·`expo-navigation-bar`가 필요 없다.
  `<StatusBar style>`만 쓰고 `backgroundColor`·`translucent`, Modal `statusBarTranslucent`·`navigationBarTranslucent`는 넘기지 않는다. 여백은 `useResponsiveLayout()` insets로 준다.
  Play Console '지원 중단 API(setStatusBarColor·setNavigationBarColor·LAYOUT_IN_DISPLAY_CUTOUT_MODE_*)' 경고는 RN 코어 `WindowUtil.kt`(`enableEdgeToEdge`·`statusBarHide/Show`)와 난독화된 AndroidX·Google 라이브러리의 Android 14 이하 하위 호환 분기라 앱 코드로 없앨 수 없다 — 권장사항이며 출시를 막지 않는다. RN/Expo 업그레이드 때 다시 확인한다.
- development/preview/production 빌드에는 `react-native-google-mobile-ads`가 포함되어 실제 AdMob이 동작한다 (`__DEV__` 빌드는 테스트 광고, 릴리스 빌드는 실제 광고 — §4.1). Expo Go에서만 Mock UI.

### graphify 메모
- 설치: `python -m pip install graphifyy==0.9.103`. 공식 저장소는 `Graphify-Labs/graphify`, PyPI 이름은 `graphifyy`(y 2개)이고, 비슷한 이름의 다른 패키지는 무관하다.
  **`graphify` 실행 파일이 PATH에 있어야 한다.** `.claude/settings.json`의 PreToolUse/SessionStart 훅이 `graphify hook-guard`를 호출하기 때문이다 (`pip install --user`는 PATH 밖에 설치될 수 있다).
- 프로젝트 범위 설치(`graphify install --project --platform claude`)가 만든 파일:
  - `.claude/skills/graphify/`
  - `.claude/CLAUDE.md`
  - `.claude/settings.json` 훅
  - 아래 `## graphify` 섹션
- `graphify-out/`은 커밋하지 않는다(`.gitignore`). 클론한 사람이 각자 `graphify extract . --code-only`로 만든다.
- 코드 전용 그래프라 심볼 이름 질의(`graphify query "resolvePartnerDeepLink"`)가 잘 맞는다. 자연어 한국어 질문은 매칭되지 않을 수 있다.
- 제거: `graphify uninstall --project` (그래프까지 지우려면 `--purge`).

---

## 8. 출시 전 체크리스트 (요약)

- [x] AdMob 실제 앱 ID·배너 단위 ID 반영 + 패키지 설치 + `app.json` 플러그인(SKAdNetwork 50개, ATT 문구 제거)
- [x] `app-ads.txt` 게시 (https://yksoon.github.io/app-ads.txt)
- [ ] 스토어 '개발자 웹사이트'에 `https://yksoon.github.io/` 등록 → AdMob app-ads.txt 인증 확인 / dev·production 빌드에서 배너 노출 확인
- [ ] 제휴 설정은 **`isEnabled: true` 그대로 심사 제출**한다 (심사용으로 끄지 않는다 — §4.2 킬스위치). 제출 전 `curl -s "https://yksoon.github.io/affiliate-config.json?t=$(date +%s)" | grep isEnabled`로 `true` 확인.

#### 🚨 비상용 킬스위치 — 쿠팡 링크 장애·정책 변경 시에만
1. `docs/affiliate-config.sample.json`의 `"isEnabled": true` → `false`
2. `bash scripts/deploy-site.sh "chore: 제휴 킬스위치 ON (<사유>)"` 실행
3. `curl -s "https://yksoon.github.io/affiliate-config.json?t=$(date +%s)" | grep isEnabled`로 `false` 반영 확인 (Pages 반영 1~2분)
4. 문제가 해결되면 `true`로 되돌리고 `deploy-site.sh` 재배포
- 원격 값이 로컬보다 우선하므로 앱 재빌드는 필요 없고, 이미 설치된 모든 기기에 다음 앱 실행 때 적용된다.
- 끄는 동안 매칭 링크 대신 쿠팡 앱 검색 → 트래킹 없는 쿠팡 홈이 열리며, 파트너스 수익은 발생하지 않는다.
- [ ] 아이폰 실기기에서 핵심 15종 단축 링크가 **모두** `applink` 차단 에러 없이 열리는지 확인 (특히 `iuh…` 8종과 생활 48종 `iw8…` — 검색 결과 기반 링크)
- [ ] 15종 단축 링크·쿠팡 홈 단축 링크(`iuhxbjtYzs`) 경유 구매가 쿠팡 파트너스 리포트(AF6940907)에 집계되는지 확인
- [ ] 쿠팡 앱 설치 기기: 미등록 품목이 `coupang://search`로 앱 검색 결과에 바로 열리는지 / 미설치 기기: 미등록·**매칭 슬롯 품목 모두** 검색어가 클립보드에 복사되고 쿠팡 홈 단축 링크가 '사용권한 없음' 없이 열리는지 확인
- [ ] 쿠팡 앱 **종료(terminated) + iCloud 비공개 릴레이 ON** 상태에서 15종 품목 탭 시 Safari가 뜨지 않고 쿠팡 앱이 바로 열리는지 확인 (추출 딥링크 또는 `coupang://search`)
- [ ] 추출된 `coupang://` 딥링크 / `coupang://search` 경유 구매가 파트너스 리포트(AF6940907)에 집계되는지 확인 — 미집계면 수익 품목 전략 재검토
- [ ] VPN 켠 상태(앱 트래픽 403): `coupang://search`로 우회되는지 / 쿠팡 앱 미설치 시 차단 안내가 뜨는지, 설정 모달 안내 문구가 보이는지 확인
- [ ] 첫 iOS 빌드에서 `assets/expo.icon` 아이콘이 의도대로 렌더링되는지 확인 (Expo Go에서는 앱 아이콘이 보이지 않음)
- [ ] 대가성 문구가 메인 푸터·상세 모달에 노출되는지 확인
- [ ] App Store Connect·Play Console에 개인정보처리방침·지원·마케팅 URL 입력 (§3.5.2), 설정 > 약관 및 정책에서 두 문서가 열리는지 확인
- [ ] App Privacy(iOS) / 데이터 보안(Android) 양식을 개인정보처리방침과 일치시키기 (AdMob: 기기 ID·진단·광고 데이터)
- [ ] 위젯: iOS 오늘의 리셋 체크 → 앱 종료 상태에서 반영 → 앱 실행 시 store·알림 반영 / Android ✓·+·↻ / 자정 경계에서 D-Day·오늘 목록·스트릭 / EAS 빌드에서 App Group 서명(위젯 확장 프로비저닝) 확인
- [ ] 다국어: 기기 언어 ko·en·ja·zh·그 외(→ en)에서 '시스템' 해석 / 설정에서 언어 변경 시 화면·날짜·알림 문구(`getAllScheduledNotificationsAsync`의 title)가 즉시 바뀌는지 / en·ja·zh에서 구매 버튼이 구글 쇼핑을 열고 대가성 문구가 숨는지 / ko는 쿠팡 경로 그대로인지
- [ ] 다국어 출시 시: 스토어 메타데이터(설명·스크린샷) 언어별 준비 (개인정보처리방침은 외부 브라우저 링크 열기라 현행 유지로 결정, 2026-11-13)
- [ ] 위젯 다국어: 앱 언어 변경 → 홈 화면 위젯 문구가 바뀌는지(iOS·Android) / 기기 언어별 위젯 선택 화면 이름 / 언어 변경 후 위젯 체크해도 언어가 유지되는지
- [ ] 설정 가이드: 설정 > 앱 정보에서 알림·위젯 가이드가 열리고 iPhone/Android 탭 전환, '기기 설정 열기'가 앱 설정 화면으로 이동하는지 / 4개 언어·다크 모드에서 일러스트 글자가 잘리지 않는지
- [ ] 온보딩: 새로 설치하면 가이드가 자동으로 뜨고 알림 권한 팝업은 가이드를 닫은 뒤에 뜨는지 / 다시 실행하면 안 뜨는지 / 설정 > 앱 사용 가이드 보기
- [ ] 버전: production 빌드 설정 화면 버전이 App Store Connect·Play Console의 `버전 (빌드)`와 같은지
- [ ] 새 기기 복원 시나리오에서 `rescheduleAllNotifications`로 알림이 재예약되는지 확인
- [ ] 알림 시점 4개 + 품목 다수일 때 예약 수가 60개를 넘지 않는지 (`getAllScheduledNotificationsAsync`) 확인

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
