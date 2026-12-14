# 1.1.0 스토어 문구 초안 — 구독 관리 · 탭 구조 (2026-12-14)

> 상태: 초안. 실제 반영은 `store/ios/store.config.json`(EAS Metadata)과 Google Play 콘솔 수동 입력. 제출·빌드는 QA PASS 후 사용자 승인 시에만.
> 출시 경로: 1.1.0 스토어 제출 (OTA 아님). 1.0.3(빌드 8)은 TestFlight 테스트용으로만 남고 심사 제출하지 않는다. 아래 문구는 `store/ios/store.config.json`에 같은 의미로 반영했다.
> 탭 구조: 하단 Native Tabs 3탭 = 소모품 · 구독 · 설정 (ko 소모품 / en Consumables / ja 消耗品 / zh-Hans 耗材 — 앱 i18n 확정 시 맞출 것).

## 원칙
- 서비스명은 일반 텍스트로만 쓴다 (OTT·음악·클라우드 등 범주). 공식 로고·상표 이미지 사용 금지.
- '로켓배송' 등 쿠팡 관련 문구는 스토어·스크린샷 카피에 넣지 않는다.
- 타 앱 비교·순위·최고 표현 금지.

## 1. 이번 버전의 새로운 기능 (releaseNotes, 4개 언어)

**ko**
구독 관리 기능이 추가되고, 화면이 하단 탭으로 나뉘었어요.
- 하단 탭: 소모품 · 구독 · 설정
- 월·연 구독의 다음 결제일과 금액을 한곳에서 관리
- 갱신일과 무료 체험 종료 1일 전에 알림
- 월 구독료 합계를 참고용으로 확인 (연 결제는 월 환산)
- 구독 항목에서 관리·해지 페이지를 바로 열 수 있어요
- 설정(테마·언어·알림·백업)은 설정 탭에서 모아 볼 수 있어요

**en-US**
Subscription tracking is here, and the app now uses tabs.
- Bottom tabs: Consumables · Subscriptions · Settings
- Keep monthly and yearly subscriptions in one place: next billing date and amount
- Reminders before renewals and one day before a free trial ends
- See your monthly subscription total for reference (yearly plans shown as monthly equivalents)
- Open the subscription management page directly from each item
- Theme, language, notifications and backup are gathered in the Settings tab

**ja**
サブスクリプション管理機能を追加し、画面を下部タブに分けました。
- 下部タブ：消耗品・サブスク・設定
- 月額・年額サブスクの次回支払日と金額を一箇所で管理
- 更新日と無料体験終了の1日前にお知らせ
- 月額の合計を参考表示（年払いは月額換算）
- 各項目から管理・解約ページをすぐ開けます
- テーマ・言語・通知・バックアップは設定タブにまとめました

**zh-Hans**
新增订阅管理功能，页面也改为底部标签栏。
- 底部标签：耗材 · 订阅 · 设置
- 在一处管理月付与年付订阅的下次扣费日和金额
- 续订日及免费试用结束前 1 天提醒
- 仅供参考的每月订阅费合计（年付按月换算）
- 可从各项目直接打开管理/取消页面
- 主题、语言、通知和备份集中在设置标签

## 2. 프로모션 텍스트 (promoText, 170자 이내)

| 언어 | 문구 |
| --- | --- |
| ko | 칫솔·필터 교체일부터 구독 갱신일까지 D-Day로 확인하고 알림으로 놓치지 마세요. 로그인 없이 기기 안에서 바로 시작! |
| en-US | From toothbrushes to water filters and subscription renewals, see every date as a D-Day countdown. No sign-up needed! |
| ja | 歯ブラシから浄水器フィルター、サブスクの更新日まで、D-Dayで確認して通知でお知らせ。登録不要ですぐ使えます。 |
| zh-Hans | 从牙刷到净水器滤芯、订阅续费日，用 D-Day 倒计时查看日期，并通过通知提醒。无需注册,即刻上手。 |

## 3. 소개글 추가 블록 (description에 삽입, 4개 언어)
- 위치: 각 언어 설명의 "개인정보는 기기 안에서만" 블록 바로 위.
- 본문은 `store/ios/store.config.json`의 `description`을 기준으로 한다 (ko '■ 구독 관리', en 'SUBSCRIPTION TRACKING', ja '■ サブスクリプションの管理', zh '■ 订阅管理').
- 공통 취지: 월·연 구독 다음 결제일·금액·체험 종료일 관리 / 갱신·체험 종료 1일 전 알림 / 월 구독료 합계는 참고용 / 결제·해지는 스토어 설정에서, 앱은 결제 정보를 받지 않음.

## 4. 키워드 (100바이트 이하 — 검수 결과)
| 언어 | 바이트 | 비고 |
| --- | --- | --- |
| ko | 약 97 | 기존 값이 한도를 넘어 있었음. `엔진오일`·`리마인더`·`생활관리`·`체크리스트`를 빼고 `구독` 추가 |
| en-US | 약 95 | `checklist` → `subscription` |
| ja | 약 94 | 기존 값 120바이트 이상 → `交換`·`リマインダー`·`オイル`·`ウィジェット`·`日用品` 제거, `サブスク` 추가 |
| zh-Hans | 약 95 | `日用品`·`清单` → `订阅` |

> 키워드 바이트는 UTF-8 기준 수기 산정이다. 제출 전 `store/ios/README.md`의 방법으로 다시 확인한다.

## 5. 스크린샷 카피 (1.1.0 신규 장면 3종, 캡션 — 로고 없음)
- 1.1.0 스크린샷은 하단 탭 바(소모품·구독·설정)가 보이는 화면으로 새로 찍고, 탭 3개를 모두 보여준다. 로켓배송 문구는 넣지 않는다.

| 장면 | ko | en-US | ja | zh-Hans |
| --- | --- | --- | --- | --- |
| 구독 등록 | 다음 결제일만 입력하면 끝 | Just enter the next billing date | 次回支払日を入れるだけ | 只需填写下次扣费日 |
| 갱신 D-Day | 구독 갱신일도 D-Day로 | Renewal dates as D-Day too | 更新日もD-Dayで | 续订日也用 D-Day 显示 |
| 월 구독료 합계 | 월 구독료 합계, 참고용으로 | Monthly total, for reference | 月額合計は参考表示 | 每月订阅费合计，仅供参考 |

- 스크린샷 이미지는 `store/ios/screenshots/`(기존 IMG_724x) 구성을 따르며 로고·상표 이미지·로켓배송 문구를 넣지 않는다. 기존 Duo 세트 규칙과 충돌 시 DESIGN 결과를 우선한다.

## 6. EAS Update 메시지 (참고)
- 1.1.0은 스토어 제출 경로라 OTA에 쓰지 않는다. 쓰게 될 경우 한 줄 요약: `소모품·구독·설정 탭 구조 및 구독 관리 추가 (다음 결제일·금액·갱신 알림, 월 구독료 합계)`

## 7. 변경 없음 확인
- 앱 이름·부제(subtitle)·카테고리·지원/마케팅/개인정보 URL 변경 없음.
- App Privacy / 데이터 보안 라벨 변경 없음 (구독 정보는 기기 내부 저장, 수집 아님).
- 개인정보처리방침 갱신 필요 → 초안 `docs/policy-drafts/2026-12-14-subscription-policy-diff.md` 참고.
