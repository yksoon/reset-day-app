# ResetDay iOS 출시 준비 (2026-12-08)

| 파일 | 내용 |
| --- | --- |
| `store.config.json` | EAS Metadata 원본 (ko / en-US / ja / zh-Hans, 카테고리). `eas.json` `submit.production.ios.metadataPath`로 연결 |
| `app-privacy.md` | App Privacy(영양성분표) 답변표 + 개인정보처리방침 대조 |
| `review-notes.md` | App Review 심사 메모 (영문 + 한글 요약) + 연령 등급 답변 |
| `screenshots-and-device-test.md` | 스크린샷 규격/촬영 목록, PrivacyInfo 점검, 인증서 백업, 실기기 체크리스트 |

## ASC 반영 상태 (`eas metadata:push`, ASC API 키 사용)
- 반영됨: 4개 언어 이름·부제·설명·키워드·프로모션 텍스트·새로운 기능·지원/마케팅/개인정보 URL, 카테고리(기본 UTILITIES / 보조 LIFESTYLE)
- 수동 입력 필요: 저작권(`2026 YKSoon`, EAS가 versionString 오류), 연령 등급 설문(신규 스키마 `socialMedia` 오류 — `review-notes.md`의 답변대로 웹에서), App Privacy, 스크린샷, 심사 연락처·메모, 가격/배포 국가, 빌드 선택
- 갱신: `npx eas-cli@latest metadata:push` (환경변수 `EXPO_ASC_API_KEY_PATH`/`EXPO_ASC_KEY_ID`/`EXPO_ASC_ISSUER_ID` 필요). 기존 앱 이름 중복 시 ASC가 거절할 수 있어 이름 충돌 확인 필요.
- 키워드 글자 수(쉼표 포함): ko 57 / en 92 / ja 56 / zh 43 (한도 100).
