# App Review 심사 정보

## 로그인 / 데모 계정
Sign-in required: **No**. 데모 계정 불필요.

## 심사 메모 (App Review Information > Notes에 붙여넣기)
```
ResetDay is a local-first utility that tracks replacement cycles of everyday household supplies (toothbrush, water filter, AC filter, car wipers, etc.) and sends local reminder notifications.

1) No account / no login. There is no sign-up, no backend and no payment or in-app purchase. All user data is stored only on the device.

2) How to test: On first launch a short guide is shown. Tap a preset chip (e.g. Toothbrush) to add an item, or tap "+" to add your own. Items show a D-Day badge; tap the buy button on an item to open a shopping search, tap "Mark replaced today" to log a replacement. Settings (gear button under the title) has theme, language, notification time, JSON backup/restore and the privacy policy / terms.

3) Notifications are LOCAL only (expo-notifications scheduled on device). No remote push server, no APNs token is sent anywhere. Permission is requested after the onboarding guide is closed.

4) Purchase links. The buy button is an external shopping shortcut for physical goods (not digital content), so In-App Purchase does not apply.
   - Korean app language: opens the Coupang app (Korean e-commerce) via Coupang Partners affiliate links; if the Coupang app is not installed it falls back to the Coupang web page. The required Korean Fair Trade Commission disclosure is shown in the list footer and item form: "제공되는 구매 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다." (= "This purchase link is part of Coupang Partners activity and we receive a commission.")
   - English / Japanese / Simplified Chinese app language: Coupang is not used at all; the button opens a plain Google Shopping search. No affiliate links and no disclosure text.
   Coupang is therefore only reachable when the app language is Korean (the Coupang integration is hidden for English/Japanese/Chinese, which covers all non-Korean storefronts in practice). The affiliate behaviour is identical during review and after release (we do not disable it for review).
   A remote JSON (https://yksoon.github.io/affiliate-config.json, read-only, no user data) holds the affiliate link list and an emergency kill switch.

5) Home screen widgets (iOS 17+ WidgetKit): long-press the Home Screen > "+" > search "ResetDay" > add "Today's Reset" (small) or "Care Dashboard" (small/medium). Today's Reset lets you check an item due today without opening the app (App Intent); the change syncs the next time the app opens. The widgets share data with the app through the App Group group.com.yksoon.resetday. Add at least one item in the app first, otherwise widgets show an empty state.

6) Advertising. The app shows one banner ad (Google AdMob) at the bottom of the list. Personalized ads are allowed (requestNonPersonalizedAdsOnly = false). Because the app does not show the ATT prompt, the IDFA is not accessed; we do not show the App Tracking Transparency prompt and do not link data with other companies' apps/sites, so NSUserTrackingUsageDescription is intentionally absent and "Tracking" is answered "No" in App Privacy. The SKAdNetwork identifiers are included for ad attribution only. Google UMP (consent form) is shown only to users in the EEA/UK (and Switzerland) before ads are requested; it is not shown elsewhere. UMP shown only in EEA/UK, no ATT.

7) Privacy policy / support / marketing: https://yksoon.github.io/privacy.html , https://yksoon.github.io/ . Contact: ksyong1990@gmail.com
8) Export compliance: HTTPS only, ITSAppUsesNonExemptEncryption = NO.
```

## 한글 요약
- 로그인/가입/결제/서버 없음, 데이터는 기기 내부에만 저장. 알림은 로컬 알림만(원격 푸시 없음).
- 구매 버튼은 실물 상품 외부 쇼핑 연결이라 IAP 대상 아님. 앱 언어가 한국어일 때만 쿠팡 파트너스(공정위 대가성 문구 노출), en/ja/zh는 쿠팡 미사용·구글 쇼핑 검색(제휴·문구 없음). 쿠팡 연동은 "스토어 국가"가 아니라 "앱 언어" 기준으로 숨겨지므로, 한국어 기기가 아닌 스토어 사용자는 사실상 쿠팡에 접근하지 않는다. 심사 중에도 끄지 않음.
- 위젯 2종 사용법, 맞춤형 AdMob 허용·ATT 미사용(IDFA 미접근) 사유 기재.
- UMP shown only in EEA/UK, no ATT (EEA·영국·스위스 이용자에게만 Google UMP 동의 화면, ATT 요청 없음). 1.1.1 심사 메모 반영 대상.
- 심사 연락처(이름·전화·이메일)는 사용자가 ASC에 직접 입력해야 한다.

## 연령 등급 설문 (웹에서 입력, EAS 반영 실패) — 권장 답변
- 모든 콘텐츠 항목(폭력·성적 표현·공포·욕설·도박 모의·약물·의료 정보 등): **없음**
- 무제한 웹 접근: **아니오** (외부 링크만 열고 인앱 브라우저로 임의 탐색 없음) / 도박: 아니오 / 콘테스트: 없음
- 사용자 생성 콘텐츠·소셜 미디어·채팅: 해당 없음(아니오)
- 연령 제한/대체 등급 재정의: 없음 → 예상 등급 4+ (한국 등급 설문도 전부 해당 없음)
- 심사 메모에 앱의 카테고리: Utilities, 보조 Lifestyle.
