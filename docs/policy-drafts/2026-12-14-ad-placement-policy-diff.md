# 개인정보처리방침·이용약관 변경 비교안 — 광고 위치 4곳 (2026-12-14)

> 상태: 초안. 원본(`docs/legal/`)은 이미 수정했다. 게시본(https://yksoon.github.io/privacy.html, terms.html)과 인앱 `legal.generated.ts` 반영은 `scripts/build-legal-docs.mjs` 실행 후 `reset-day-dev`가 `scripts/deploy-site.sh`로 해야 한다. Pages 저장소를 직접 고치지 않는다.
> 수집 데이터 항목과 AdMob SDK 설정은 바뀌지 않는다. 광고 노출 위치만 바뀐다.

## 1. 바뀌는 문구

| 파일 | 위치 | 변경 전 | 변경 후 |
| --- | --- | --- | --- |
| `privacy-policy.template.md` | 요약(5행) | 메인 목록 하단·소모품 추가 화면·설정 화면 | 소모품 목록 하단·구독 목록 하단·소모품·구독 추가 화면 하단·설정 화면 상단 |
| `privacy-policy.template.md` | 제4조 도입부(32행) | 메인 화면 목록 하단, 소모품 추가 화면 하단, 설정 화면 상단 | 소모품 목록 하단, 구독 목록 하단, 소모품·구독 추가 화면 하단, 설정 화면 상단 |
| `terms-of-service.template.md` | 제6조 1항(38행) | 메인 목록 하단, 소모품 추가 화면, 설정 화면 | 소모품 목록 하단, 구독 목록 하단, 소모품·구독 추가 화면 하단, 설정 화면 상단 |

## 2. 바뀌지 않는 것
- 수집 항목(광고 식별자·IP·기기 정보·광고 노출/클릭·진단 데이터), 비맞춤형 광고 설정, ATT 미요청, 보유 기간.
- 제2조 기기 내부 저장 목록(구독 정보는 이미 2026-12-14 구독 개정에 포함).
- 스토어 개인정보 라벨(App Privacy / 데이터 보안)은 변경하지 않는다.

## 3. 후속 작업
- [ ] `node scripts/build-legal-docs.mjs` 실행 (DOCS 담당 또는 DEV, 승인 후)
- [ ] `bash scripts/deploy-site.sh "docs: 광고 위치 4곳 반영 (개인정보처리방침·이용약관)"` (사용자 승인 후 `reset-day-dev`)
- [ ] `config.json`의 `effectiveDate`를 실제 출시일로 맞춘다 (현재 2026년 12월 14일 — 출시일 확정 후 수정)
- [ ] 1.1.0 심사 제출 시 게시된 privacy.html 문구와 일치하는지 확인
