# 개인정보처리방침·이용약관 변경 비교안 — AdMob 맞춤형 광고 허용 (2026-12-16)

> 상태: 초안. DOCS 담당은 원본(`docs/legal/`)과 생성물을 수정하지 않았다.
> 반영 순서(DEV 담당, 사용자 승인 후): 템플릿 수정 → `node scripts/build-legal-docs.mjs` → `bash scripts/deploy-site.sh "docs: 맞춤형 광고 허용 반영"`. Pages 저장소(`yksoon.github.io`)를 직접 고치지 않는다.
> 법적 문서는 한국어 단일(정본)이다. en·ja·zh에서는 제목·버튼만 번역되고 '한국어가 정본' 안내가 뜬다(CLAUDE.md §3.9). 그래서 아래 전문 초안은 ko만 쓴다.

## 0. 변경 핵심

- AdMob 요청: 비맞춤형 → **맞춤형 허용** (`requestNonPersonalizedAdsOnly: false`). ATT 미요청, UMP 미도입.
- 방침의 "비개인화 광고만 요청" 문구를 맞춤형 허용 안내와 거부 방법으로 바꾼다.
- 시행일: 배포일로 교체 (현재 `docs/legal/config.json` `effectiveDate` = "2026년 12월 14일").
- 광고 위치 4곳, 쿠팡 대가성 문구, 기기 내부 저장 설명은 그대로 둔다.

## 1. 변경 위치 (원본 행 기준)

| 파일 | 행 | 변경 전 | 변경 후 |
| --- | --- | --- | --- |
| `privacy-policy.template.md` | 5 (요약) | "…설정 화면 상단의 비맞춤형 배너 광고를 위해…" | "…설정 화면 상단의 배너 광고(맞춤형 광고 포함)를 위해…" |
| `privacy-policy.template.md` | 32 (제4조 도입) | "**비맞춤형 배너 광고**를 보여주기 위해" | "**배너 광고(맞춤형 광고 포함)**를 보여주기 위해" |
| `privacy-policy.template.md` | 34 (수집 항목) | "기기 광고 식별자(iOS IDFA / Android 광고 ID(AAID))" | §4-1 결정 후 반영 |
| `privacy-policy.template.md` | 35 (이용 목적) | "광고 제공 및 성과 측정, 부정 클릭·사기 방지, 서비스 분석 및 개선" | 앞에 "관심사 기반 맞춤형 광고 제공," 추가 |
| `privacy-policy.template.md` | 41 | "앱은 **맞춤형이 아닌(비개인화) 광고만** 요청합니다. …" | §2 초안 ① 전문으로 교체 |
| `privacy-policy.template.md` | 53–56 (거부 방법) | iOS 추적 끄기 / Android 광고 ID 재설정 | §3 초안 ②로 교체 |
| `terms-of-service.template.md` | 38 | "Google AdMob의 배너 광고(비맞춤형)를 게재합니다." | "(비맞춤형)" 삭제 → "Google AdMob의 배너 광고를 게재합니다." |
| `docs/legal/config.json` | `effectiveDate` | 2026년 12월 14일 | 배포일 (§6) |

변경 없음 확인: 제4조 "전면 광고나 보상형 광고는 사용하지 않습니다", 제4조 국외 이전 항목, 광고 4위치 문구, 쿠팡 파트너스 문구.

## 2. 초안 ① — 제4조 41행 대체 (ko 정본)

> 앱은 Google이 이용자의 관심사에 기반한 **맞춤형 광고**를 표시하도록 허용합니다. Android에서는 광고 ID(AAID)·기기 정보·IP 주소·광고 상호작용이 맞춤형 광고 목적으로 Google에 처리될 수 있습니다. iOS에서는 ATT 권한을 요청하지 않으므로 광고 식별자(IDFA)에 접근하지 않으며, Google이 IDFA 없이 제공하는 범위에서 광고가 표시됩니다. 개발자는 이 정보를 직접 수집·열람하지 않습니다.

선택 문장 (PM 확인 필요, EEA·UK 이용자 안내):

> 유럽경제지역(EEA)·영국 이용자에게는 Google 인증 동의 관리 절차(CMP)를 아직 적용하지 않아, 맞춤형 광고 대신 제한된 광고만 표시될 수 있습니다.

근거: SPEC 주의사항 (UMP 미도입 시 EEA·UK에서 맞춤형 광고가 나가지 않고 제한 광고로 처리됨). 이 문장을 넣지 않으면 방침이 실제 노출과 어긋날 수 있다.

## 3. 초안 ② — 거부 방법 (템플릿 53–56행 대체)

> ### 맞춤형 광고 추적 제한 방법
> - **iPhone·iPad:** 설정 > 개인정보 보호 및 보안 > 추적 에서 "앱이 추적을 요청하도록 허용"을 끄면 모든 앱의 광고 식별자(IDFA) 접근이 막힙니다. 리셋데이는 추적 권한을 요청하지 않으므로 이 앱은 목록에 별도로 나타나지 않을 수 있습니다.
> - **Android:** 설정 > Google > 모든 서비스 > 광고 (기기·OS 버전에 따라 '설정 > 개인정보 보호 > 광고')에서 '광고 ID 삭제' 또는 '맞춤 광고 사용 안함'을 선택합니다.
> - **공통:** Google 광고 설정([https://adssettings.google.com](https://adssettings.google.com))에서 맞춤형 광고를 끌 수 있습니다.
> - 맞춤형 광고를 거부해도 **비맞춤형 광고는 계속 표시됩니다.** 광고 표시 자체가 없어지지는 않습니다. 광고 관련 정보의 전송을 완전히 원하지 않는 경우 앱 이용을 중단하고 삭제할 수 있습니다.

확인 필요: Android 메뉴 이름과 경로는 OS 버전마다 다르다. DEV 또는 사용자가 실기기(Android 1대)에서 한 번 확인한 뒤 확정한다.

## 4. 결정 필요 사항 (PM·사용자)

1. **수집 항목의 iOS IDFA 표기 충돌.** 34행은 "iOS IDFA"를 수집 항목으로 적고, 41행은 "IDFA에 접근하지 않는다"고 한다. 권장안: 34행에서 iOS IDFA를 빼고 "Android 광고 ID(AAID)"만 남긴다. iOS 접근 여부는 초안 ①의 ATT 미요청 문장으로 설명한다.
2. **이용 목적 추가 여부.** 권장: 맞춤형 광고 제공을 목적에 명시한다.
3. **EEA·UK 선택 문장 포함 여부.** 권장: 포함 (§2 선택 문장).

## 5. 스토어 설명 — 다음 스토어 버전에서 고칠 '비개인화' 문구 (4개 언어)

이번 OTA와 별개다. 다음 스토어 버전 심사 제출 때 반영한다. 기존 설명에서 "비개인화"를 빼고 중립 문장으로 바꾼다 (맞춤형 허용과 모순되지 않게).

| 언어 | 파일·행 | 현재 문구 | 수정안 |
| --- | --- | --- | --- |
| ko | `store/ios/store.config.json` 12 | "앱 하단에는 맞춤형이 아닌(비개인화) 배너 광고가 표시됩니다." | "앱 하단에는 배너 광고가 표시됩니다." |
| en | `store/ios/store.config.json` 34 | "A non-personalized banner ad is shown at the bottom of the list." | "Banner ads are shown at the bottom of the list." |
| ja | `store/ios/store.config.json` 58 | "リスト下部にはパーソナライズされない(非パーソナライズ)バナー広告が表示されます。" | "リスト下部にはバナー広告が表示されます。" |
| zh-Hans | `store/ios/store.config.json` 77 | "列表底部会显示非个性化的横幅广告。" | "列表底部会显示横幅广告。" |
| ko | `docs/store/play-listing-1.1.0.md` 43 | "앱 하단에는 맞춤형이 아닌(비개인화) 배너 광고가 표시됩니다." | "앱 하단에는 배너 광고가 표시됩니다." |
| en | `docs/store/play-listing-1.1.0.md` 83 | "A non-personalized banner ad is shown at the bottom of the list." | "Banner ads are shown at the bottom of the list." |
| ja | `docs/store/play-listing-1.1.0.md` 121 | "リスト下部にはパーソナライズされない(非パーソナライズ)バナー広告が表示されます。" | "リスト下部にはバナー広告が表示されます。" |
| zh-Hans | `docs/store/play-listing-1.1.0.md` 157 | "列表底部会显示非个性化的横幅广告。" | "列表底部会显示横幅广告。" |

참고: SPEC은 Play 설명 43·83행만 적었지만 ja(121)·zh(157)에도 같은 문구가 있어 함께 고쳐야 한다. 심사 노트 `store/ios/review-notes.md`는 DEV가 이미 동기화했다.

Play 설명은 사용자가 Play Console에서 즉시 수동 수정할 수 있다 (체크리스트 참고).

## 6. 시행일

- 원칙: 방침 게시(배포)일 = 시행일.
- 절차: 사용자가 배포일을 정하면 DEV가 `docs/legal/config.json`의 `effectiveDate`를 "2026년 M월 D일"로 고친 뒤 빌드·배포한다.
- 배포 후 `https://yksoon.github.io/privacy.html`의 시행일과 본문 문구가 이 비교안과 맞는지 확인한다 (CDN 캐시 최대 10분).

## 7. 체크리스트

사용자 수동 작업(ASC App Privacy, Play 데이터 보안, Play 광고 ID 신고 등): `/projects/reset-day-app/store/admob-personalized-checklist.md`

## 8. 반영 현황 (1.1.1 DOCS 작업, 2026-12-16)

- 원본 템플릿: 제4조 '맞춤형 허용' 문단·거부 방법·이용 목적·수집 항목(iOS IDFA 제외)은 이미 반영되어 있었다. 이번에 추가로 반영했다.
  - `privacy-policy.template.md` 제4조: §2 선택 문장(CMP 미적용·제한 광고)을 **UMP 동의 문단**으로 교체 (SPEC 결정: 1.1.1에서 EEA·영국·스위스 UMP 도입). 수집 항목에 "광고 동의 상태(TC 문자열)" 추가.
  - `terms-of-service.template.md` 제6조: UMP 안내 문장 추가.
- §4 결정 사항 처리: (1) iOS IDFA 표기 → 수집 항목에서 제외된 상태 유지. (2) 이용 목적 → 맞춤형 광고 제공 명시 유지. (3) EEA·UK 문장 → **포함하되 내용을 UMP 동의 문단으로 교체**.
- §6 시행일: `docs/legal/config.json` effectiveDate는 이미 "2026년 12월 16일"이다. 배포일과 다르면 DEV가 맞춘다.
- 생성물(`docs/*.md`, `docs/*.html`, `src/constants/legal.generated.ts`)은 **아직 재생성하지 않았다**. `node scripts/build-legal-docs.mjs`는 DEV가 실행한다.
- 배포(`deploy-site.sh`)는 사용자 승인 대기. 실행하지 않았다.
- 스토어 문구: §5의 8곳 중 **store.config.json 4곳 + play-listing 4곳 모두 교체 완료**(다음 버전 대기 아님, 1.1.1 제출에 함께 반영).
