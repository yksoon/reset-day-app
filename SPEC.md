# SPEC — AdMob 맞춤형 광고 허용 전환 (2026-12-16, PM)

## Goal & Release Type
AdMob 요청을 `requestNonPersonalizedAdsOnly: false`(맞춤형 허용)로 바꾸고 코드 주석, 인앱/웹 개인정보처리방침, 스토어 라벨, 문서를 한 번에 맞춘다. ATT·UMP·권한 추가는 하지 않는다.
네이티브 변경이 없으므로 현재 main 계열(1.1.x 런타임)에 production OTA로 배포한다. [배포 유형: JS-OTA] 스토어 설명 문구는 다음 스토어 버전에 반영한다.

## [DEV] Tasks (reset-day-dev)
1. `src/constants/monetization.ts:534,539-540`: 값은 `false`. 주석은 "맞춤형 허용, ATT 미요청이라 iOS IDFA는 쓰지 않음, Android 광고 ID는 기기 설정에 따름"으로 바꾼다. `src/utils/admob.ts:81`은 그대로 두고 `AdRequestOptions` 타입만 확인한다. `src/components/AdComponents.tsx:13`의 "(비맞춤형)" 주석을 고친다.
2. 금지 사항: `app.json`, `package.json`, `targets/`, `modules/`, `fingerprint.config.js`는 건드리지 않는다. `expo-tracking-transparency`·UMP(AdsConsent)·`NSUserTrackingUsageDescription`은 추가하지 않는다. `blockedPermissions`에 AD_ID를 넣지 않는다.
3. 정책 원문 `docs/legal/privacy-policy.template.md` §4: 32행 "비맞춤형 배너 광고"를 "배너 광고(맞춤형 광고 포함)"로 바꾼다. 41행은 DOCS 초안 ①로 교체한다. 51·53-56행에 거부 방법 ②를 반영한다. 요약(5행)에서 "비맞춤형"을 지운다.
   `terms-of-service.template.md:38`에서 "(비맞춤형)"을 지운다. `docs/legal/config.json` `effectiveDate`는 배포일로 한다.
   그다음 `node scripts/build-legal-docs.mjs`를 실행한다. 생성물(`docs/*.md|html`, `src/constants/legal.generated.ts`)은 직접 수정하지 않는다.
4. 문서 동기화: `CLAUDE.md` 218·344·350행(§3.5.1·§4.1, 맞춤형 허용·ATT 미사용 상태와 UMP 미도입 메모), `README.md:73`, `store/ios/app-privacy.md`, `store/ios/review-notes.md` 24·33행(영문 심사 노트를 "personalized ads allowed, no ATT → IDFA not accessed"로 고침).
5. 검증(필수): `npx tsc --noEmit`, `npx expo lint`, `npx expo export --platform web`을 통과해야 한다. `npx expo-updates runtimeversion:resolve --platform ios|android` 결과가 변경 전 값(ios `72a6f3e1…`/android `1fcf0f8e…`)과 같아야 한다. 다르면 OTA를 중단하고 보고한다. `graphify update .`
6. 배포 순서(사용자 승인 완료, QA PASS 후): 커밋(한글) → `bash scripts/deploy-site.sh "docs: 맞춤형 광고 허용 반영"` → `eas update --channel production --environment production --non-interactive` → push → 1.1.x 태그 규칙(태그가 이미 있을 때만 `-f` 이동).
   - 예외 1: 1.1.0이 아직 미승인이라 스토어 N이 1.0.x라면 OTA는 1.1.x 런타임에만 보낸다. 1.0.x(N-1) 백포트는 하지 않는다(기능 변경, 버그 아님). 1.0.x는 비맞춤 광고로 남으며 정책과 모순되지 않는다.
   - 예외 2: 런타임 해시가 불일치하면 OTA를 보류한다.

## [DESIGN] Tasks
해당 없음. UI·광고 위치(4곳)·Edge-to-Edge는 변경하지 않는다. 앱 화면에 '비맞춤' 문구가 없는 것을 grep으로 확인했다(i18n 0건).

## [DOCS] Tasks (reset-day-docs) — **개인정보처리방침 갱신 필요**
- 초안 ①(제4조 41행 대체, 한국어가 정본이고 법적 문서는 ko 단일): "앱은 Google이 이용자의 관심사에 기반한 **맞춤형 광고**를 표시하도록 허용합니다. Android에서는 광고 ID(AAID)·기기 정보·IP 주소·광고 상호작용이 맞춤형 광고 목적으로 Google에 처리될 수 있습니다. iOS에서는 ATT 권한을 요청하지 않으므로 광고 식별자(IDFA)에 접근하지 않으며, Google이 IDFA 없이 제공하는 범위에서 광고가 표시됩니다. 개발자는 이 정보를 직접 수집·열람하지 않습니다."
- 초안 ②(거부 방법): Android는 설정 > 개인정보 보호 > 광고 > '광고 ID 삭제'(또는 '맞춤 광고 선택 해제')로 맞춤형 광고를 거부한다. iOS는 설정 > 개인정보 보호 및 보안 > 추적을 끈다. 공통으로 Google 광고 설정(https://adssettings.google.com)을 안내한다. 거부해도 비맞춤형 광고는 계속 표시된다는 점을 함께 쓴다.
- 스토어 설명 4개 언어 수정안(다음 스토어 버전에 반영하고 이번 OTA와는 별개): `store/ios/store.config.json` 12(ko)·34(en)·58(ja)행, zh 해당 문장, `docs/store/play-listing-1.1.0.md` 43·83행에서 "맞춤형이 아닌(비개인화)"/"non-personalized"/"非パーソナライズ"/"非个性化" 문구를 삭제하고 "배너 광고가 표시됩니다"로 중립화한다. Play 설명은 사용자가 즉시 수동으로 수정할 수 있다.
- 사용자 수동 체크리스트
  - [ ] ASC App Privacy: Device ID·Advertising Data·Product Interaction·Coarse Location의 목적에 'Third-Party Advertising'을 유지하고, 'Used for Tracking'은 No로 유지한다(ATT 미요청, IDFA 미접근). 라벨은 빌드 없이 즉시 수정할 수 있다.
  - [ ] Play 데이터 보안: '기기 또는 기타 ID'의 목적에 '광고 또는 마케팅'(맞춤 광고) 체크, 공유 = 예(Google)
  - [ ] Play 앱 콘텐츠 > 광고 ID 신고: 사용 = 예, 목적 = 광고 또는 마케팅
  - [ ] 정책 URL 게시본 시행일 확인
- 릴리즈 노트(OTA 메시지): "광고 설정 및 개인정보처리방침 업데이트"

## [QA] Acceptance Criteria (reset-day-qa)
1. `rg requestNonPersonalizedAdsOnly src`의 결과가 `false` 1곳뿐이어야 한다. `npx expo config --type introspect`에 `NSUserTrackingUsageDescription`이 없어야 한다. `package.json`에 tracking-transparency가 없어야 하고 `app.json`의 diff는 0이어야 한다.
2. 런타임 불변: ios/android `runtimeversion:resolve` 값이 변경 전과 일치해야 한다. diff에 네이티브 경로(`app.json`·`targets/`·`modules/`·lock)가 없어야 한다. tsc·lint·web export를 통과해야 한다.
3. 정책 일치: `docs/`·`src/constants/legal.generated.ts`·`store/ios/*.md`에 '비맞춤형/비개인화만' 단정 문구가 남지 않아야 한다(거부 시 비맞춤형 안내는 허용). 시행일은 배포일, 쿠팡 대가성 문구와 광고 4위치 기술은 유지되어야 한다.

## 주의
EEA·UK에서는 Google 인증 CMP(UMP) 없이 맞춤형 광고가 나가지 않고 제한 광고로 처리된다. 이번 범위에서 UMP는 도입하지 않는다. 필요하면 후속 Task로 하며, AdsConsent는 기존 네이티브 모듈에 들어 있어 OTA로 가능한지 별도로 판별한다.
