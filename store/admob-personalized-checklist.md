# 체크리스트 — AdMob 맞춤형 광고 허용 (2026-12-16)

> 사용자가 직접 콘솔에서 하는 작업이다. 빌드·OTA 없이 즉시 수정할 수 있다.
> 기준 문서: `docs/policy-drafts/2026-12-16-admob-personalized-ads-diff.md`

## iOS — App Store Connect > App 개인정보 (App Privacy)

- [ ] 데이터 유형 Device ID(광고 식별자), Advertising Data, Product Interaction, Coarse Location 항목의 목적에 **Third-Party Advertising**이 있는지 확인 (유지).
- [ ] 위 항목의 **Used for Tracking(추적에 사용)** 은 **아니오(No)** 로 유지. 이유: ATT를 요청하지 않고 IDFA에 접근하지 않음.
- [ ] 라벨 변경 후 게시 상태 확인 (빌드 없이 반영 가능).
- [ ] App Store 개인정보처리방침 URL: `https://yksoon.github.io/privacy.html` 입력 여부 확인.

## Android — Play Console

- [ ] 데이터 보안(Data safety): '기기 또는 기타 ID'(광고 ID) 항목의 목적에 **광고 또는 마케팅** 체크.
- [ ] 같은 항목의 공유 여부: **예** (Google에 공유 — AdMob SDK 처리).
- [ ] 앱 콘텐츠 > **광고 ID** 신고: 광고 ID 사용 = **예**, 목적 = **광고 또는 마케팅**.
- [ ] Play 설명(스토어 등록정보): 현재 문구 "맞춤형이 아닌(비개인화) 배너 광고" 는 사실과 다르므로 아래 수정안으로 지금 바꿀 수 있다 (`docs/store/play-listing-1.1.0.md` 43·83·121·157행의 문구와 같다).
  - ko: "앱 하단에는 배너 광고가 표시됩니다."
  - en: "Banner ads are shown at the bottom of the list."
  - ja: "リスト下部にはバナー広告が表示されます。"
  - zh-Hans: "列表底部会显示横幅广告。"
- [ ] 개인정보처리방침 URL: `https://yksoon.github.io/privacy.html` 입력 확인.

## 공통 — 정책 URL 게시본

- [ ] 배포 후 `https://yksoon.github.io/privacy.html` 과 `terms.html`에서 "비맞춤형" 단정 문구가 없고, 맞춤형 허용 문단·거부 방법이 보이는지 확인.
- [ ] 방침 시행일이 실제 배포일과 같은지 확인 (`docs/legal/config.json` `effectiveDate`).
- [ ] 앱 설정 > 약관 및 정책에서 두 문서가 열리는지 확인 (다음 빌드·OTA 후).
- [ ] 방침 결정 사항 3개(IDFA 표기, 이용 목적 추가, EEA·UK 문장) 중 사용자가 정한 내용이 게시본에 반영됐는지 확인.

## 다음 스토어 버전 때 (앱 빌드 시점)

- [ ] `store/ios/store.config.json` 12·34·58·77행 문구를 비교안 §5 수정안으로 교체.
- [ ] `docs/store/play-listing-1.1.0.md` 43·83·121·157행을 같은 수정안으로 교체.
- [ ] ASC 앱 설명·Play 설명을 새 버전 심사 제출 때 함께 올린다.

## 참고 (변경하지 않음)

- ATT 요청, UMP 동의 화면, `NSUserTrackingUsageDescription`은 이번 범위에서 추가하지 않는다.
- EEA·UK 이용자는 CMP 없이 제한 광고로 처리된다. 이를 바꾸려면 별도 Task(UMP)로 진행하고 방침·라벨을 함께 고친다.
