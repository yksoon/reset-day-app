#!/usr/bin/env node
/**
 * 위젯 목업 렌더링 (설계 시안용 정적 이미지) → docs/widgets/widget-mockup.png
 * 왼쪽: iPhone 다크 그린 홈 화면 (2x2 오늘의 리셋 · 2x4 대시보드)
 * 오른쪽: Galaxy 홈 화면 (4x2 하루를 리셋하다 · 2x2 오늘의 달성)
 * sharp는 프로젝트 의존성이 아니다 — 임시 폴더에 설치하고 이 파일을 복사해 실행한다:
 *   mkdir -p /tmp/mockup && cp docs/widgets/render-mockup.mjs /tmp/mockup/ && (cd /tmp/mockup && npm i sharp)
 *   node /tmp/mockup/render-mockup.mjs "$PWD/docs/widgets/widget-mockup.png"
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const OUT = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), 'widget-mockup.png');
const W = 1600;
const H = 1060;
const FONT = "'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

const ring = (cx, cy, r, sw, p, color = 'url(#ringGrad)') => {
  const c = 2 * Math.PI * r;
  return `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="${sw}"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"
          stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`;
};

const t = (x, y, s, text, { w = 600, c = '#FFFFFF', o = 1, a = 'start', ls = 0 } = {}) =>
  `<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" fill="${c}" fill-opacity="${o}" text-anchor="${a}" letter-spacing="${ls}">${text}</text>`;

const glass = (x, y, w, h, r = 14, o = 0.12) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#FFFFFF" fill-opacity="${o}" stroke="#FFFFFF" stroke-opacity="0.14"/>`;

const check = (cx, cy, r, done) =>
  done
    ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#34D399"/>
       <path d="M ${cx - r * 0.45} ${cy} l ${r * 0.32} ${r * 0.32} l ${r * 0.58} -${r * 0.62}" fill="none" stroke="#06281C" stroke-width="${r * 0.32}" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${r - 1}" fill="none" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="2"/>`;

const flame = (x, y, s) => `
  <g transform="translate(${x} ${y}) scale(${s / 24})">
    <path d="M12 2c1 3.5-1.5 5-1.5 7.5 0 1.4 1 2.5 2.3 2.5 1.5 0 2.4-1.2 2.2-2.9C17.6 11 19 13.4 19 15.7 19 19.7 15.9 22 12 22s-7-2.3-7-6.3C5 10.9 9.4 8.6 12 2z" fill="url(#flameGrad)"/>
    <path d="M12 13c.5 1.6-.8 2.4-.8 3.6 0 .9.6 1.6 1.4 1.6 1.4 0 2.1-1.3 1.6-3 1 .7 1.4 1.7 1.4 2.6 0 1.9-1.6 3.2-3.6 3.2S8.4 19.7 8.4 17.8C8.4 15.5 10.6 14.6 12 13z" fill="#FFE08A"/>
  </g>`;

const appIcons = (x0, y0, cols, rows, size, gapX, gapY, colors, labels, radius) => {
  let s = '';
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = x0 + c * (size + gapX);
      const y = y0 + r * (size + gapY);
      s += `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${radius}" fill="${colors[i % colors.length]}"/>`;
      s += t(x + size / 2, y + size + 17, 12, labels[i % labels.length], { w: 500, a: 'middle', o: 0.9 });
      i++;
    }
  }
  return s;
};

// ── iPhone ───────────────────────────────────────────────
const IP = { x: 150, y: 70, w: 470, h: 940 };
const ipS = { x: IP.x + 16, y: IP.y + 16, w: IP.w - 32, h: IP.h - 32 };
const iSmall = 182;
const iGap = 22;
const ix = ipS.x + 26;
const iy = ipS.y + 96;

const iphone = `
  <rect x="${IP.x}" y="${IP.y}" width="${IP.w}" height="${IP.h}" rx="68" fill="#1B1D21"/>
  <rect x="${IP.x + 4}" y="${IP.y + 4}" width="${IP.w - 8}" height="${IP.h - 8}" rx="64" fill="#2A2D33"/>
  <rect x="${ipS.x}" y="${ipS.y}" width="${ipS.w}" height="${ipS.h}" rx="54" fill="url(#iosWall)"/>
  <rect x="${ipS.x + ipS.w / 2 - 62}" y="${ipS.y + 14}" width="124" height="36" rx="18" fill="#000"/>
  ${t(ipS.x + 44, ipS.y + 40, 17, '9:41', { w: 700 })}
  <g transform="translate(${ipS.x + ipS.w - 92} ${ipS.y + 27})" fill="#FFF">
    <rect x="0" y="6" width="3" height="6" rx="1"/><rect x="5" y="4" width="3" height="8" rx="1"/><rect x="10" y="2" width="3" height="10" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/>
    <rect x="44" y="0" width="24" height="12" rx="3.5" fill="none" stroke="#FFF" stroke-opacity="0.5"/><rect x="46" y="2" width="17" height="8" rx="2"/>
  </g>

  <!-- 2x2 오늘의 리셋 -->
  <rect x="${ix}" y="${iy}" width="${iSmall}" height="${iSmall}" rx="26" fill="url(#widgetGreen)"/>
  ${t(ix + 16, iy + 30, 14, '오늘의 리셋', { w: 800 })}
  ${t(ix + iSmall - 14, iy + 30, 12, '14:18:32', { w: 600, a: 'end', o: 0.6 })}
  ${glass(ix + 10, iy + 44, iSmall - 20, 38, 12)}
  ${check(ix + 30, iy + 63, 10, true)}
  ${t(ix + 48, iy + 68, 13, '칫솔', { w: 600, o: 0.55 })}
  ${t(ix + iSmall - 20, iy + 68, 11, '완료', { w: 800, a: 'end', c: '#34D399' })}
  ${glass(ix + 10, iy + 88, iSmall - 20, 38, 12)}
  ${check(ix + 30, iy + 107, 10, false)}
  ${t(ix + 48, iy + 112, 13, '샤워기 필터', { w: 600 })}
  ${t(ix + iSmall - 20, iy + 112, 11, 'D-Day', { w: 800, a: 'end', c: '#FDBA74' })}
  ${glass(ix + 10, iy + 132, iSmall - 20, 38, 12)}
  ${check(ix + 30, iy + 151, 10, false)}
  ${t(ix + 48, iy + 156, 13, '주방 수세미', { w: 600 })}
  ${t(ix + iSmall - 20, iy + 156, 11, '+2일', { w: 800, a: 'end', c: '#FCA5A5' })}

  <!-- 2x2 옆 앱 아이콘 4개 -->
  ${appIcons(ix + iSmall + iGap + 12, iy + 6, 2, 2, 62, 34, 38, ['#34C759', '#0A84FF', '#FF9F0A', '#5E5CE6'], ['메시지', '날씨', '사진', '캘린더'], 15)}

  <!-- 2x4 대시보드 -->
  <rect x="${ix}" y="${iy + iSmall + iGap + 18}" width="${ipS.w - 52}" height="${iSmall}" rx="26" fill="url(#widgetGreen)"/>
  <g transform="translate(${ix} ${iy + iSmall + iGap + 18})">
    ${ring(84, 91, 56, 14, 0.86)}
    ${t(84, 98, 26, '86%', { w: 800, a: 'middle' })}
    ${t(84, 118, 11, '관리 양호', { w: 500, a: 'middle', o: 0.6 })}
    ${flame(166, 22, 22)}
    ${t(194, 39, 15, '12일 연속 지연 0', { w: 800, c: '#FDBA74' })}
    ${['월', '화', '수', '목', '금', '토', '일']
      .map((d, i) => {
        const cx = 176 + i * 30;
        const done = i < 6;
        return `<circle cx="${cx}" cy="64" r="10" fill="${done ? '#FB923C' : '#FFFFFF'}" fill-opacity="${done ? 1 : 0.16}"/>
          ${done ? `<path d="M ${cx - 4} 64 l 3 3 l 5 -6" fill="none" stroke="#3B1600" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
          ${t(cx, 89, 10, d, { w: 500, a: 'middle', o: 0.55 })}`;
      })
      .join('')}
    ${glass(164, 102, 208, 64, 14)}
    ${t(178, 126, 13, '정수기 필터', { w: 600 })}
    ${t(358, 126, 12, 'D-3', { w: 800, a: 'end', c: '#FDBA74' })}
    ${t(178, 152, 13, '에어컨 필터', { w: 600 })}
    ${t(358, 152, 12, 'D-12', { w: 800, a: 'end', o: 0.75 })}
  </g>
  ${t(ix + (ipS.w - 52) / 2, iy + iSmall * 2 + iGap + 44, 12, '리셋데이', { w: 600, a: 'middle', o: 0.85 })}

  <!-- 아이콘 그리드 -->
  ${appIcons(ix + 6, iy + iSmall * 2 + iGap + 78, 4, 2, 62, 34, 38, ['#30B0C7', '#FF375F', '#64D2FF', '#FFD60A', '#AC8E68', '#32D74B', '#BF5AF2', '#FF6961'], ['지도', '음악', '파일', '메모', '지갑', '건강', '팟캐스트', '시계'], 15)}

  <!-- 독 -->
  <rect x="${ipS.x + 14}" y="${ipS.y + ipS.h - 118}" width="${ipS.w - 28}" height="94" rx="34" fill="#FFFFFF" fill-opacity="0.16"/>
  ${[0, 1, 2, 3]
    .map((i) => `<rect x="${ipS.x + 40 + i * 96}" y="${ipS.y + ipS.h - 102}" width="62" height="62" rx="15" fill="${['#34C759', '#0A84FF', '#8E8E93', '#FF9F0A'][i]}"/>`)
    .join('')}
  <rect x="${ipS.x + ipS.w / 2 - 70}" y="${ipS.y + ipS.h - 14}" width="140" height="5" rx="2.5" fill="#FFF" fill-opacity="0.8"/>
`;

// ── Galaxy ───────────────────────────────────────────────
const GX = { x: 980, y: 70, w: 470, h: 940 };
const gS = { x: GX.x + 14, y: GX.y + 14, w: GX.w - 28, h: GX.h - 28 };
const gx = gS.x + 20;
const gy = gS.y + 160;
const gW = gS.w - 40;
const gH = 200;

const ctrlBtn = (x, y, label, icon, hi) => `
  <rect x="${x}" y="${y}" width="112" height="44" rx="22" fill="${hi ? '#22C55E' : '#FFFFFF'}" fill-opacity="${hi ? 1 : 0.16}"/>
  ${t(x + 56, y + 29, 20, icon, { w: 800, a: 'middle', c: hi ? '#052E16' : '#FFFFFF' })}
  ${t(x + 56, y + 62, 11, label, { w: 500, a: 'middle', o: 0.6 })}`;

const galaxy = `
  <rect x="${GX.x}" y="${GX.y}" width="${GX.w}" height="${GX.h}" rx="50" fill="#1D1F24"/>
  <rect x="${gS.x}" y="${gS.y}" width="${gS.w}" height="${gS.h}" rx="40" fill="url(#galaxyWall)"/>
  <circle cx="${gS.x + gS.w / 2}" cy="${gS.y + 24}" r="9" fill="#000"/>
  ${t(gS.x + 28, gS.y + 32, 15, '9:41', { w: 600 })}
  ${t(gS.x + gS.w - 28, gS.y + 32, 13, '5G  82%', { w: 600, a: 'end', o: 0.9 })}
  ${t(gS.x + 32, gS.y + 104, 40, '9:41', { w: 300 })}
  ${t(gS.x + 32, gS.y + 132, 14, '11월 12일 목요일', { w: 500, o: 0.85 })}

  <!-- 4x2 하루를 리셋하다 -->
  <rect x="${gx}" y="${gy}" width="${gW}" height="${gH + 70}" rx="28" fill="url(#widgetGreen)"/>
  ${t(gx + 20, gy + 34, 17, '하루를 리셋하다', { w: 800 })}
  <rect x="${gx + gW - 132}" y="${gy + 16}" width="112" height="28" rx="14" fill="#FFFFFF" fill-opacity="0.12"/>
  ${t(gx + gW - 76, gy + 35, 13, '⏱ 14:18:32', { w: 700, a: 'middle', o: 0.85 })}
  ${ring(gx + 66, gy + 112, 44, 12, 0.86)}
  ${t(gx + 66, gy + 119, 20, '86%', { w: 800, a: 'middle' })}
  ${t(gx + 132, gy + 88, 14, '오늘 교체 2개 · 샤워기 필터', { w: 700 })}
  <rect x="${gx + 132}" y="${gy + 102}" width="${gW - 156}" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.16"/>
  <rect x="${gx + 132}" y="${gy + 102}" width="${(gW - 156) * 0.86}" height="8" rx="4" fill="url(#barGrad)"/>
  ${t(gx + 132, gy + 134, 12, '다음: 정수기 필터 D-3', { w: 500, o: 0.65 })}
  ${flame(gx + 132, gy + 144, 16)}
  ${t(gx + 152, gy + 157, 12, '12일 연속', { w: 700, c: '#FDBA74' })}
  ${ctrlBtn(gx + 20, gy + 186, '추가', '+', false)}
  ${ctrlBtn(gx + gW / 2 - 56, gy + 186, '교체 완료', '✓', true)}
  ${ctrlBtn(gx + gW - 132, gy + 186, '새로고침', '↻', false)}

  <!-- 2x2 오늘의 달성 -->
  <rect x="${gx}" y="${gy + gH + 92}" width="${gW / 2 - 10}" height="${gW / 2 - 10}" rx="28" fill="url(#widgetGreen)"/>
  <g transform="translate(${gx} ${gy + gH + 92})">
    ${t((gW / 2 - 10) / 2, 32, 13, '오늘의 달성', { w: 600, a: 'middle', o: 0.65 })}
    ${ring((gW / 2 - 10) / 2, 104, 50, 13, 0.86)}
    ${t((gW / 2 - 10) / 2, 112, 24, '86%', { w: 800, a: 'middle' })}
    ${flame((gW / 2 - 10) / 2 - 46, 170, 18)}
    ${t((gW / 2 - 10) / 2 - 24, 184, 14, '12일 연속', { w: 800, c: '#FDBA74' })}
  </g>
  ${appIcons(gx + gW / 2 + 22, gy + gH + 100, 2, 2, 60, 34, 36, ['#1E88E5', '#43A047', '#F4511E', '#8E24AA'], ['전화', '메시지', '카메라', '갤러리'], 20)}

  <!-- 하단 독 + 내비게이션 -->
  ${[0, 1, 2, 3]
    .map((i) => `<rect x="${gS.x + 46 + i * 96}" y="${gS.y + gS.h - 128}" width="60" height="60" rx="20" fill="${['#1E88E5', '#43A047', '#00ACC1', '#FB8C00'][i]}"/>`)
    .join('')}
  <rect x="${gS.x + gS.w / 2 - 60}" y="${gS.y + gS.h - 26}" width="120" height="5" rx="2.5" fill="#FFF" fill-opacity="0.75"/>
`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F5F7"/><stop offset="1" stop-color="#E6E9EE"/></linearGradient>
    <radialGradient id="iosWall" cx="0.3" cy="0.15" r="1.1"><stop offset="0" stop-color="#1F6B4F"/><stop offset="0.5" stop-color="#0E3B2C"/><stop offset="1" stop-color="#05170F"/></radialGradient>
    <linearGradient id="galaxyWall" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#2B3A55"/><stop offset="0.55" stop-color="#1A2235"/><stop offset="1" stop-color="#0D111B"/></linearGradient>
    <linearGradient id="widgetGreen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14402F" stop-opacity="0.92"/><stop offset="1" stop-color="#0A2219" stop-opacity="0.94"/></linearGradient>
    <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6EE7B7"/><stop offset="1" stop-color="#22C55E"/></linearGradient>
    <linearGradient id="barGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#34D399"/><stop offset="1" stop-color="#86EFAC"/></linearGradient>
    <linearGradient id="flameGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDBA74"/><stop offset="1" stop-color="#F97316"/></linearGradient>
    <filter id="drop" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="24" stdDeviation="28" flood-color="#0B1220" flood-opacity="0.28"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <g font-family="${FONT}">
    ${t(W / 2, 46, 22, '리셋데이 홈 화면 위젯 — 설계 목업', { w: 800, c: '#111827', a: 'middle' })}
    <g filter="url(#drop)">${iphone}</g>
    <g filter="url(#drop)">${galaxy}</g>
    ${t(IP.x + IP.w / 2, H - 22, 15, 'iOS 17+ · WidgetKit + App Intents — 2x2 오늘의 리셋 · 2x4 대시보드', { w: 600, c: '#4B5563', a: 'middle' })}
    ${t(GX.x + GX.w / 2, H - 22, 15, 'Android 12+ · Jetpack Glance — 4x2 하루를 리셋하다 · 2x2 오늘의 달성', { w: 600, c: '#4B5563', a: 'middle' })}
  </g>
</svg>`;

await sharp(Buffer.from(svg), { density: 144 }).flatten({ background: '#F4F5F7' }).png({ compressionLevel: 9 }).toFile(OUT);
console.log(`✓ ${OUT}`);
