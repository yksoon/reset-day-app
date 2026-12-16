# 체크리스트 — AdMob 맞춤형 광고 허용 + UMP 동의 (1.1.1, 2026-12-16)

> 사용자가 직접 콘솔에서 하는 작업이다. 빌드·OTA 없이 즉시 수정할 수 있다.
> 기준 문서: `docs/policy-drafts/2026-12-16-admob-personalized-ads-diff.md` (반영 현황 절 포함)
> 전제: 1.1.1에서 EEA·영국·스위스 이용자에게 Google UMP 동의 화면을 표시한다. ATT는 여전히 도입하지 않는다(`NSUserTrackingUsageDescription` 없음).

## iOS — App Store Connect > App 개인정보 (App Privacy)

- [ ] 데이터 유형 Device ID(광고 식별자), Advertising Data, Product Interaction, Coarse Location 항목의 목적에 **Third-Party Advertising**이 있는지 확인 (유지).
- [ ] 위 항목의 **Used for Tracking(추적에 사용)** 은 **아니오(No)** 로 유지. 이유: ATT를 요청하지 않고 IDFA에 접근하지 않음. UMP 동의 화면은 추적 선언을 바꾸지 않는다.
- [ ] UMP 동의 정보(TC 문자열)는 기기 안에만 저장되고 개발자 서버로 가지 않으므로 ASC에 새 데이터 유형을 추가하지 않는다. 방침과 어긋나지 않는지만 확인.
- [ ] 라벨 변경 후 게시 상태 확인 (빌드 없이 반영 가능).
- [ ] App Store 개인정보처리방침 URL: `https://yksoon.github.io/privacy.html` 입력 여부 확인.
- [ ] (사용자 작업) AdMob 콘솔 > 개인정보 보호 및 메시지 > **GDPR 메시지** 게시. UMP 동의 화면이 이 메시지 설정을 따른다. **IDFA 설명 메시지는 만들지 않는다**(ATT 미사용).

## Android — Play Console

- [ ] 데이터 보안(Data safety): '기기 또는 기타 ID'(광고 ID) 항목의 목적에 **광고 또는 마케팅** 체크 (유지).
- [ ] 같은 항목의 공유 여부: **예** (Google에 공유 — AdMob SDK 처리).
- [ ] 데이터 보안: 광고 동의 상태(UMP, TC 문자열)는 기기 안에 저장되고 Google SDK가 처리한다. 개발자 서버로 보내지 않는다. 별도 데이터 유형 추가 여부는 Play 양식 안내에 따라 확인하고, 추가하면 방침과 맞춘다.
- [ ] 앱 콘텐츠 > **광고 ID** 신고: 광고 ID 사용 = **예**, 목적 = **광고 또는 마케팅** (유지).
- [ ] (사용자 작업) Play 스토어 등록정보 수정: 현재 저장소의 `docs/store/play-listing-1.1.0.md`는 '비개인화' 문구를 중립 문구로 고쳤다. Play 콘솔에 아래 문구가 들어갔는지 확인한다.
  - ko: "앱 하단에는 배너 광고가 표시됩니다."
  - en: "Banner ads are shown at the bottom of the list."
  - ja: "リスト下部にはバナー広告が表示されます。"
  - zh-CN: "列表底部会显示横幅广告。"
- [ ] 개인정보처리방침 URL: `https://yksoon.github.io/privacy.html` 입력 확인.

## 공통 — 정책 URL 게시본

- [ ] 방침·약관 게시본 반영은 `reset-day-dev`가 `scripts/build-legal-docs.mjs` 실행 후 `scripts/deploy-site.sh`로 한다. **배포는 사용자 승인 대기**. 승인 전에는 게시본에 '비맞춤형' 문구가 남아 있다.
- [ ] 배포 후 `https://yksoon.github.io/privacy.html` 과 `terms.html`에서 "비맞춤형" 단정 문구가 없고, 맞춤형 허용 문단·UMP 문단·거부 방법이 보이는지 확인.
- [ ] 방침 시행일(`docs/legal/config.json` `effectiveDate`, 현재 2026년 12월 16일)이 실제 배포일과 같은지 확인.
- [ ] 앱 설정 > 약관 및 정책에서 두 문서가 열리는지 확인 (1.1.1 빌드 후).
- [ ] 1.1.1 빌드에서 설정 탭 '광고 개인정보 옵션' 행이 EEA·영국 기기에서만 보이는지 확인 (`privacyOptionsRequired` 기준).

## 1.1.1 스토어 메타 반영 상태

- [x] `store/ios/store.config.json` ko·en·ja·zh-Hans 설명의 '비개인화' 문구 4곳 → 중립 문구로 교체 완료 (2026-12-16).
- [x] `docs/store/play-listing-1.1.0.md` ko·en·ja·zh-CN 설명 문구 4곳 교체 완료. 글자 수 라벨 실측값으로 정정 (ko 제목 16, en 짧은 설명 72, ja 제목 17, zh 제목 12).
- [x] `store/ios/review-notes.md` 심사 메모에 "UMP shown only in EEA/UK, no ATT" 추가.
- [x] 1.1.1 릴리즈 노트 4개 언어: `docs/store/release-notes-1.1.1.md`.
- [ ] ASC 앱 설명·Play 설명·릴리즈 노트를 1.1.1 제출 때 함께 올린다 (사용자 작업).

## 참고 (변경하지 않음)

- ATT 요청, `NSUserTrackingUsageDescription`, `expo-tracking-transparency`는 추가하지 않는다.
- UMP 동의는 EEA·영국·스위스 이용자에게만 표시된다. 비EEA 지역은 동의 화면 없이 맞춤형 광고를 받는다.
