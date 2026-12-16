2026-12-17 1.1.1 심사 승인 → annotated 태그 v1.1.1=6adf3a8 push(iOS 빌드11 c0687b84·Android vc9 96b32a31, 런타임 72a6f3e1/1fcf0f8e, 이후 1.1.1 OTA 없음). 다음: 1.1.2 준비 시 PROGRESS 정리.
2026-12-16 1.1.1 제출: iOS 빌드 11 심사 WAITING_FOR_REVIEW, Android vc9 alpha 제출
- 2026-12-16 1.1.1 방침·약관 사이트 배포 완료(yksoon.github.io 0181817, UMP 문구 공개 확인) — deploy-site 승인 대기 항목 해소.
- 완료: UMP·compareAsc·아이콘 라벨·구독색·법률 생성물 커밋 6adf3a8 push. iOS EAS c0687b84(1.1.1 빌드 11, AFTER_APPROVAL), 메타 4개 언어, 스크린샷 6.9·iPad·Duo(10장) 교체, reviewSubmission c2ad8f0d. Android EAS 96b32a31 vc9 → alpha 제출.
- 변경 파일: src/utils/adsConsent.ts 외 앱 코드·docs·store 문서(커밋 6adf3a8), 스크린샷 PNG 미커밋.
- 승인 대기 원격 배포: deploy-site.sh(방침 사이트). **개인정보처리방침 갱신 필요**(UMP·맞춤형 광고 문구 반영본 배포 전). Play 등록정보·ASC App Privacy는 사용자가 처리함.
- 다음: iOS 승인 시 v1.1.1 annotated 태그 push(런타임 iOS 72a6f3e1/Android 1fcf0f8e).

2026-12-16 1.1.0 iOS 승인·출시, v1.1.0 태그=4cb0cbe push

# ResetDay PROGRESS (2026-12-14)

- 완료(2026-12-16, AdMob 맞춤형 광고 허용, QA PASS): monetization.ts requestNonPersonalizedAdsOnly false(ATT 없음, UMP 없음 → EEA·UK는 제한 광고), 방침·약관 템플릿·생성물(시행 2026-12-16, IDFA 표기 삭제·맞춤형 목적·거부 방법). 커밋 4cb0cbe push, deploy-site 완료, OTA 1.1.x만 iOS 6597f555-8735-444f-af1d-35a106eb4591 / Android 0563ece5-f212-40e2-bdbd-6cea8d0c11b4(1.0.x 백포트 없음). 개인정보처리방침 갱신 완료.
  - 사용자 할 일: ASC App Privacy·Play 데이터 보안/광고 ID 신고(store/admob-personalized-checklist.md). 미커밋 스크린샷 assets/store/1.1.0/·store/ios/screenshots/(81MB) 처리 결정.
  - 다음 스토어 버전: 4개 언어 설명 '비개인화' 문구 8곳 수정(docs/policy-drafts/2026-12-16-admob-personalized-ads-diff.md), UMP 도입 검토, v1.1.0 태그는 승인 후 4cb0cbe 이후 마지막 OTA 커밋.
- 완료: 1.0.1 (커밋 178cb64, push) — version 1.0.1, runtimeVersion fingerprint, OTA N+N-1 규칙. iOS 빌드 6 심사 승인, Android versionCode 7 alpha 제출.
- 태그(annotated, push 완료 2026-12-12): v1.0.0=d44f6d8, v1.0.1=178cb64. 1.0.1 계열로 OTA가 나가면 v1.0.1을 그 커밋으로 옮긴다.
- 완료(미커밋, QA PASS): 배너 광고 추가. ① 추가하기 팝업 최하단 ② 설정 최상단. `InlineAdBanner`가 웹과 폭 320 미만에서 렌더를 생략한다. 정책 문서 광고 위치 3곳으로 재생성(시행일 2026-12-12).
- 변경 파일: src/components/{AdComponents,ItemFormModal,SettingsModal}.tsx, docs/legal/*, docs/*.md·html, src/constants/legal.generated.ts, CLAUDE.md
- 배포 완료(2026-12-12): 커밋 9f6b945 push, production OTA(iOS 8a40cc30-79fa-49e9-b6a5-ff74410d8d8c / Android aced37a7-a8a4-4b89-b3e5-17a33b2a49a4), v1.0.1 태그 이동, 사이트 커밋 2910a38.
- 2026-12-14 iOS 1.0.2(ASO 메타데이터) 심사 제출: 빌드 7(EAS 955fd0e2), fingerprint 245b46df 동일, 커밋 bfc3d95 push, submission 8e494e4f, v4 iPhone 스크린샷 4개 로케일 교체 완료. 승인 후 v1.0.2 태그 push.
- 미해결: iOS Duo 스크린샷 미업로드(v4 duo 이미지 크기가 Apple 규격과 다름) → 규격 맞춰 다음 버전에 올림.
- Play 스토어 이미지(v4 play/)는 아직 수동 업로드 안 됨(사용자 작업).

## 2026-12-14 구독 관리 기능 (1.0.3, 커밋 d9f6453 push, TestFlight 빌드 8 업로드)
- 완료: '구독' 카테고리(로즈 #F43F5E/다크 #FB7185), 월·연 주기(말일·윤년 처리), 금액·월 합계(연÷12, 체험 제외), 갱신·체험 종료 알림, 프리셋 글로벌6+한국(ko), 관리·해지 버튼(openManageLink), persist v5·백업 v2, 위젯은 구독 제외. version 1.0.3, fingerprint 245b46df→d7262c93(새 런타임, 스토어 빌드 필요).
- 변경: src/{types,utils(date,consumable,currency*,notifications,widgetSnapshot,affiliate,backup),store,constants(subscriptions*,icons,theme,legal.generated),i18n x4,components(ItemFormModal,ConsumableCard,MiniCalendar),app/index}.tsx·ts, app.json, docs/legal/*, docs/store/subscription-release.md, store/ios/store.config.json(ko 키워드 100B 정리)
- TestFlight: iOS 1.0.3(8) EAS c437136d, submission ffea9d07 (사용자 실기 확인 중)
- 승인 대기: 1.0.3 심사 제출(1.0.2 승인 후), Android 빌드·제출, store/ios/screenshots/ 미커밋, deploy-site.sh(정책 시행일을 출시일로 수정 후). **개인정보처리방침 갱신 필요.**
- 다음/참고: 1.0.2 심사 승인 시 v1.0.2 태그. 로즈가 danger #EE3F57과 유사(사용자 판단). notifications.ts:183 getTime 정렬(기존 코드) compareAsc 정리 후보. 1.0.3 스크린샷 새로 제작 필요.

## 2026-12-14 하단 탭 분리 → 1.1.0 (미커밋, QA PASS)
- 완료: NativeTabs [소모품|구독|설정], 탭별 요약 카드, 설정 탭화(시트 1겹), 광고 4곳(소모품·구독 목록 끝[항목 있을 때만]·추가 폼 끝·설정 상단), Duo 2열(목록·설정), version 1.1.0(사용자 위임, 마이너 +1), 법적 문서 재생성. fingerprint iOS d7262c93(1.0.3 빌드 8과 동일).
- 변경: src/app/(tabs)/*, components/screens/ItemListScreen, SettingsContent(구 SettingsModal), ItemFormModal, OnboardingPreviews, utils/{consumable,date}, i18n x4, app.json, CLAUDE.md, docs/legal/*, docs/store/subscription-release.md, store/ios/store.config.json
- 승인 대기: 커밋·push, 1.1.0 TestFlight, 심사 제출(1.0.2 승인 후), Android, deploy-site.sh(시행일 출시일로). **개인정보처리방침 갱신 필요**(광고 위치).
- 다음: 실기기 확인 — Native Tabs insets.bottom/FAB 겹침, 위젯 딥링크 탭 전환. 1.1.0 스크린샷(탭 바 포함) 제작. CLAUDE.md 버전 규칙에 '기능 추가 시 마이너' 반영 여부.
- 2026-12-14 커밋 da34736 push, iOS 1.1.0(9) EAS d0b37656 → TestFlight submission b1d91f42 (심사 미제출). 
- ⚠️ 런타임: EAS 기준 1.1.0 fingerprint = 245b46df (1.0.1·1.0.2와 동일, 로컬 QA d7262c93은 불일치·원인 미확인). 1.0.x용 OTA가 1.1.0에, 1.1.0 OTA가 1.0.x에 서로 적용될 위험 → 1.1.0 출시 전 런타임 분리(예: 1.1.0 전용 runtimeVersion) 결정 필요. 그때까지 production OTA 보류.
- 2026-12-14 구독 폼 아이콘 분리(커밋 e9ffb50 push, QA PASS). JS-only지만 런타임 245b46df가 1.0.x 스토어 빌드와 같아 production OTA 보류 → TestFlight 빌드 10 또는 런타임 분리 결정 대기.
- 2026-12-15 런타임 마이너 분리(fingerprint.config.js, 커밋 d69e1be push). iOS 1.1.0(10) EAS 2fa57810, runtime 72a6f3e1(1.0.x 245b46df와 분리) → TestFlight submission 8d995478. 이후 1.1.x OTA 가능(1.0.x 무영향). 남은 일: 실기 피드백, 1.1.0 스크린샷, 1.0.2 승인 후 v1.0.2 태그, 1.1.0 심사·Android, deploy-site.sh(개인정보처리방침 갱신 필요).

## ✅ 완료 Task (2026-12-15) — 1.1.0 출시 제출
사용자 지시: 가이드 맞춰 스크린샷 새로 제작 + ASO 준수 메타데이터 + iOS 1.1.0 심사 제출 + Android 빌드·제출. 토큰 부족 시 이 체크리스트로 재개.
- [x] S1 1.0.2 = WAITING_FOR_REVIEW → 사용자 결정: 1.0.2 심사 철회 후 1.1.0 제출(v1.0.2 태그 없음). 스크린샷 가이드: store/ios/screenshots-and-device-test.md §B, 생성 스크립트 없음. Android submit track=alpha.
- [x] S2 ASO: store/ios/store.config.json 키워드 교체, docs/store/play-listing-1.1.0.md, docs/store/screenshot-captions-1.1.0.md (바이트 수기 계산 → S4에서 재검증)
- [x] S3 스크린샷: scripts/build-store-screenshots.mjs(playwright-core /root/.persist/tools/pw), iOS store/ios/screenshots/{loc}/{iphone-6.9,ipad-13}, Android assets/store/1.1.0/{loc}/{phone,tablet-7,tablet-10} 108장 규격 OK. 5번 캡션 설정 탭으로 수정 완료. PNG(83MB)는 스크립트로 재생성 가능 → 커밋 제외.
- [x] S4 QA PASS(메타 한도·키워드 바이트·스크린샷 규격·알파 0·tsc·lint).
- [ ] S5 커밋·push → deploy-site.sh(정책 시행일=제출일) → Android 1.1.0 빌드·제출 → iOS 메타·스크린샷 업로드 + 심사 제출 → push
  - [x] S5-1 커밋 fbbd251 push 완료
  - [x] S5-2 deploy-site 완료(pages 374b4c8)
  - [x] S5-3 Android 빌드 versionCode 8, EAS 6cb5baf6, alpha 제출 88b057a6 완료. Play 등록정보·스크린샷은 사용자 수동 업로드 필요
  - [x] S5-4a 1.0.2 심사 철회 완료(DEVELOPER_REJECTED), 같은 버전 레코드를 1.1.0으로 개명(id 74c6bb1b)
  - [x] S5-4b~f 메타 push, 스크린샷 44장 업로드(COMPLETE), 빌드10 선택, 심사 제출 b0fff2a9 WAITING_FOR_REVIEW(AFTER_APPROVAL 수동 출시). 남음: 승인 후 v1.1.0 태그, Play 수동 업로드
- 결과: 커밋 fbbd251·bd300cc push, 사이트 374b4c8. Android vc8(EAS 6cb5baf6, runtime 1fcf0f8e) alpha 제출 88b057a6. iOS 1.0.2 철회→버전 레코드 1.1.0 전환, 메타·스크린샷 44장, 빌드 10 심사 제출 b0fff2a9(WAITING_FOR_REVIEW, releaseType AFTER_APPROVAL=승인 즉시 자동 출시).
- 다음: 승인 시 v1.1.0 annotated 태그 push. 사용자 수동: Play Console 등록정보·assets/store/1.1.0 이미지 업로드. 다음 빌드 때 알릴 항목은 메모리(store-screenshots-next-version).
