#!/usr/bin/env node
/**
 * 법적 문서 빌드 — 원본 한 곳에서 4가지 결과물을 만든다.
 *
 *   원본: docs/legal/config.json + docs/legal/*.template.md
 *   결과: docs/privacy-policy.md, docs/terms-of-service.md   (저장소 내 열람용 Markdown)
 *         docs/index.html, docs/privacy.html, docs/terms.html (GitHub Pages yksoon.github.io 배포용)
 *         src/constants/legal.generated.ts                    (앱 설정 > 인앱 모달)
 *
 * 배포: scripts/deploy-site.sh (HTML + app-ads.txt + affiliate-config.json → yksoon.github.io)
 *
 * 사용: node scripts/build-legal-docs.mjs
 * 지원 문법: # / ## / ### 제목, 문단, "- " 목록, "> " 안내 박스, **굵게**, [텍스트](URL)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(ROOT, 'docs/legal/config.json'), 'utf8'));

const DOCS = [
  {
    id: 'privacy',
    template: 'docs/legal/privacy-policy.template.md',
    md: 'docs/privacy-policy.md',
    html: 'docs/privacy.html',
    publicUrl: config.privacyUrl ?? '',
  },
  {
    id: 'terms',
    template: 'docs/legal/terms-of-service.template.md',
    md: 'docs/terms-of-service.md',
    html: 'docs/terms.html',
    publicUrl: config.termsUrl ?? '',
  },
];

const PLACEHOLDERS = {
  APP_NAME: config.appName,
  DEVELOPER: config.developer,
  CONTACT_EMAIL: config.contactEmail,
  EFFECTIVE_DATE: config.effectiveDate,
};

function fill(text) {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (!(key in PLACEHOLDERS)) throw new Error(`알 수 없는 자리표시자: ${match}`);
    return PLACEHOLDERS[key];
  });
}

/** **굵게**, [텍스트](URL) → 인라인 조각 */
function parseInlines(text) {
  const inlines = [];
  const pattern = /\*\*(.+?)\*\*|\[(.+?)\]\((.+?)\)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) inlines.push({ text: text.slice(last, match.index) });
    if (match[1] !== undefined) inlines.push({ text: match[1], bold: true });
    else inlines.push({ text: match[2], url: match[3] });
    last = match.index + match[0].length;
  }
  if (last < text.length) inlines.push({ text: text.slice(last) });
  return inlines;
}

function parse(markdown) {
  let title = '';
  const blocks = [];
  let paragraph = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', inlines: parseInlines(paragraph.join(' ')) });
    paragraph = [];
  };
  for (const raw of markdown.split('\n')) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    let match;
    if ((match = /^# (.+)$/.exec(line))) {
      flush();
      title = match[1];
    } else if ((match = /^(##|###) (.+)$/.exec(line))) {
      flush();
      blocks.push({ type: 'heading', level: match[1].length, text: match[2] });
    } else if ((match = /^- (.+)$/.exec(line))) {
      flush();
      blocks.push({ type: 'bullet', inlines: parseInlines(match[1]) });
    } else if ((match = /^> (.+)$/.exec(line))) {
      flush();
      blocks.push({ type: 'note', inlines: parseInlines(match[1]) });
    } else {
      paragraph.push(line);
    }
  }
  flush();
  if (!title) throw new Error('문서 제목(# ...)이 없습니다');
  return { title, blocks };
}

// ── HTML ─────────────────────────────────────────────

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const inlinesToHtml = (inlines) =>
  inlines
    .map(({ text, bold, url }) => {
      const safe = escapeHtml(text);
      if (url) return `<a href="${escapeHtml(url)}" rel="noopener">${safe}</a>`;
      return bold ? `<strong>${safe}</strong>` : safe;
    })
    .join('');

function blocksToHtml(blocks) {
  const out = [];
  let inList = false;
  for (const block of blocks) {
    if (block.type !== 'bullet' && inList) {
      out.push('</ul>');
      inList = false;
    }
    if (block.type === 'heading') out.push(`<h${block.level}>${escapeHtml(block.text)}</h${block.level}>`);
    else if (block.type === 'paragraph') out.push(`<p>${inlinesToHtml(block.inlines)}</p>`);
    else if (block.type === 'note') out.push(`<aside class="note">${inlinesToHtml(block.inlines)}</aside>`);
    else {
      if (!inList) out.push('<ul>');
      inList = true;
      out.push(`<li>${inlinesToHtml(block.inlines)}</li>`);
    }
  }
  if (inList) out.push('</ul>');
  return out.join('\n      ');
}

const PAGE_CSS = `
      :root {
        --bg: #f4f5f7;
        --surface: rgba(255, 255, 255, 0.86);
        --border: rgba(17, 24, 39, 0.08);
        --text: #111827;
        --text-2: #4b5563;
        --text-3: #8e8e93;
        --primary: #2f7bf6;
        --note: rgba(47, 123, 246, 0.08);
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --bg: #0c0d10;
          --surface: rgba(28, 28, 30, 0.9);
          --border: rgba(255, 255, 255, 0.08);
          --text: #f5f5f7;
          --text-2: #aeaeb2;
          --text-3: #8e8e93;
          --primary: #4c93ff;
          --note: rgba(76, 147, 255, 0.14);
        }
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        background: var(--bg);
        color: var(--text);
        font: 16px/1.7 -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Pretendard', 'Noto Sans KR', system-ui, sans-serif;
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      main {
        max-width: 760px;
        margin: 0 auto;
        padding: 40px 16px 64px;
      }
      article {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 24px;
        padding: 32px 24px;
      }
      .eyebrow { margin: 0; color: var(--text-3); font-size: 14px; font-weight: 600; }
      h1 { margin: 4px 0 4px; font-size: 28px; line-height: 1.3; }
      .meta { margin: 0 0 24px; color: var(--text-3); font-size: 14px; }
      h2 { margin: 32px 0 8px; font-size: 19px; }
      h3 { margin: 20px 0 6px; font-size: 16px; }
      p, li { color: var(--text-2); }
      p { margin: 8px 0; }
      ul { margin: 8px 0; padding-left: 20px; }
      li { margin: 4px 0; }
      strong { color: var(--text); }
      a { color: var(--primary); }
      .note {
        margin: 16px 0;
        padding: 14px 16px;
        border-radius: 14px;
        background: var(--note);
        color: var(--text);
        font-size: 15px;
      }
      footer { margin-top: 24px; text-align: center; color: var(--text-3); font-size: 14px; }
      .hero { text-align: center; padding: 16px 0 8px; }
      .app-icon {
        width: 88px; height: 88px; margin: 0 auto 16px; border-radius: 22px;
        display: grid; place-items: center; font-size: 44px;
        background: linear-gradient(135deg, #3f86ff, #4fd1c5); color: #fff;
      }
      .hero h1 { font-size: 30px; }
      .stores { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin: 20px 0 0; }
      .stores a {
        display: inline-flex; align-items: center; gap: 10px; padding: 10px 18px; border-radius: 14px;
        background: var(--text); color: var(--bg); text-decoration: none; font-weight: 600; line-height: 1.2; text-align: left;
      }
      .stores a small { display: block; font-size: 11px; font-weight: 500; opacity: 0.8; }
      .stores a svg { width: 22px; height: 22px; fill: currentColor; flex: none; }
      .stores a.first { order: -1; }
      .tagline { margin: 4px 0 0; color: var(--text-2); }
      .features { list-style: none; padding: 0; margin: 24px 0 0; display: grid; gap: 12px; }
      .features li {
        margin: 0; padding: 14px 16px; border-radius: 14px;
        background: var(--note); color: var(--text);
      }
      .features li span { display: block; color: var(--text-2); font-size: 14px; }
      .links { display: grid; gap: 10px; margin-top: 24px; }
      .links a {
        display: block; padding: 14px 16px; border-radius: 14px; text-decoration: none;
        border: 1px solid var(--border); color: var(--text); font-weight: 600;
      }
      .links a::after { content: '›'; float: right; color: var(--text-3); }
`;

const head = (title, description) => `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <style>${PAGE_CSS}    </style>
  </head>`;

const siteFooter = (links) =>
  `<footer>${links.join(' · ')} · 문의 <a href="mailto:${escapeHtml(config.contactEmail)}">${escapeHtml(config.contactEmail)}</a></footer>`;

function toHtml(doc, other) {
  return `${head(`${doc.title} · 리셋데이`, `${config.appName} ${doc.title}`)}
  <body>
    <main>
      <article>
      <p class="eyebrow">${escapeHtml(config.appName)}</p>
      <h1>${escapeHtml(doc.title)}</h1>
      <p class="meta">시행일 ${escapeHtml(config.effectiveDate)}</p>
      ${blocksToHtml(doc.blocks)}
      </article>
      ${siteFooter(['<a href="./">리셋데이 홈</a>', `<a href="${other.html.replace('docs/', '')}">${escapeHtml(other.title)}</a>`])}
    </main>
  </body>
</html>
`;
}

/** 스토어 '개발자 웹사이트 / 지원 URL'용 랜딩 페이지 */
function toIndexHtml() {
  const features = [
    ['🗓️ 교체 주기 D-Day', '칫솔·필터·와이퍼 등 소모품의 다음 교체일을 자동으로 계산해요.'],
    ['🔔 로컬 알림', '교체일 전후로 기기 안에서 직접 알림을 보내요. 서버를 거치지 않아요.'],
    ['🔒 내 기기에만 저장', '회원가입이 없고, 입력한 데이터는 외부로 전송되지 않아요.'],
    ['🛒 원터치 구매 연결', '교체할 때가 되면 바로 쿠팡에서 새 소모품을 찾아볼 수 있어요.'],
  ];
  return `${head('리셋데이 (ResetDay) — 소모품 교체 주기 알림', '잊기 쉬운 생활 소모품의 교체 주기를 관리하고 교체일에 알려 주는 앱')}
  <body>
    <main>
      <article>
      <section class="hero">
        <div class="app-icon" aria-hidden="true">↻</div>
        <p class="eyebrow">생활 소모품 교체 주기 &amp; 디데이 알림</p>
        <h1>리셋데이 (ResetDay)</h1>
        <p class="tagline">칫솔, 샤워기 필터, 정수기 필터, 에어컨 필터, 자동차 와이퍼…<br />잊기 쉬운 교체 시기를 대신 기억해 드려요.</p>
        <div class="stores">
          <a id="store-ios" href="https://apps.apple.com/app/id6842860281" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-1-2.5-3.9zM14.2 5.8c.6-.8 1.1-1.9.9-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-.9 2.9 1 .1 2.1-.5 2.7-1.3z"/></svg>
            <span><small>Download on the</small>App Store</span>
          </a>
          <a id="store-android" href="https://play.google.com/store/apps/details?id=com.yksoon.resetday" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5v17c0 .5.5.8.9.5l14-8.5c.4-.2.4-.8 0-1l-14-8.5C5.5 2.7 5 3 5 3.5z"/></svg>
            <span><small>GET IT ON</small>Google Play</span>
          </a>
        </div>
        <script>
          (function () {
            var ua = navigator.userAgent || '';
            var id = /Android/i.test(ua) ? 'store-android'
              : (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) ? 'store-ios' : '';
            var el = id && document.getElementById(id);
            if (el) el.className = 'first';
          })();
        </script>
      </section>
      <ul class="features">
        ${features.map(([title, desc]) => `<li>${title}<span>${desc}</span></li>`).join('\n        ')}
      </ul>
      <nav class="links" aria-label="약관 및 정책">
        <a href="privacy.html">개인정보처리방침</a>
        <a href="terms.html">서비스 이용약관</a>
        <a href="mailto:${escapeHtml(config.contactEmail)}">고객 지원 · 문의하기</a>
      </nav>
      <p class="meta" style="margin-top:24px">제공되는 구매 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>
      </article>
      <footer>© 2026 ${escapeHtml(config.developer)}</footer>
    </main>
  </body>
</html>
`;
}

// ── 빌드 ─────────────────────────────────────────────

const GENERATED_NOTE = '<!-- 자동 생성 파일입니다. 수정은 docs/legal/ 원본에서 하고 `node scripts/build-legal-docs.mjs`를 실행하세요. -->';

const built = DOCS.map((spec) => {
  const markdown = fill(readFileSync(join(ROOT, spec.template), 'utf8'));
  return { ...spec, markdown, ...parse(markdown) };
});

for (const doc of built) {
  const other = built.find((candidate) => candidate.id !== doc.id);
  writeFileSync(join(ROOT, doc.md), `${GENERATED_NOTE}\n\n${doc.markdown.trimEnd()}\n`);
  writeFileSync(join(ROOT, doc.html), toHtml(doc, other));
}
writeFileSync(join(ROOT, 'docs/index.html'), toIndexHtml());

const documents = Object.fromEntries(
  built.map((doc) => [
    doc.id,
    {
      id: doc.id,
      title: doc.title,
      effectiveDate: config.effectiveDate,
      publicUrl: doc.publicUrl,
      blocks: doc.blocks,
    },
  ]),
);

const ts = `// 자동 생성 파일 — 직접 수정하지 마세요.
// 원본: docs/legal/config.json + docs/legal/*.template.md → \`node scripts/build-legal-docs.mjs\`
import type { LegalDocument, LegalDocumentId } from '@/types/legal';

/** 개인정보 보호책임자·문의 이메일 (docs/legal/config.json \`contactEmail\`) */
export const LEGAL_CONTACT_EMAIL = ${JSON.stringify(config.contactEmail)};

/** 개발자 웹사이트 (GitHub Pages) */
export const LEGAL_SITE_URL = ${JSON.stringify(config.siteUrl ?? '')};

export const LEGAL_EFFECTIVE_DATE = ${JSON.stringify(config.effectiveDate)};

export const LEGAL_DOCUMENTS: Record<LegalDocumentId, LegalDocument> = ${JSON.stringify(documents, null, 2)};
`;
writeFileSync(join(ROOT, 'src/constants/legal.generated.ts'), ts);

console.log(`✓ ${built.map((doc) => doc.title).join(', ')} 빌드 완료`);
