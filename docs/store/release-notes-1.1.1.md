# 릴리즈 노트 — 1.1.1 (초안, 2026-12-16)

> 상태: 초안. ASC '이번 버전의 새로운 기능'과 Play '버전 정보'에 4개 언어로 붙여 넣는다. 제출은 QA PASS 후 사용자 승인 시에만.
> 원칙: 과장·순위 표현 없음, 타 앱 비교 없음, '로켓배송' 등 쇼핑 프로모션 문구 없음.
> 기능 설명은 1.1.1 실제 동작과 맞춘다. UMP 문구는 EEA·영국·스위스 기기에서만 나타난다.

## ko (ko-KR)

광고 동의 설정을 추가했어요.
- EEA·영국 이용자에게는 Google 광고 동의 화면을 보여 드려요. 설정 > 광고 개인정보 옵션에서 언제든 바꿀 수 있어요.
- 아이콘 접근성 이름을 4개 언어로 다듬었어요.
- 색상과 접근성을 개선했어요.

## en-US (English)

Added ad consent settings.
- Users in the EEA and UK will see a Google ad consent screen. You can change your choice anytime under Settings > Ad privacy options.
- Icon accessibility labels are now available in all four languages.
- Colors and accessibility have been improved.

## ja (日本語)

広告の同意設定を追加しました。
- EEA・英国のユーザーには Google の広告同意画面を表示します。設定 > 広告のプライバシー設定からいつでも変更できます。
- アイコンのアクセシビリティラベルを4言語で整えました。
- 色とアクセシビリティを改善しました。

## zh-Hans (简体中文)

新增广告同意设置。
- 欧洲经济区及英国用户会看到 Google 广告同意画面。可随时在 设置 > 广告隐私选项 中更改。
- 图标的无障碍标签现已支持四种语言。
- 改进了配色和无障碍体验。

---

## 메모 (DEV·사용자 확인)
- 설정 경로 이름(`설정 > 광고 개인정보 옵션` / `Settings > Ad privacy options` / `設定 > 広告のプライバシー設定` / `设置 > 广告隐私选项`)은 `t.settings.adPrivacyOptions` 4개 언어 값과 같아야 한다. 다르면 이 문서를 맞춘다.
- 구독 색 변경(DESIGN 작업)은 사용자에게 보이는 변화이므로 실제 반영되면 "색상 개선"에 포함된다.
- `store/ios/store.config.json`의 `releaseNotes`는 현재 1.1.0 문구다. 1.1.1 제출 때 이 초안으로 교체한다(1.1.0 심사 상태 확인 후).
