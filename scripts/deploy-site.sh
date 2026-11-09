#!/usr/bin/env bash
# GitHub Pages(yksoon.github.io) 배포 — 리셋데이 공개 파일 5개를 Pages 저장소 루트에 올린다.
#
#   index.html · privacy.html · terms.html  ← docs/*.html (scripts/build-legal-docs.mjs 생성물)
#   app-ads.txt                             ← docs/app-ads.txt
#   affiliate-config.json                   ← docs/affiliate-config.sample.json (앱 원격 제휴 설정)
#
# 사용: bash scripts/deploy-site.sh ["커밋 메시지"]
#   PAGES_DIR 환경변수로 로컬 클론 위치를 바꿀 수 있다 (기본: ../yksoon.github.io).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="yksoon/yksoon.github.io"
PAGES_DIR="${PAGES_DIR:-$ROOT/../yksoon.github.io}"
MESSAGE="${1:-chore: 리셋데이 공개 파일 갱신}"

node "$ROOT/scripts/build-legal-docs.mjs"
# JSON이 깨진 채 배포되면 앱이 로컬 폴백으로 돌아가므로 먼저 검증한다
node -e 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))' "$ROOT/docs/affiliate-config.sample.json"

if [ ! -d "$PAGES_DIR/.git" ]; then
  gh repo clone "$REPO" "$PAGES_DIR"
fi
git -C "$PAGES_DIR" pull --ff-only --quiet || true

cp "$ROOT/docs/index.html" "$ROOT/docs/privacy.html" "$ROOT/docs/terms.html" "$ROOT/docs/app-ads.txt" "$PAGES_DIR/"
cp "$ROOT/docs/affiliate-config.sample.json" "$PAGES_DIR/affiliate-config.json"
touch "$PAGES_DIR/.nojekyll" # Jekyll 처리 없이 파일을 그대로 서빙

git -C "$PAGES_DIR" add -A
if git -C "$PAGES_DIR" diff --cached --quiet; then
  echo "변경 없음 — 배포 생략"
  exit 0
fi
git -C "$PAGES_DIR" commit --quiet -m "$MESSAGE"
git -C "$PAGES_DIR" push --quiet origin HEAD
echo "✓ https://yksoon.github.io/ 배포 (반영까지 1~2분, CDN 캐시 최대 10분)"
