# 스크린샷 · PrivacyInfo · 인증서 · 실기기 체크리스트

## A. PrivacyInfo.xcprivacy 점검 (1.0.0 빌드 4 .ipa, 2026-12-08) — 문제 없음, 새 빌드 불필요
- 앱 본체 `PrivacyInfo.xcprivacy` 포함: `NSPrivacyTracking=false`, 수집 데이터 선언 없음(AdMob은 SDK 번들이 선언).
  Required Reason API 4종 선언: UserDefaults(CA92.1) · FileTimestamp(C617.1) · SystemBootTime(35F9.1) · DiskSpace(E174.1).
- 포함된 매니페스트: React · React-cxxreact/timing · ReactNativeDependencies(folly/glog/boost/SocketRocket) · RNCAsyncStorage · Expo(Constants/Application/Device/FileSystem/Localization/Notifications/SystemUI) · EASClient · ReachabilitySwift · GoogleMobileAds · UserMessagingPlatform. 누락 없음 → `app.json ios.privacyManifests` 보완 불필요.
- Info.plist: `NSUserTrackingUsageDescription` 없음, SKAdNetwork 포함, `CFBundleLocalizations` ko/en/ja/zh-Hans, `ITSAppUsesNonExemptEncryption=false`, MinimumOSVersion 16.4(위젯 확장 17.0), UIDeviceFamily iPhone+iPad.

## B. 스크린샷 (사용자 몫 — 저장소에 iOS 규격 없음)
- 저장소 `assets/store/`: Android 1080x1920 4장, 태블릿 1440x2560 4장. **App Store 규격(6.9" 1320x2868 / 1290x2796 / 6.5" 1242x2688, iPad 13" 2064x2752 또는 2048x2732)과 비율·크기가 달라 그대로 업로드 불가**. 이미지 도구(PIL/ImageMagick)·시뮬레이터가 이 컨테이너에 없고, 늘리면 왜곡되며 Android UI/상표가 보이면 심사 지적 위험이 있어 변환하지 않았다.
- TestFlight 빌드를 아이폰(Pro Max 급)과 아이패드에서 직접 캡처(전체 화면, 상태바 포함 가능)하는 것을 권장. 언어별 업로드가 필요하면 기기 언어를 ko/en/ja/zh로 바꿔 각각 캡처(미업로드 언어는 기본 언어 이미지 사용).
- 촬영 화면 목록(언어당 3~5장): ① 메인 목록(D-Day 배지, 임박/지남 카드 포함 4~5개 품목) ② 프리셋 칩으로 품목 추가 ③ 교체 완료/구매 버튼 카드 ④ 알림(잠금화면 알림 배너) 또는 설정의 알림 시점 ⑤ 홈 화면 위젯(오늘의 리셋 + 관리 대시보드) ⑥ 다크 모드 목록(선택). iPad도 동일 화면 2~3장(2열 레이아웃).

## C. 인증서 백업 (실패 — 비대화형 불가)
- EAS 원격 자격증명의 배포 인증서(.p12)·프로비저닝 프로파일은 `eas credentials -p ios`의 대화형 메뉴(Credentials.json > Download)로만 받을 수 있고 `--non-interactive`를 지원하지 않는다. ASC API로는 인증서 개인키를 받을 수 없다. 백업하지 않았고 파일도 만들지 않았다.
- 방법(사용자가 터미널에서): `cd /projects/reset-day-app && npx eas-cli@latest credentials -p ios` → production → "Download credentials from EAS to credentials.json" → 생성된 `credentials.json`·`*.p12`를 `/root/.persist/secrets/resetday-ios-cert/`로 옮기고 저장소에서 삭제(`.p12`는 .gitignore, `credentials.json`은 커밋 금지). 비밀번호는 출력하지 말 것.

## D. 실기기(TestFlight) 체크리스트 — iPhone / iPad
**설치·기본**
- [ ] 설정 > 앱 정보 버전이 `1.0.0 (4)`로 TestFlight와 일치
- [ ] 홈 아이콘(`expo.icon` 리퀴드 글래스) 정상 렌더링, 라이트/다크/틴트 모드 아이콘
- [ ] 첫 실행 온보딩 → 닫은 뒤 알림 권한 팝업, 재실행 시 온보딩 안 뜸
**기능**
- [ ] 프리셋 추가 / 직접 추가 / 수정 / 삭제 / '오늘 교체 완료' / 임박순·카테고리별 전환
- [ ] 알림: 시점·시각 변경 후 약 1~2분 뒤로 설정해 실제 수신, 문구 언어 일치
- [ ] JSON 백업 복사 → 복원
**쿠팡 (ko)**
- [ ] 쿠팡 앱 설치/종료 상태 + iCloud 비공개 릴레이 ON에서 구매 버튼 → Safari 없이 쿠팡 앱 열림(앱 CLAUDE.md §8 상세 항목 포함)
- [ ] 미설치 기기 폴백(쿠팡 홈, 클립보드 복사) / 대가성 문구가 메인 푸터·품목 모달에 보임
- [ ] en/ja/zh로 바꾸면 구글 쇼핑이 열리고 대가성 문구·비공개 릴레이 팁 숨김
**위젯**
- [ ] 오늘의 리셋(small) / 관리 대시보드(small·medium) 추가·이름·설명이 기기 언어로 보임
- [ ] 위젯 체크 → 앱 종료 상태에서 반영 → 앱 실행 시 목록·알림 반영 (App Group 동작)
- [ ] 앱에서 언어 변경 시 위젯 문구 변경 / 자정 경과 후 D-Day·스트릭
**다국어·표시**
- [ ] 기기 언어 ko/en/ja/zh-Hans/그 외(→en): 앱 이름(리셋데이/ResetDay/リセットデイ/重置日)·화면·날짜
- [ ] 설정에서 언어 변경 즉시 반영
**광고**
- [ ] 목록 맨 아래 배너 1개 표시(실광고는 수시간~수일 지연 가능), ATT 팝업이 뜨지 않음, 광고 클릭 반복 금지
**iPad**
- [ ] 가로/세로, 분할 보기에서 레이아웃 정상(폭 600 이상 2열), 모달 pageSheet, 위젯 추가
**외부**
- [ ] 설정 > 약관 및 정책에서 두 문서 열림 / 개인정보 URL·지원 URL 접속 / VPN 켠 상태 안내
- [ ] `curl -s "https://yksoon.github.io/affiliate-config.json?t=$(date +%s)" | grep isEnabled` → true (2026-12-08 확인됨)
