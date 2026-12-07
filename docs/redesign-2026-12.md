# 리셋데이 UI/UX 개편 (2026-12-07)

같이돌봄 디자인 시스템의 **방식**(토큰 + 소수 공통 프리미티브 + 화면은 조립)을 리셋데이의 Liquid Glass 톤·브랜드색 위에 이식한다.

## 1. 비교 (같이돌봄 vs 리셋데이 개편 전)

| 영역 | 같이돌봄 | 리셋데이 개편 전 | 방침 |
| --- | --- | --- | --- |
| 토큰 | `colors/radius/space/touch/shadow` 28줄 | `theme.ts`에 색·spacing·radius·fontSize가 이미 있고 라이트/다크 지원. 타이포 스케일·touch 토큰·Strong 의미색 없음 | `type`·`touch`·`motion` 토큰, 의미색 Strong 추가 |
| 공통 컴포넌트 | Screen/Card/Button/Badge/IconButton/EmptyState 등 10여 개 | Glass 계열(GlassSurface·Chip·SheetModal·GlassToggle)만 있고 버튼·배지·입력창·빈 상태는 화면마다 인라인 | Button·Badge·IconButton·TextField·EmptyState·Toast·Typography·FadeIn 신설 |
| 정보 구조 | 탭 4개 + 바텀시트 | 단일 화면 + pageSheet 모달 (CLAUDE.md §2 규칙) | **유지** (이미 시트 중심 구조) |
| UX 상태 | 빈 상태 카드, 인라인 토스트, 인라인 오류(role=alert), reduce motion | 빈 상태는 있으나 토스트 없음, 입력 오류는 색만, 모션 없음 | 교체 완료 토스트, TextField 오류 alert, FadeIn(+reduce motion) |
| 접근성 | role/label/state 전면, 44/48 터치 | 대부분 있음. 진행 바 role·작은 글자 대비 부족(밝은 의미색 글자) | progressbar, Strong 글자색(AA), TextField accessibilityLabel |
| 카피 | 격려형, 비난 없음 | 이미 친근. 교체 후 피드백 문구 없음 | `home.replacedToast` 4개 언어 |

## 2. 팔레트 (리셋데이 고유, 아이콘 블루 `#3F86FF` 계열)

- 주색 `primary #2F7BF6` / `primaryPress #1F63D8` / `primarySoft`(12% 틴트) / `primaryStrong #1F5FD1`(Soft 위 글자)
- 보조(상태) 민트 `success #0FA874`, 앰버 `warning #F57F00`, 코랄레드 `danger #EE3F57` 각각 Soft 틴트 + Strong 글자색
- 중립: 화이트-실버 배경 `#FAFAFC→#F4F5F7`(네이티브 스플래시 색과 일치하므로 유지), 차콜 칩, `input` 옅은 필
- 다크: 같은 키를 `{light, dark}`로 유지 (`useAppTheme()`), Strong 색은 다크에서 밝은 톤

## 3. 변경 범위

- `src/constants/theme.ts`: `type`·`touch`·`motion` 토큰, `primaryPress/primaryStrong/*Strong`
- 신규: `Button`, `Badge`, `IconButton`, `TextField`, `EmptyState`, `Toast`, `Typography`(H1·H2·Body·Soft·Caption), `FadeIn`, `hooks/useReduceMotion`
- 2차 적용: `SettingsModal`(백업 복사·공유·붙여넣기·복원 `Button`, 가져오기 `TextField`+오류 alert), `SetupGuideModal`·`OnboardingModal`·`LegalDocumentModal` 하단 버튼을 `Button`으로
- 적용: 메인 화면(H1/H2/Caption, EmptyState, FadeIn, 교체 토스트), `ConsumableCard`(Badge·Button·progressbar·Strong 글자), `ItemFormModal`(TextField·Button)
- i18n: `home.replacedToast` (ko·en·ja·zh)
- 유지: 저장 형식·알림·위젯·AdMob 배치·Edge-to-Edge·단일 화면·`GlassSurface` 규칙, 기존 문자열 키

## 4. 남은 일 (후속)

- 남은 인라인 UI는 행 단위 토글·스테퍼류(설정 링크 행, `TimePicker` 스테퍼, `MiniCalendar` 날짜 셀, `CategorySectionHeader`, 아이콘 선택 칸)로 의도적으로 유지
- 햅틱(`expo-haptics`)은 네이티브 의존성 → 새 빌드가 필요해 이번에는 넣지 않음 (제안)
- 스켈레톤 로딩: 데이터가 로컬이라 하이드레이션 전 빈 화면 한 프레임뿐이라 보류
