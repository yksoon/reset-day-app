# SPEC — 구독(OTT 등) 관리 MVP (2026-12-14, reset-day-pm)

## Goal & Release Type
- 카테고리 '구독' 1개로 월/연 주기 구독의 갱신일·금액·무료체험 종료를 로컬에서 관리하고 알림을 보낸다. 새 탭·서버·새 패키지 없음.
- 기존 소모품 데이터·백업·위젯은 그대로 동작해야 한다. `[배포 유형: JS-OTA]` (새 패키지·플러그인·app.json·targets·modules 변경 없음 → fingerprint 245b46df 유지). 단 1.0.2 심사 중이므로 승인 전 OTA 금지, 출시 경로(OTA vs 1.0.3 제출)는 사용자 결정.

## [DEV] Tasks (sonnet, 먼저 실행)
- `src/types/consumable.ts`: `ConsumableCategory`에 `'구독'` 추가(카테고리 목록 맨 끝). `ConsumableItem.subscription?: { unit:'month'|'year'; count:number(1~12); anchorDate:'YYYY-MM-DD'; amount?:number; currency:string(ISO 4217); trialEndDate?:string; manageUrl?:string }`. 구독이면 `subscription` 필수.
- `src/utils/date.ts` `getBillingWindow(sub, base)`: k=0부터 `addPeriods(anchor, k*count)`(addMonths/addYears)가 base 이상이 될 때까지 증가 → next, prev=`addPeriods(anchor,(k-1)*count)`. **항상 anchor 기준 곱셈, 연쇄 가산 금지** → 31일 anchor는 2/28(29)·4/30으로 말일 클램프 후 다음 달 31일 복귀, 2/29 연 결제는 평년 2/28. 2/28 입력은 말일 의미가 아닌 28일로 취급. ms 산술 금지.
- 파생 필드: 구독 항목은 `nextReplaceDate=next`, `lastReplacedDate=prev`, `cycleDays=differenceInCalendarDays(next,prev)` 저장 → 정렬·D-Day·기존 알림 경로 재사용. 폼 입력은 '다음 결제일'(=anchor), 허용 범위 ≤ today+1주기.
- `src/utils/consumable.ts`: `validateSubscriptionDraft` → `DraftErrorCode` 추가(`invalidAmount`·`anchorTooFar`·`trialInvalid`), 금액 0 이상 유한수(빈칸 허용). `isConsumableCategory`에 '구독'. groupByCategory 순서 끝에 '구독'.
- `src/store/useConsumableStore.ts`: `STORAGE_VERSION 5`, migrate: 구독인데 `subscription` 없는 항목은 '기타'로 강등, 그 외 무변경. 액션 `rollSubscriptions(today)` — next<today인 구독만 재계산(멱등) 후 `resyncNotifications`. 하이드레이션 후 1회 + `useToday` 변경 시 호출(`src/app/index.tsx` effect). 구독엔 `markReplacedToday` 무시.
- 통화: 생성 시 `expo-localization getLocales()[0].currencyCode ?? 'USD'`를 항목에 고정 저장. `src/utils/currency.ts` `formatAmount(amount,currency,lang)` = `Intl.NumberFormat(..,{style:'currency'})`, throw 시 `"${amount} ${currency}"`.
- `getMonthlySubscriptionTotal(items, today)`: **연 결제는 /12 월 환산**(count 반영), **체험 중(trialEndDate ≥ today) 항목 제외**, 금액 없는 항목 제외, 통화별 합산 → 기기 통화 합계 + 기타 통화 건수 반환.
- `src/utils/notifications.ts`: 구독 갱신은 기존 notifyDaysBefore 시점 그대로, 문구만 `t.notifications.subscription*`(금액 포함). 무료체험 종료 알림 = trialEndDate **1일 전** notifyHour 1건(미래만) — 같은 후보 풀·60개 상한·notificationIds에 포함.
- `src/utils/widgetSnapshot.ts`/`widgetSync.ts`: **구독 항목을 스냅샷·양호율·스트릭·dailyLog에서 제외**(네이티브 위젯이 cycleDays 일 가산하므로). applyWidgetActions도 구독 id 무시. Swift/Kotlin 무변경.
- `src/utils/affiliate.ts`: 구독이면 resolve/open 즉시 null 반환(방어). **구매 버튼 대신 '관리·해지 페이지 열기'**: `manageUrl`(https만) → 없으면 iOS `https://apps.apple.com/account/subscriptions` / Android `https://play.google.com/store/account/subscriptions` (`src/constants/subscriptions.ts`).
- `src/constants/subscriptions.ts`: 텍스트 프리셋 6종(Netflix·YouTube Premium·Disney+·Spotify·iCloud+·Google One) = id·이름(4개 언어 `t.subscriptionPresets`)·unit month·일반 아이콘 키·manageUrl. 금액 프리필 금지. lucide 브랜드 아이콘(`Youtube` 등) 사용 금지 → `tv`·`play`·`music`·`cloud` 등.
- `src/utils/backup.ts`: toDraft가 `subscription` 검증·복원. 내보내기는 구독 항목이 있을 때만 `version: 2`, 없으면 1 유지(구버전 앱 호환, 구버전은 'newerVersion' 안내). `BACKUP_VERSION=2` 파서는 1·2 수용.
- i18n `src/i18n/messages/{ko,en,ja,zh}.ts`: 카테고리명·폼 라벨·주기·체험·합계·관리 버튼·알림·에러 키 4개 언어 동시 추가.

## [DESIGN] Tasks (sonnet, DEV 이후 순차 — ItemFormModal·ConsumableCard·index.tsx 겹침)
- `src/constants/theme.ts`: `colors.category['구독']` 라이트 `#F43F5E` / 다크 `#FB7185`(로즈). danger/overdue 토큰과 구분 안 되면 라임 `#65A30D`/`#A3E635`로 대체. 6자리 hex.
- `ItemFormModal.tsx`: 구독 선택 시 섹션 전환(스타일만, 단일 트리): 프리셋 칩 줄 → 금액(decimal-pad)+통화 표시 → [월|연] SegmentedControl + 주기 수 → 다음 결제일(MiniCalendar, 미래 허용 모드) → 무료체험 종료일(선택) → 관리 URL(선택). 기존 InlineAdBanner 위치(스크롤 끝) 유지.
- `ConsumableCard.tsx`: 구독은 '갱신일' 라벨·금액/주기·체험 배지, '오늘 교체 완료'·경과일 칩·구매 버튼 숨김 → `Button` 보조형 '관리·해지 페이지'. AffiliateDisclosure 로직 불변.
- `src/app/index.tsx` 요약 카드: 구독 ≥1개일 때 '월 구독료(연 결제 월 환산)' 행 + 기타 통화 N건 캡션. GlassSurface card, 하드코딩 색·문구 금지, Duo 2열·insets 규칙, 광고 3위치 불변.

## [DOCS] Tasks (haiku, DEV와 병렬 — 파일 겹침 없음)
- **"개인정보처리방침 갱신 필요"**: `docs/legal/privacy-policy.template.md` 제2조 기기 저장 항목에 '구독 정보: 서비스명, 결제 금액·통화, 결제 주기, 다음 결제일, 무료 체험 종료일, 관리 페이지 링크' 추가(외부 전송 없음). `terms-of-service.template.md` 서비스 목록에 구독 갱신 알림. `config.json` 시행일 갱신 후 `node scripts/build-legal-docs.mjs`. 사이트 배포(deploy-site.sh)는 승인 후. 스토어 개인정보 라벨은 변경 없음(수집 아님).
- 스토어 문구·릴리즈 노트 4개 언어 초안 `docs/store/subscription-release.md`(ko/en/ja/zh): 서비스명은 일반 텍스트만, 스크린샷에 공식 로고 금지·'로켓배송' 문구 금지.

## [QA] Acceptance Criteria
1. 말일·윤년: anchor 2027-01-31 월 결제 → 02-28 → 03-31, 2028-02-29 연 결제 → 2029-02-28; 하루 경과 시 rollSubscriptions로 D-Day 갱신, 체험 종료 1일 전 알림 포함 총 예약 ≤ 60.
2. 호환: v4 저장 데이터 하이드레이션 무손실, 구독 없는 백업은 version 1로 내보내짐, 구독 백업 왕복 복원·알림 재예약, 위젯 스냅샷에 구독 0건.
3. 회귀: 소모품 구매 버튼·쿠팡 경로·대가성 문구(ko) 불변, 구독 카드엔 구매 버튼 없음, 4개 언어 키 누락 0(tsc), lint·web export PASS, introspect 무변경(ATT 없음)·fingerprint 245b46df 동일.

## 사용자 확정 사항 (2026-12-14, 마스터)
- 출시 경로: **1.0.3 스토어 제출** (OTA 아님). version 1.0.3, 스토어 설명·스크린샷(로고 없음) 갱신 포함. 실제 빌드·제출은 QA PASS 후 사용자 승인 시에만.
- 프리셋: 글로벌 6종(Netflix·YouTube Premium·Disney+·Spotify·iCloud+·Google One) + 한국 서비스(TVING·Coupang Play·Wavve·Watcha 등, ko 로캘에서 노출). 텍스트만, 로고 금지.
- 구독 카테고리 색: 로즈 #F43F5E (다크 모드 대비 톤은 design이 결정).
