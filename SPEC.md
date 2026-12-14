# SPEC — 하단 탭 분리: [소모품] [구독] [설정] (2026-12-14, reset-day-pm, 1.0.3 계열 · 이전 SPEC=구독 MVP d9f6453)

## Goal & Release Type
- 소모품과 구독을 네이티브 하단 탭으로 나누고, 탭마다 전용 요약 카드·목록·(+) 폼을 둔다. 데이터 모델·store v5·백업 v2·위젯·알림 로직은 바꾸지 않는다.
- 탭은 **expo-router Native Tabs**(이미 설치된 react-native-screens 기반, iOS 26 Liquid Glass 시스템 탭 바, Expo Go 동작)로 만든다. 새 패키지·플러그인·app.json·targets·modules 변경이 없으므로 fingerprint d7262c93은 그대로 유지될 것으로 본다. 1.0.3이 아직 출시 전이므로 OTA로 내보내지 않고 1.0.3 빌드 9(remote autoIncrement)로 다시 제출한다. `[배포 유형: Store-Submit-승인필요]`
- **설정은 세 번째 탭으로 둔다.** 근거: ① 설정이 엄지가 닿는 아래쪽에 늘 보이고, 실기기에서 터치가 불안정했던 상단 `[⚙️ 설정]` 캡슐을 없앤다. ② 지금은 설정 시트 위에 온보딩·약관·가이드 시트를 겹쳐 여는데, 이것이 시트 1겹으로 줄어든다. ③ 탭 3개는 iOS HIG의 일반적인 구성이다. ④ 두 목록 탭 모두 제목 영역에 설정 버튼을 중복해 둘 필요가 없어진다.

## [DEV] Tasks (sonnet, 가장 먼저 실행. 시작 전에 SDK 58 문서 https://docs.expo.dev/versions/v58.0.0/ 의 Native Tabs 페이지에서 import 경로(`expo-router/unstable-native-tabs` 또는 `native-tabs`)와 아이콘 API를 확인한다)
- 라우트: `src/app/_layout.tsx`는 계속 `Slot`을 쓴다(Stack 금지). 새 파일 `src/app/(tabs)/_layout.tsx`에서 NativeTabs로 `index`(소모품)·`subscriptions`·`settings`를 정의한다. 아이콘은 iOS SF Symbol(`shippingbox`·`creditcard`·`gearshape`), Android는 문서가 허용하는 방식을 따른다. 여기에 네이티브 의존성 추가가 필요하면 **멈추고 보고한다**(그 경우 PNG require는 JS 에셋으로 허용). 라벨은 `t.tabs.*`를 쓴다.
- 기존 `src/app/index.tsx`는 `src/app/(tabs)/index.tsx`로 옮긴다. URL `/`는 그대로 유지되므로 위젯 `resetdayapp://?action=add` 딥링크가 소모품 폼을 연다(네이티브 무변경). 이 딥링크가 들어오면 현재 어느 탭에 있든 소모품 탭으로 전환되는지 확인한다.
- 공통 골격은 `src/components/screens/ItemListScreen.tsx` 하나로 묶는다. 이 컴포넌트는 `kind: 'consumable'|'subscription'`을 받아 AmbientBackground·단일 FlatList(행 단위 2열)·FAB·Toast·ItemFormModal을 담당한다. 두 탭은 같은 골격에 다른 헤더와 요약 카드만 넣는다.
  - 소모품 탭: `!isSubscription` 항목만 보여준다. 카테고리 칩·groupByCategory·countByCategory·countByUrgency에서 '구독'을 뺀다. 칩 필터와 [임박순|카테고리별] 토글은 지금처럼 유지한다.
  - 구독 탭: `isSubscription` 항목만 다음 결제일 오름차순(sortByUrgency)으로 보여준다. 칩과 토글은 두지 않는다. 구독이 하나도 없으면 EmptyState와 프리셋 안내를 보여준다.
- 요약 유틸 `src/utils/consumable.ts`(로직은 컴포넌트 밖에 둔다)
  - `getConsumableSummary(items,today)`: 지남·D-3 이하 임박·전체 개수. 구독은 제외한다.
  - `getSubscriptionSummary(items,today)`
    - 월 합계: 기존 `getMonthlySubscriptionTotal`을 쓴다.
    - 이번 달 결제 예정: `nextReplaceDate`가 today~`endOfMonth(today)` 사이인 항목의 건수와 기기 통화 합계, 기타 통화 건수.
    - 곧 끝나는 체험: `trialEndDate`가 today~`addDays(today,7)` 사이인 항목의 건수와 가장 빠른 항목명.
    - 날짜 계산은 date-fns만 쓴다. 금액이 없는 항목은 합계에서 빼고 건수에는 넣는다.
- `rollSubscriptions(today)` effect는 `(tabs)/_layout.tsx`로 옮긴다. 어느 탭에 있어도 실행되어야 한다.
- `ItemFormModal.tsx`에 prop `kind`를 추가한다.
  - consumable: 카테고리 칩에서 '구독'을 숨기고 구독 프리셋도 숨긴다.
  - subscription: 카테고리를 '구독'으로 고정하고 칩을 숨긴 뒤 구독 섹션을 바로 보여준다.
  - 수정 모드에서는 item에서 kind를 판단한다. 기존 구독 항목을 consumable 폼에서 '구독' 외 카테고리로 바꾸는 경로는 만들지 않는다.
- 설정: `SettingsModal.tsx`의 본문을 `src/components/SettingsContent.tsx`로 추출한다. `(tabs)/settings.tsx`는 ScrollView 안에 큰 제목과 SettingsContent를 넣는다. 온보딩·약관·가이드 모달은 이 화면에서 단일 시트로 연다. 이후 SettingsModal과 홈의 `[⚙️ 설정]` 캡슐을 삭제한다.
- 온보딩 자동 표시는 소모품(index) 탭에 그대로 둔다(첫 화면이므로). 이 탭의 폼 모달이 열려 있으면 기다리는 조건은 유지한다.
- i18n 4개 언어(ko/en/ja/zh): `t.tabs.{consumables,subscriptions,settings}`, `t.subscriptionHome.*`(제목·부제·월 합계·이번 달 예정(n, 금액)·체험 종료 임박(n, 이름)·빈 상태), `t.consumableHome.*`(필요한 키만). 기존 키는 재사용한다.
- 웹: Native Tabs를 웹에서 쓸 수 없어 export가 실패하면, `(tabs)/_layout.web.tsx`에서 JS `Tabs`로 대체한다.
- 예외: 하이드레이션 전에는 지금처럼 루트가 null을 렌더한다. 품목이 0개일 때 요약 카드는 0 값을 그대로 보여준다(크래시 없음).

## [DESIGN] Tasks (sonnet, DEV 완료 후 순차 실행. `(tabs)/*`·ItemListScreen·ItemFormModal·SettingsContent가 DEV와 겹친다)
- 요약 카드 2종(`GlassSurface card`, theme 토큰만 사용)
  - 소모품: 지남(danger)·임박(warning)·전체 3칸.
  - 구독: 월 합계를 크게, 그 아래 '이번 달 결제 예정 N건·금액' 행과 '체험 종료 임박 N건(이름)' 행. 체험 행은 0건이면 숨긴다(형제 슬롯 위치는 고정). 구독 포인트 색은 `colors.category['구독']`.
- 탭 바: iOS는 시스템 Liquid Glass를 그대로 쓴다. 커스텀 배경·블러는 금지하고, 틴트는 `colors.onGlass`·차콜 계열로만 준다. 스크롤 최소화 동작은 OS 기본값을 따른다. Android는 Material 하단 바에 theme 토큰 배경을 쓰고, edge-to-edge에서 내비게이션 바 영역과 겹치지 않게 한다.
- Edge-to-Edge: 목록은 상태바 뒤부터 탭 바 뒤까지 깔린다. 상단 여백은 `max(insets.top,20)+lg`로 유지하고, 상단 고정 블러는 금지한다.
  - FAB 위치는 `bottom: insets.bottom(탭 바 포함 값) + lg`, `right: floatingRight`. Native Tabs가 safe area를 넓히는지 실기기에서 확인하고, 넓히지 않으면 탭 바 높이를 보정한다.
  - 리스트 `paddingBottom`은 FAB 높이 + lg를 확보해, 마지막 배너가 FAB과 탭 바에 가리지 않게 한다.
- 광고 배치는 4곳이다. 모두 스크롤 안에 정박하며, 플로팅·sticky·탭 바 인접 고정은 금지다.
  - ① 소모품 목록 푸터 `AdBannerPlaceholder`(기존)
  - ② 구독 목록 푸터 `AdBannerPlaceholder`(신규)
  - ③ 추가 폼 스크롤 끝 `InlineAdBanner`. 소모품·구독 폼 공용이며 추가 모드에서만 보인다(기존).
  - ④ 설정 탭 맨 위 `InlineAdBanner`. 큰 제목 아래, 테마 그룹 앞이다(기존 위치 유지).
  - ①②는 해당 탭에 항목이 1개 이상일 때만 렌더한다. 빈 화면에 광고만 남지 않게 하기 위해서다.
  - 배너와 FAB·탭 바 사이에는 최소 lg 간격을 둔다. 전면·보상형 광고는 금지한다.
- Duo/폴더블(`useResponsiveLayout`, 폭 600 기준)
  - Compact(<600): 하단 탭 바 + 1열.
  - Expanded(≥600): iOS는 시스템이 regular 폭에서 탭 바를 상단 플로팅으로 옮길 수 있다. 그 경우에도 콘텐츠는 4방향 insets를 따르고, 탭 바가 제목이나 상단 터치를 가리지 않는지 확인한다. 두 목록 탭은 기존처럼 50:50 2열 + 가운데 `foldSafeGap` 56(힌지 정중앙)이고, 요약 카드는 전폭 헤더다.
  - 설정 탭 Expanded는 섹션을 왼쪽 열(광고·테마·언어·알림)과 오른쪽 열(백업·앱 정보·약관)로 나눈 2열로 둔다. 단일 ScrollView에서 스타일만 바꾸며, 한 열짜리 가운데 정렬은 힌지에 걸리므로 금지한다. Android 하단 바는 OS 배치를 그대로 쓴다.
  - 탭을 오가거나 화면을 접고 펼 때 각 탭의 스크롤 위치와 상태를 유지한다.
- 온보딩 미니 프리뷰(`OnboardingPreviews.tsx`)에서 설정 캡슐을 빼고 탭 바 모습을 반영한다. 문구는 기존 키를 재사용한다.

## [DOCS] Tasks (haiku, DEV와 병렬 가능. 파일이 겹치지 않는다)
- **"개인정보처리방침 갱신 필요"**: 수집하는 데이터 항목은 바뀌지 않고 광고 위치 문구만 바뀐다. 1.0.3 구독 갱신과 함께 한 번에 반영하고 시행일은 출시일로 맞춘다.
  - `privacy-policy.template.md`: 5행 요약과 제4조 32행을 '소모품 목록 하단, 구독 목록 하단, 소모품·구독 추가 화면 하단, 설정 화면 상단'으로 고친다.
  - `terms-of-service.template.md`: 제6조 38행을 같은 4곳으로 고친다.
  - 고친 뒤 `node scripts/build-legal-docs.mjs`를 실행한다. 스토어 개인정보 라벨은 바꾸지 않는다. `deploy-site.sh`는 승인 후에만 실행한다.
- `CLAUDE.md` 갱신
  - §2 '단일 화면 유지·하단 탭 바 금지' → 'Native Tabs 3탭(소모품·구독·설정), 루트 Slot 유지'
  - Edge-to-Edge 광고 규칙
  - §3.5 설정 진입 방식(탭)
  - §3.5.1과 §4.1의 광고 위치 4곳
  - 상단 캡슐 관련 문구 정리
- `docs/store/subscription-release.md`: 4개 언어 릴리즈 노트에 '소모품·구독 탭 분리, 설정 탭'을 추가한다.
  - 1.0.3 스크린샷은 탭 바가 보이는 화면으로 새로 찍는다. 이미 필요했던 작업이며 탭 3개를 모두 보여준다.
  - 제작 체크리스트: Duo 규격, 로고·'로켓배송' 문구 금지.

## [QA] Acceptance Criteria
1. 탭 분리
   - 소모품 탭에는 구독이 0건, 구독 탭에는 소모품이 0건 보인다.
   - 각 탭의 (+)가 맞는 폼을 연다. 구독 탭에서는 구독 섹션이 바로 열리고 카테고리 칩이 없다.
   - 위젯 딥링크 `?action=add`는 소모품 폼을 연다.
   - 요약 값을 검증한다: 월 합계, 이번 달 예정(말일 경계), 체험 7일 경계.
2. 회귀
   - v5 데이터·백업 v1/v2 왕복이 무손실이고, 위젯 스냅샷에 구독이 0건이다. 알림 재예약은 60개 이하다.
   - 쿠팡·대가성 문구가 바뀌지 않았다.
   - 설정 탭의 온보딩·약관·가이드 시트가 정상이고, 상단 터치가 실기기에서 반응한다.
   - 4개 언어 키 누락이 0건이다(tsc).
3. 정책·빌드
   - tsc·lint·web export가 PASS다.
   - introspect에 ATT 문구가 없다. fingerprint가 d7262c93과 같거나, 다르면 사유를 보고한다.
   - 광고는 정확히 4곳, 모두 스크롤 안에 정박하며, 빈 목록에서는 배너가 없다.
   - Duo 접힘·펼침·Book pose에서 FAB·배너·탭 바가 겹치지 않고 카드가 힌지에 걸치지 않는다.

## 미결(사용자 결정)
- 구독 목록 푸터 광고를 새 위치로 추가하는 것(총 4곳)을 승인할지.
- 기존 소모품 목록 배너를 빈 목록에서 숨기도록 바꾸는 것을 허용할지.
- Android 폴더블 Book pose에서 하단 바 가운데 탭(구독)이 접히는 선 근처에 오는 배치를 OS 기본 동작으로 받아들일지.

## 마스터 확정 사항 (2026-12-14, 사용자가 광고·버전 판단을 위임)
- 버전: **1.1.0** (1.0.3 아님 — 신규 기능·탭 구조 변경이므로 마이너 +1). app.json version 1.1.0, 빌드 번호는 EAS autoIncrement. 1.0.3(빌드 8)은 TestFlight 테스트용으로만 남고 심사 제출하지 않는다. 문서·릴리즈 노트·스토어 메타데이터의 1.0.3 표기를 1.1.0으로 바꾼다.
- 광고: 4곳안 승인(소모품 목록 끝·구독 목록 끝·추가 폼 끝·설정 탭 상단). 목록 끝 배너는 해당 탭에 항목이 있을 때만 노출(빈 목록이면 숨김) 승인.
- Android 폴더블 반접힘 시 탭 바는 OS 기본 배치 수용.
