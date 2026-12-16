# SPEC — 1.1.1 스토어 버전: UMP 광고 동의 + 문구·접근성·색·Duo 스크린샷 정리 (2026-12-16, PM)

## Goal & Release Type
Google UMP로 EEA·UK 사용자도 동의하면 맞춤형 광고를 받게 하고(ATT 없음), 이와 함께 스토어 문구·접근성·색·iPhone Duo 스크린샷을 정리해 1.1.1로 출시한다.
판정: 코드는 JS뿐이다(AdsConsent는 이미 설치된 `react-native-google-mobile-ads`에 포함). 다만 `app.json` version을 1.1.1로 올리고 스토어 메타·스크린샷도 바꾸므로 새 빌드와 심사 제출이 필요하다. [배포 유형: Store-Submit-승인필요(사용자 승인 완료, QA PASS 후)]. 런타임은 patch만 올리므로 그대로여야 한다(ios `72a6f3e1…`/android `1fcf0f8e…`). 별도 OTA는 내지 않는다.

## [DEV] Tasks (reset-day-dev, 1순위: DOCS와 병렬 실행)
1. UMP: `src/utils/admob.ts`의 최소 타입에 `AdsConsent`(gatherConsent·getConsentInfo·showPrivacyOptionsForm)와 `AdsConsentPrivacyOptionsRequirementStatus`, `AdsConsentDebugGeography`를 추가한다. 정적 import는 금지하고 기존 require 어댑터를 쓴다(Expo Go·웹에서는 null).
   새 파일 `src/utils/adsConsent.ts`는 같이돌봄 `src/native/adsConsent.native.ts`와 `src/lib/adsInit.ts`의 패턴을 따른다.
   - `gatherConsent()`: `__DEV__`에서만 debugGeography EEA와 `EXPO_PUBLIC_UMP_TEST_DEVICE_IDS`를 쓴다. 결과로 `{canRequestAds, privacyOptionsRequired}`를 돌려준다.
   - 상태는 zustand(비영속) `useAdConsentStore`의 `consentState: 'pending'|'ready'|'denied'` + `privacyOptionsRequired`로 관리한다.
   - `initializeAds()`는 다음 순서를 따른다. `gatherConsent()`(실패 시 `getConsentInfo()`로 폴백, 그것도 실패하면 canRequestAds=false) → canRequestAds가 true일 때만 `mobileAds().initialize()`. 전체 타임아웃은 5초이고 절대 throw하지 않는다. 알림 권한 팝업 흐름(온보딩 이후)과 겹치지 않도록 `_layout.tsx`의 호출 위치는 유지한다.
2. `src/components/AdComponents.tsx`: consentState가 'ready'이고 canRequestAds가 true일 때만 실제 `BannerAd`를 렌더한다. pending과 denied일 때는 기존 Mock 자리표시자 높이를 유지한다(레이아웃 점프 없음). `AD_REQUEST_OPTIONS`는 `requestNonPersonalizedAdsOnly: false`를 유지한다. 비EEA 지역에서는 UMP가 즉시 canRequestAds=true를 돌려준다.
3. 설정 탭 `SettingsContent`: `privacyOptionsRequired`가 true일 때만 '광고 개인정보 옵션' 행을 표시하고, 누르면 `showPrivacyOptionsForm()`을 호출한 뒤 상태를 갱신한다. 위치는 '약관 및 정책' 그룹 안이다. i18n 4개 언어에 키를 추가한다(`t.settings.adPrivacyOptions` 등).
4. 정리
   - `src/utils/notifications.ts:183`: `getTime()`으로 빼는 정렬을 date-fns `compareAsc(a.date, b.date)`로 바꾼다.
   - 아이콘 접근성: `ItemFormModal.tsx:290`의 `t.form.iconA11y(key)`가 새 아이콘 6개(구독 폼 분리 커밋 e9ffb50에서 추가된 키)에서 영문 키 그대로 읽힌다. `src/constants/icons.ts`의 키를 4개 언어 이름 사전(`t.iconNames[key]`, 없으면 키로 폴백)에 매핑한다. 기존 아이콘에도 같은 함수를 쓴다.
5. `app.json` `version`을 1.1.0에서 1.1.1로 올리는 것 외에는 바꾸지 않는다. `package.json`, `targets/`, `modules/`, 플러그인, `fingerprint.config.js`는 그대로 둔다. `expo-tracking-transparency`와 `NSUserTrackingUsageDescription`은 금지다. `CLAUDE.md` §4.1의 'UMP 미도입' 문구 3곳은 도입 상태로 갱신한다.
6. 검증: `npx tsc --noEmit`, `npx expo lint`, `npx expo export --platform web`, `npx expo config --type introspect`(ATT 키 없음), `npx expo-updates runtimeversion:resolve --platform ios|android`(위 값과 비교하고 다르면 기록만 한다. 스토어 빌드라 진행 가능), `graphify update .`
7. 배포(QA PASS 후, 승인 완료): 한글 커밋 → `eas build -p ios --profile production --non-interactive` → `eas submit` 심사(ASC 6842860281, 메타·스크린샷은 DOCS·DESIGN 산출물 업로드, releaseType 기존과 동일) → `eas build -p android` → alpha 제출 → push. 승인되면 `v1.1.1` annotated 태그를 push한다. `deploy-site.sh`는 사용자 승인 대기 항목으로 둔다(실행 금지). PROGRESS에 "1.1.0 Play 등록정보·이미지 수동 업로드 여부 미확인"을 기록한다.

## [DESIGN] Tasks (reset-day-design, DEV 완료 후 순차 실행: 설정 UI·theme 확정 뒤 캡처)
1. `src/constants/theme.ts:104,180`: 구독 색(라이트 `#F43F5E`/다크 `#FB7185`)을 danger(`#EE3F57`)와 색상환에서 구분되는 색으로 바꾼다. 예: 마젠타-핑크 `#E11D74`/다크 `#F472B6` 계열.
   기존 카테고리 5색(기타 퓨셔 `#C026D3`), 위젯·온보딩 프리뷰 색과도 겹치지 않아야 한다. 6자리 hex를 쓰고, 흰 카드 위 `*Strong` 대비 4.5:1을 확인한다. 위젯은 구독을 제외하므로 영향이 없다.
2. 광고 동의 상태에서도 레이아웃 4곳(목록 끝 2곳·추가 모달 끝·설정 상단)의 높이가 유지되는지, '광고 개인정보 옵션' 행이 GlassSurface 톤과 Edge-to-Edge 규칙을 지키는지 점검한다. 오른쪽 위 구석 배치는 금지다.
3. iPhone Duo 스크린샷: `scripts/build-store-screenshots.mjs`에 `iphone-duo` 타깃을 추가한다. 규격은 ASC 표시 유형 `APP_IPHONE_DUO`가 허용하는 정확한 픽셀(펼침, 세로·가로)을 ASC API나 Apple 공식 사양에서 확인한 뒤 맞춘다(v4는 규격 불일치로 업로드 실패). 출력은 `store/ios/screenshots/{ko,en-US,ja,zh-Hans}/iphone-duo-outer/·iphone-duo-inner/`, 알파 0, Expanded 2열 화면이다. 캡션은 `docs/store/screenshot-captions-1.1.0.md`를 재사용한다. **'로켓배송' 문구·버튼이 화면에 보이지 않게** 비긴급 샘플을 쓰거나 ko 캡처를 조정한다. PNG는 커밋하지 않는다.

## [DOCS] Tasks (reset-day-docs, DEV와 병렬 실행) — **개인정보처리방침 갱신 필요**
1. 스토어 설명에 남은 '비개인화' 문구 8곳을 `docs/policy-drafts/2026-12-16-admob-personalized-ads-diff.md`대로 고친다. 대상은 `store/ios/store.config.json`(ko·en·ja·zh-Hans)과 `docs/store/play-listing-1.1.0.md`(4개 언어)이고, 중립 문구 "배너 광고가 표시됩니다"로 바꾼다. 수정 뒤 Play 문서의 글자 수 라벨을 실측값(스크립트로 세기)으로 바꾼다.
2. `docs/legal/privacy-policy.template.md` §4와 거부 방법: "EEA·영국·스위스 이용자에게는 Google UMP 동의 화면을 표시하고, 동의 여부(TC 문자열)는 기기에 저장되며, 설정 > 광고 개인정보 옵션에서 언제든 변경할 수 있다"를 추가한다. 처리 주체는 Google이다.
   `terms-of-service.template.md`의 광고 조항도 맞춘다. `config.json` effectiveDate는 출시일로 하고, `node scripts/build-legal-docs.mjs`를 실행한다. 생성물은 직접 수정하지 않는다. `deploy-site.sh`는 승인 대기다.
3. `store/admob-personalized-checklist.md`에 신고 변경점을 추가한다.
   - ASC App Privacy: 기존 항목을 유지하고 Tracking은 No로 둔다.
   - Play 데이터 보안: 동의 관리(UMP)를 반영하고, 광고 ID 신고는 유지한다.
   - AdMob 콘솔 '개인정보 보호 및 메시지'에서 GDPR 메시지를 게시한다(사용자 작업). IDFA 설명 메시지는 만들지 않는다.
4. 릴리즈 노트 4개 언어 초안(ko: "광고 동의 설정 추가, 접근성·색상 개선")을 작성하고, `store/ios/review-notes.md`에 "UMP shown only in EEA/UK, no ATT"를 추가한다.

## [QA] Acceptance Criteria (reset-day-qa)
1. 광고 동의: 웹 export·Expo Go 경로에서 AdsConsent를 정적 import하지 않아 크래시가 없어야 한다. canRequestAds가 false이면 BannerAd가 렌더되지 않아야 한다. introspect에 `NSUserTrackingUsageDescription`이 없고, package.json의 diff가 0이며, app.json의 diff는 version 1줄뿐이어야 한다.
2. 회귀: tsc·lint·web export를 통과해야 한다. 알림 정렬(compareAsc) 결과는 이전과 같은 순서이고 60개 상한이 유지되어야 한다. 4개 언어에서 아이콘 접근성 라벨에 영문 키가 노출되지 않아야 한다. 구독 색이 danger·카테고리 5색과 구분되어야 한다.
3. 정책·스토어: store.config.json, play-listing, legal.generated.ts에 '비개인화/non-personalized/非パーソナライズ/非个性化' 단정 문구가 0건이어야 한다. 키워드 바이트·설명 길이가 한도 이내이고, Duo PNG가 APP_IPHONE_DUO 규격·알파 0을 지키며 '로켓배송' 노출이 0건이어야 한다. 쿠팡 `isEnabled: true`를 유지해야 한다.
