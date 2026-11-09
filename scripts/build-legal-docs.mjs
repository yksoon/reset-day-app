#!/usr/bin/env node
/**
 * 법적 문서 빌드 — 원본 한 곳에서 4가지 결과물을 만든다.
 *
 *   원본: docs/legal/config.json + docs/legal/*.template.md
 *   결과: docs/privacy-policy.md, docs/terms-of-service.md   (공개 Gist에 올리는 Markdown)
 *         docs/privacy.html, docs/terms.html                  (GitHub Pages 등 정적 호스팅용 단일 HTML)
 *         src/constants/legal.generated.ts                    (앱 설정 > 인앱 모달)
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

function toHtml(doc, other) {
  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(doc.title)} · 리셋데이</title>
    <meta name="description" content="${escapeHtml(config.appName)} ${escapeHtml(doc.title)}" />
    <style>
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
    </style>
  </head>
  <body>
    <main>
      <article>
      <p class="eyebrow">${escapeHtml(config.appName)}</p>
      <h1>${escapeHtml(doc.title)}</h1>
      <p class="meta">시행일 ${escapeHtml(config.effectiveDate)}</p>
      ${blocksToHtml(doc.blocks)}
      </article>
      <footer><a href="${other.html.replace('docs/', '')}">${escapeHtml(other.title)} 보기</a> · 문의 <a href="mailto:${escapeHtml(config.contactEmail)}">${escapeHtml(config.contactEmail)}</a></footer>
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

export const LEGAL_EFFECTIVE_DATE = ${JSON.stringify(config.effectiveDate)};

export const LEGAL_DOCUMENTS: Record<LegalDocumentId, LegalDocument> = ${JSON.stringify(documents, null, 2)};
`;
writeFileSync(join(ROOT, 'src/constants/legal.generated.ts'), ts);

console.log(`✓ ${built.map((doc) => doc.title).join(', ')} 빌드 완료`);
