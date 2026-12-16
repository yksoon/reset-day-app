#!/usr/bin/env node
/**
 * 스토어 스크린샷 생성기 (ResetDay 1.1.0~)
 *
 * 흐름: expo web export → 로컬 정적 서버(127.0.0.1) → headless Chromium(playwright-core)이
 *       언어·장면별로 앱을 데모 데이터로 렌더 → 캡션·배경·기기 프레임·시스템 UI(상태 바/탭 바)를 HTML로 합성
 *       → 정확한 픽셀 규격의 PNG.
 *
 * 앱 번들·package.json에는 아무 영향이 없다. playwright-core는 저장소 밖에 설치한다.
 *   mkdir -p /root/.persist/tools/pw && cd /root/.persist/tools/pw && npm init -y && npm i playwright-core@<캐시된 chromium 리비전과 맞는 버전>
 *   (또는 PLAYWRIGHT_CORE_DIR=<playwright-core가 들어 있는 node_modules의 부모> 로 지정)
 *
 * iPhone Duo: --targets iphone-duo [--duo-scenes 1,2,3,4,5] [--duo-outer-size WxH] [--duo-inner-size WxH]
 *   → store/ios/screenshots/<locale>/iphone-duo-outer/(외부 세로 기본 1398x2034)·iphone-duo-inner/(내부 가로 기본 2853x2007). 같이돌봄 2026-12-10 ASC 업로드 성공 규격. 알파 0·'로켓배송' 가드 포함.
 * 사용: node scripts/build-store-screenshots.mjs [--targets ios,android] [--locales ko,en-US,ja,zh-Hans]
 *                                                [--scenes 1,2,3,4,5,6] [--web-dir <기존 export>] [--port 8765]
 * 캡션 원본: docs/store/screenshot-captions-1.1.0.md (표의 ko/en-US/ja/zh-Hans 열)
 *
 * 규칙: 서비스 로고·'로켓배송'·실제 개인정보 금지. 서비스명은 텍스트로만. iOS 이미지에 Android UI·브라우저 UI가 없다.
 * 웹 렌더 한계는 아래 패치로 우회한다(JS 번들 문자열 치환, 소스는 수정하지 않음).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------- 옵션 ----------
const args = Object.fromEntries(
  process.argv.slice(2).flatMap((a, i, all) => (a.startsWith('--') ? [[a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true']] : [])),
);
const TARGETS = (args.targets ?? 'ios,android').split(',');
const LOCALES = (args.locales ?? 'ko,en-US,ja,zh-Hans').split(',');
const SCENES = (args.scenes ?? '1,2,3,4,5,6').split(',').map(Number);
const PORT = Number(args.port ?? 8765); // 8081·4173 등 사용 중인 포트 금지
const OUT_IOS = path.resolve(ROOT, args['out-ios'] ?? 'store/ios/screenshots');
const OUT_ANDROID = path.resolve(ROOT, args['out-android'] ?? 'assets/store/1.1.0');
// iphone-duo(APP_IPHONE_DUO): 기본 규격은 같이돌봄이 ASC 업로드에 성공한 값(외부 세로 1398x2034, 내부 가로 2853x2007). 인자로 덮어쓴다.
const parseSize = (v, d) => (v ?? '').match(/^(\d+)x(\d+)$/)?.slice(1, 3).map(Number) ?? d;
const DUO_OUTER_SIZE = parseSize(args['duo-outer-size'], [1398, 2034]);
const DUO_INNER_SIZE = parseSize(args['duo-inner-size'], [2853, 2007]);
const DUO_SCENES = (args['duo-scenes'] ?? '1,2,3,4,5').split(',').map(Number);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'rd-shots-'));

// ---------- playwright-core ----------
function loadPlaywright() {
  const dirs = [process.env.PLAYWRIGHT_CORE_DIR, '/root/.persist/tools/pw', ROOT].filter(Boolean);
  for (const d of dirs) {
    try {
      return createRequire(path.join(d, 'noop.js'))('playwright-core');
    } catch {}
  }
  throw new Error('playwright-core를 찾을 수 없다. 스크립트 상단 주석의 설치 방법을 따를 것.');
}
const { chromium } = loadPlaywright();

// ---------- 로케일 ----------
const LOCALE = {
  ko: { lang: 'ko', tag: 'ko-KR', currency: 'KRW', capCol: 'ko' },
  'en-US': { lang: 'en', tag: 'en-US', currency: 'USD', capCol: 'en-US' },
  ja: { lang: 'ja', tag: 'ja-JP', currency: 'JPY', capCol: 'ja' },
  'zh-Hans': { lang: 'zh', tag: 'zh-CN', currency: 'CNY', capCol: 'zh-Hans' },
};
const TXT = {
  ko: { tabs: ['소모품', '구독', '설정'], notifTitle: '푸시 알림 설정', netflix: '넷플릭스', appName: '리셋데이', now: '지금',
    banner: (n) => `⏰ 내일은 ${n} 결제일이에요.`, bannerBody: (d, a) => `결제 예정일: ${d} · ${a}`, date: (m, d, w) => `${m}월 ${d}일 (${w})`, wd: '일월화수목금토' },
  en: { tabs: ['Supplies', 'Subscriptions', 'Settings'], notifTitle: 'Notifications', netflix: 'Netflix', appName: 'ResetDay', now: 'now',
    banner: (n) => `⏰ ${n} renews tomorrow.`, bannerBody: (d, a) => `Renews on ${d} · ${a}`, date: (m, d, w) => `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m - 1]} ${d} (${w})`, wd: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] },
  ja: { tabs: ['消耗品', 'サブスク', '設定'], notifTitle: 'プッシュ通知', netflix: 'Netflix', appName: 'ResetDay', now: 'たった今',
    banner: (n) => `⏰ 明日は${n}の支払日です。`, bannerBody: (d, a) => `支払予定日：${d}・${a}`, date: (m, d, w) => `${m}月${d}日(${w})`, wd: '日月火水木金土' },
  zh: { tabs: ['消耗品', '订阅', '设置'], notifTitle: '推送通知', netflix: 'Netflix', appName: 'ResetDay', now: '现在',
    banner: (n) => `⏰ 明天是${n}的扣费日。`, bannerBody: (d, a) => `预计扣费日：${d} · ${a}`, date: (m, d, w) => `${m}月${d}日 周${w}`, wd: '日一二三四五六' },
};

// ---------- 데모 데이터 (실제 같은 소모품·구독, 개인정보·로고 없음) ----------
const TODAY = new Date('2026-12-15T09:41:00');
const ymd = (offset) => {
  const d = new Date(TODAY);
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const ADDMONTH = (s, n) => {
  const d = new Date(`${s}T00:00:00`);
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
// [아이콘, 카테고리(내부 키), 주기(일), 오늘 기준 D-Day]
const CONSUMABLES = [
  // D-3 이하는 앱이 구매 강조 버튼(ko '로켓배송')을 띄우므로 D-4 이상만 쓴다 (스토어 이미지에 해당 문구 금지)
  ['sparkles', '주방', 14, 4], ['brush', '욕실', 30, 8], ['shower', '욕실', 60, 15],
  ['water', '주방', 90, 27], ['airvent', '생활/가전', 180, 52], ['car', '자동차', 180, 96],
];
const CONSUMABLE_NAMES = {
  ko: ['주방 수세미', '칫솔', '샤워기 필터', '정수기 필터', '에어컨 필터', '자동차 와이퍼'],
  en: ['Kitchen Sponge', 'Toothbrush', 'Shower Filter', 'Water Filter', 'A/C Filter', 'Car Wipers'],
  ja: ['キッチンスポンジ', '歯ブラシ', 'シャワーフィルター', '浄水器フィルター', 'エアコンフィルター', 'ワイパー'],
  zh: ['厨房海绵', '牙刷', '花洒滤芯', '净水器滤芯', '空调滤网', '汽车雨刮'],
};
// [이름, 아이콘, 다음 결제일 오프셋, 금액(로케일별)]
const SUBS = [
  ['Netflix', 'tv', 1, { KRW: 17000, USD: 15.49, JPY: 1490, CNY: 68 }],
  ['YouTube Premium', 'play', 4, { KRW: 14900, USD: 13.99, JPY: 1280, CNY: 45 }],
  ['Spotify', 'music', 9, { KRW: 11990, USD: 11.99, JPY: 1080, CNY: 15 }],
  ['iCloud+', 'cloud', 17, { KRW: 1100, USD: 0.99, JPY: 130, CNY: 21 }],
  ['Google One', 'cloud', 23, { KRW: 2400, USD: 1.99, JPY: 250, CNY: 10 }],
];

function seed(lc, includeConsumables = true) {
  const L = LOCALE[lc];
  const items = [];
  if (includeConsumables) {
    CONSUMABLES.forEach(([iconName, category, cycleDays, d], i) => {
      items.push({
        id: `c${i}`, name: CONSUMABLE_NAMES[L.lang][i], category, iconName, cycleDays,
        lastReplacedDate: ymd(d - cycleDays), nextReplaceDate: ymd(d), notificationIds: [],
      });
    });
  }
  SUBS.forEach(([name, iconName, off, amounts], i) => {
    const next = ymd(off);
    items.push({
      id: `s${i}`, name, category: '구독', iconName, cycleDays: 30,
      lastReplacedDate: ADDMONTH(next, -1), nextReplaceDate: next, notificationIds: [],
      subscription: { unit: 'month', count: 1, anchorDate: next, amount: amounts[L.currency], currency: L.currency },
    });
  });
  return {
    storage: { state: { items, dailyLog: {} }, version: 5 },
    settings: { state: { themeMode: 'light', language: L.lang, listViewMode: 'urgency', collapsedCategories: [], notificationsEnabled: true,
      notifyDaysBefore: [3, 1, 0], notifyHour: 9, notifyMinute: 0, hasSeenOnboarding: true }, version: 5 },
  };
}

// ---------- 캡션 파싱 ----------
function loadCaptions() {
  const md = fs.readFileSync(path.join(ROOT, 'docs/store/screenshot-captions-1.1.0.md'), 'utf8');
  const rows = md.split('\n').filter((l) => /^\|\s*[1-6]\s*\|/.test(l)).map((l) => l.split('|').map((c) => c.trim()).filter(Boolean));
  const cols = { ko: 2, 'en-US': 3, ja: 4, 'zh-Hans': 5 };
  const out = {};
  for (const lc of Object.keys(cols)) out[lc] = Object.fromEntries(rows.map((r) => [Number(r[0]), r[cols[lc]]]));
  return out;
}

// ---------- 기기 프로필 (css px = 앱이 렌더되는 논리 해상도) ----------
const DEVICES = {
  iphone:   { os: 'ios', out: [1320, 2868], css: [440, 956], top: 62, bar: 83, dsf: 3, radius: 62, bezel: 0.014, island: true },
  ipad:     { os: 'ios', out: [2064, 2752], css: [1032, 1376], top: 24, bar: 70, dsf: 2, radius: 30, bezel: 0.012 },
  duo:      { os: 'ios', out: [1320, 2868], css: [720, 1040], top: 24, bar: 70, dsf: 2.2, radius: 36, bezel: 0.014, fold: true },
  // APP_IPHONE_DUO 전용: 출력 픽셀은 --duo-outer-size/--duo-inner-size, 앱은 Expanded(폭 ≥ 600) 2열로 렌더. 가로(W>H)면 css 폭·높이를 맞바꾼다.
  iduoOuter: { os: 'ios', out: DUO_OUTER_SIZE, css: DUO_OUTER_SIZE[0] > DUO_OUTER_SIZE[1] ? [1040, 720] : [720, 1040], top: 24, bar: 70, dsf: 2.2, radius: 36, bezel: 0.014, fold: true },
  iduoInner: { os: 'ios', out: DUO_INNER_SIZE, css: DUO_INNER_SIZE[0] > DUO_INNER_SIZE[1] ? [1040, 720] : [720, 1040], top: 24, bar: 70, dsf: 2.2, radius: 36, bezel: 0.014, fold: true },
  aphone:   { os: 'android', out: [1080, 1920], css: [412, 732], top: 30, bar: 96, dsf: 2.7, radius: 40, bezel: 0.016 },
  aduo:     { os: 'android', out: [1080, 1920], css: [720, 960], top: 30, bar: 96, dsf: 2.2, radius: 32, bezel: 0.016, fold: true },
  atab7:    { os: 'android', out: [1200, 1920], css: [600, 960], top: 30, bar: 96, dsf: 2.2, radius: 24, bezel: 0.016 },
  atab10:   { os: 'android', out: [1600, 2560], css: [800, 1280], top: 30, bar: 96, dsf: 2.2, radius: 24, bezel: 0.014 },
};
const CAPFONT = { ko: "'Noto Sans CJK KR'", en: "'Liberation Sans','DejaVu Sans'", ja: "'Noto Sans CJK JP'", zh: "'Noto Sans CJK SC'" };
const SCENE_NAMES = { 1: 'home', 2: 'subscriptions', 3: 'reminders', 4: 'add-subscription', 5: 'settings', 6: 'two-columns' };

// ---------- 정적 서버 ----------
function serve(dir) {
  const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
  return new Promise((resolve) => {
    const s = http.createServer((q, r) => {
      let p = path.join(dir, decodeURIComponent(q.url.split('?')[0]));
      if (!p.startsWith(dir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(dir, 'index.html');
      r.setHeader('content-type', types[path.extname(p)] ?? 'application/octet-stream');
      fs.createReadStream(p).pipe(r);
    }).listen(PORT, '127.0.0.1', () => resolve(s));
  });
}

// ---------- 앱 캡처 ----------
async function captureApp(browser, base, devKey, lc, scene) {
  const dev = DEVICES[devKey];
  const L = LOCALE[lc];
  const T = TXT[L.lang];
  const [w, h0] = dev.css;
  const isForm = scene === 4;
  const h = isForm ? h0 - 16 : h0;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dev.dsf, locale: L.tag, timezoneId: 'Asia/Seoul' });
  const page = await ctx.newPage();
  const insets = `{top:'${dev.top}px',bottom:'${dev.bar}px',left:'0px',right:'0px'}`;
  // 웹 한계 우회: ① safe-area env()를 고정 px로 ② 웹에 없는 AccessibilityInfo.isReduceTransparencyEnabled ③ 웹의 기기 통화(null) 지정
  await page.route(/\.js(\?.*)?$/, async (route) => {
    const resp = await route.fetch();
    let t = await resp.text();
    t = t
      .replace(/return`\$\{\w+\(\)\}\(safe-area-inset-\$\{\w+\}\)`/g, (m) => m.replace(/return.*/, `return(${insets})[arguments[0]]`))
      .replace(/(\w+\.default)\.isReduceTransparencyEnabled\(\)/g, '($1.isReduceTransparencyEnabled?$1.isReduceTransparencyEnabled():Promise.resolve(false))')
      .replace(/\(0,\w+\.getLocales\)\(\)\[0\]\?\.currencyCode/g, 'window.__CURRENCY');
    await route.fulfill({ response: resp, body: t });
  });
  await page.route(/yksoon\.github\.io/, (r) => r.abort());
  const data = seed(lc);
  await page.addInitScript(([d, cur, target]) => {
    window.__CURRENCY = cur;
    // 날짜만 2026-12-15 09:41로 옮기고 시간은 정상적으로 흐르게 한다 (고정하면 애니메이션이 끝나지 않는다)
    const RealDate = Date;
    const offset = new RealDate(target).getTime() - RealDate.now();
    class ShiftedDate extends RealDate {
      constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + offset); }
      static now() { return RealDate.now() + offset; }
    }
    window.Date = ShiftedDate;
    localStorage.setItem('reset-day-storage', JSON.stringify(d.storage));
    localStorage.setItem('reset-day-settings', JSON.stringify(d.settings));
  }, [data, L.currency, TODAY.toISOString()]);
  await page.goto(base);
  await page.waitForSelector('[role=tablist]');
  await page.addStyleTag({ content: '[role=tablist]{opacity:0!important} *{caret-color:transparent!important}' });
  const tabIdx = { 1: 0, 2: 1, 3: 2, 4: 1, 5: 2, 6: 0 }[scene];
  await page.locator('[role=tab]').nth(tabIdx).click();
  await page.waitForTimeout(900);
  const hideAds = () => page.evaluate(() => {
    const leaves = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /320×50/.test(e.textContent ?? ''));
    for (const leaf of leaves) {
      let n = leaf;
      while (n.parentElement && n.parentElement.getBoundingClientRect().height < 130) n = n.parentElement;
      n.style.display = 'none';
    }
  });
  if (scene === 3) {
    await page.getByText(T.notifTitle, { exact: true }).first().evaluate((el, y) => {
      el.scrollIntoView({ block: 'start' });
      for (const s of document.querySelectorAll('*')) if (s.scrollTop > 0) s.scrollTop = Math.max(0, s.scrollTop - y);
    }, dev.top + 100);
  }
  if (scene === 4) {
    await page.getByRole('button', { name: /^(새 구독 추가|Add new subscription|サブスクを追加|添加新订阅)$/ }).click();
    await page.waitForTimeout(700);
    await page.getByText(T.netflix, { exact: true }).last().click();
    await page.locator('input[inputmode=decimal]').first().fill(String(SUBS[0][3][L.currency]));
    await page.locator('input[placeholder="YYYY-MM-DD"]').first().fill(ymd(3));
    await page.waitForTimeout(400);
  }
  if ((scene === 1 && w < 600) || scene === 6) {
    // 홈: 요약 카드·추천 줄은 위로 올리고 임박 카드가 보이도록 스크롤
    await page.evaluate((dy) => { for (const el of document.querySelectorAll('*')) if (el.scrollHeight > el.clientHeight + 200 && getComputedStyle(el).overflowY !== 'visible') el.scrollTop = dy; }, scene === 6 ? 540 : 485);
  }
  if (scene === 5) {
    await page.evaluate((y) => { for (const el of document.querySelectorAll('*')) if (el.scrollHeight > el.clientHeight + 200 && getComputedStyle(el).overflowY !== 'visible') el.scrollTop = y; }, 70);
  }
  await page.evaluate(() => document.activeElement?.blur());
  await hideAds();
  const banned = await page.evaluate(() => (document.body.innerText.match(/로켓배송|Rocket/) ?? [])[0]);
  if (banned) throw new Error(`금칙어 '${banned}'가 화면에 있다 (${lc} 장면 ${scene})`);
  await page.waitForTimeout(300);
  const file = path.join(TMP, `app-${devKey}-${lc}-${scene}.png`);
  await page.screenshot({ path: file });
  await ctx.close();
  return { file, h };
}

// ---------- 합성 ----------
const ICONS = {
  package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>',
  card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
};
const svgIcon = (name, size, color) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
const ICON_B64 = fs.readFileSync(path.join(ROOT, 'assets/images/icon.png')).toString('base64');

function statusBar(dev, color = '#111') {
  const wifi = `<svg width="18" height="13" viewBox="0 0 18 13"><path d="M9 12.2 6.6 9.7a3.4 3.4 0 0 1 4.8 0zM3.6 7.3a7.600 7.600 0 0 1 10.800 0l-1.300 1.300a5.700 5.700 0 0 0-8.200 0zM.8 4.500a11.600 11.600 0 0 1 16.400 0L15.900 5.800a9.700 9.700 0 0 0-13.800 0z" fill="${color}"/></svg>`;
  const signal = `<svg width="19" height="12" viewBox="0 0 19 12" fill="${color}"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.500" width="3" height="6.500" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>`;
  const batt = `<svg width="28" height="13" viewBox="0 0 28 13"><rect x="0.500" y="0.500" width="24" height="12" rx="3.500" fill="none" stroke="${color}" opacity=".4"/><rect x="2" y="2" width="21" height="9" rx="2.200" fill="${color}"/><path d="M26 4.500v4c.8-.3 1.500-1.200 1.500-2s-.7-1.700-1.500-2z" fill="${color}" opacity=".5"/></svg>`;
  if (dev.os === 'ios') {
    const big = dev.top > 40;
    return `<div class="sb" style="height:${dev.top}px;color:${color}">
      <span class="tm" style="margin-left:${big ? 36 : 20}px;font:600 ${big ? 17 : 14}px/1 'Liberation Sans',sans-serif;${big ? 'margin-top:18px' : ''}">9:41</span>
      ${dev.island ? '<i class="island"></i>' : ''}
      <span class="ic" style="margin-right:${big ? 30 : 20}px;${big ? 'margin-top:18px' : ''}">${signal}${wifi}${batt}</span></div>`;
  }
  return `<div class="sb" style="height:${dev.top}px;color:${color}">
    <span class="tm" style="margin-left:30px;font:500 13px/1 'Liberation Sans',sans-serif">9:41</span>
    <i class="punch"></i>
    <span class="ic" style="margin-right:16px">${wifi}${signal}${batt}</span></div>`;
}

function tabBar(dev, active, labels) {
  const names = ['package', 'card', 'gear'];
  if (dev.os === 'ios') {
    const items = names.map((n, i) => {
      const c = i === active ? '#1C1C1E' : '#8E8E93';
      return `<div class="ti">${svgIcon(n, 25, c)}<span style="color:${c};font-weight:${i === active ? 600 : 500}">${labels[i]}</span></div>`;
    }).join('');
    return `<div class="tb ios" style="height:${dev.bar}px"><div class="row" style="height:49px">${items}</div><i class="hi"></i></div>`;
  }
  const items = names.map((n, i) => {
    const c = i === active ? '#111827' : '#5F6672';
    return `<div class="ti and"><b style="background:${i === active ? '#E4E6EB' : 'transparent'}">${svgIcon(n, 22, c)}</b><span style="color:${c};font-weight:${i === active ? 700 : 500}">${labels[i]}</span></div>`;
  }).join('');
  return `<div class="tb and" style="height:${dev.bar}px"><div class="row" style="height:72px">${items}</div><i class="gesture"></i></div>`;
}

function banner(dev, lc, T) {
  const L = LOCALE[lc];
  const next = new Date(`${ymd(1)}T00:00:00`);
  const wd = T.wd[next.getDay()];
  const dateTxt = T.date(next.getMonth() + 1, next.getDate(), wd);
  const amt = new Intl.NumberFormat(L.tag, { style: 'currency', currency: L.currency }).format(SUBS[0][3][L.currency]);
  const top = dev.top + 8;
  return `<div class="banner" style="top:${top}px"><img src="data:image/png;base64,${ICON_B64}"/><div class="bt"><b>${T.banner('Netflix')}</b><span>${T.bannerBody(dateTxt, amt)}</span></div><em>${T.now}</em></div>`;
}

function composeHtml({ devKey, lc, scene, caption, shot }) {
  const dev = DEVICES[devKey];
  const T = TXT[LOCALE[lc].lang];
  const [W, H] = dev.out;
  const [cw, ch0] = dev.css;
  const ch = shot.h;
  const capH = Math.round(H * (devKey.startsWith('ipad') || devKey === 'atab10' ? 0.15 : 0.19));
  const bezel = Math.round(W * dev.bezel);
  const marginB = Math.round(H * 0.035);
  const availH = H - capH - marginB;
  let screenH = availH - 2 * bezel;
  let k = screenH / ch0;
  let screenW = cw * k;
  const maxW = W * 0.9 - 2 * bezel;
  if (screenW > maxW) { k = maxW / cw; screenW = maxW; screenH = ch0 * k; }
  const frameW = screenW + 2 * bezel;
  const frameH = screenH + 2 * bezel;
  const left = (W - frameW) / 2;
  const topPos = capH + (availH - frameH) / 2;
  const activeTab = { 1: 0, 2: 1, 3: 2, 5: 2, 6: 0 }[scene];
  const showBars = scene !== 4;
  const radiusOuter = dev.radius * k + bezel;
  const capSize = Math.round(W * (devKey === 'ipad' ? 0.043 : devKey === 'atab10' ? 0.04 : 0.058));
  const overlay = scene === 4
    ? `<div class="scrim"></div>`
    : (scene === 3 ? `<div style="position:absolute;left:0;right:0;top:0;height:${dev.top + 4}px;background:#FAFAFC;z-index:4"></div>` : '') + statusBar(dev) + (scene === 3 ? banner(dev, lc, T) : '') + (showBars ? tabBar(dev, activeTab, T.tabs) : '');
  const imgTop = scene === 4 ? 16 : 0;
  return `<!doctype html><html lang="${LOCALE[lc].lang === 'zh' ? 'zh-CN' : LOCALE[lc].lang}"><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:${W}px;height:${H}px;overflow:hidden;position:relative;background:linear-gradient(160deg,#8EC8FB 0%,#3EA6F6 48%,#3EDFCF 100%);font-family:${CAPFONT[LOCALE[lc].lang]}}
.glow{position:absolute;right:-${W * 0.25}px;top:${H * 0.45}px;width:${W * 0.9}px;height:${W * 0.9}px;border-radius:50%;background:rgba(255,255,255,.13)}
.cap{position:absolute;left:${W * 0.05}px;right:${W * 0.05}px;top:0;height:${capH}px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font-weight:800;font-size:${capSize}px;line-height:1.25;letter-spacing:-.01em;text-shadow:0 2px 12px rgba(10,60,120,.18);padding-top:${capH * 0.08}px;word-break:keep-all}
.frame{position:absolute;left:${left}px;top:${topPos}px;width:${frameW}px;height:${frameH}px;border-radius:${radiusOuter}px;background:#101218;padding:${bezel}px;box-shadow:0 ${W * 0.012}px ${W * 0.05}px rgba(8,50,110,.35),inset 0 0 0 ${Math.max(2, bezel * 0.12)}px #2a2d36}
.screen{width:${screenW}px;height:${screenH}px;border-radius:${dev.radius * k}px;overflow:hidden;position:relative;background:#FAFAFC}
.dev{width:${cw}px;height:${ch0}px;transform:scale(${k});transform-origin:0 0;position:absolute;left:0;top:0;background:#FAFAFC}
.dev img.app{position:absolute;left:0;top:${imgTop}px;width:${cw}px;height:${ch}px;display:block}
.scrim{position:absolute;inset:0;background:#6b6f78;z-index:0;pointer-events:none}
.scrim~img.app{border-radius:${dev.os === 'ios' ? 28 : 20}px ${dev.os === 'ios' ? 28 : 20}px 0 0}
.sb{background:linear-gradient(#FAFAFC 72%,rgba(250,250,252,0));position:absolute;left:0;right:0;top:0;display:flex;justify-content:space-between;align-items:flex-start;z-index:5}
.sb .tm{display:block}.sb .ic{display:flex;gap:6px;align-items:center}
.island{position:absolute;left:50%;top:12px;width:122px;height:35px;margin-left:-61px;border-radius:20px;background:#000}
.punch{position:absolute;left:50%;top:9px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#000}
.tb{position:absolute;left:0;right:0;bottom:0;z-index:5;background:rgba(250,250,252,.94);border-top:.5px solid rgba(0,0,0,.14)}
.tb .row{display:flex}.tb .ti{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:10.5px}
.tb.ios .ti{padding-top:4px}
.tb .hi{position:absolute;left:50%;bottom:8px;width:136px;height:5px;margin-left:-68px;border-radius:3px;background:#000}
.tb.and .ti{font-size:11.5px;gap:4px}.tb.and b{display:flex;width:56px;height:28px;border-radius:14px;align-items:center;justify-content:center}
.tb .gesture{position:absolute;left:50%;bottom:9px;width:110px;height:4px;margin-left:-55px;border-radius:2px;background:#222}
.banner{position:absolute;left:10px;right:10px;z-index:6;display:flex;gap:11px;align-items:center;padding:12px 14px;border-radius:24px;background:rgba(255,255,255,.97);box-shadow:0 8px 30px rgba(0,0,0,.18);border:.5px solid rgba(0,0,0,.08)}
.banner img{width:40px;height:40px;border-radius:10px}.banner .bt{flex:1;display:flex;flex-direction:column;gap:3px;font-size:14px;line-height:1.25;color:#111}
.banner .bt b{font-weight:700}.banner .bt span{color:#3c3c43}.banner em{font-style:normal;font-size:12px;color:#8e8e93;align-self:flex-start}
${dev.fold ? `.crease{position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:linear-gradient(to bottom,rgba(0,0,0,.0),rgba(0,0,0,.10) 20%,rgba(0,0,0,.10) 80%,rgba(0,0,0,0));z-index:7;pointer-events:none}` : ''}
</style><body><div class="glow"></div><div class="cap">${caption}</div>
<div class="frame"><div class="screen"><div class="dev">${scene === 4 ? '<div class="scrim"></div>' : ''}<img class="app" src="${path.basename(shot.file)}"/>${scene === 4 ? '' : overlay}${dev.fold ? '<i class="crease"></i>' : ''}</div></div></div></body></html>`;
}

// ---------- 메인 ----------
async function main() {
  let webDir = args['web-dir'] ? path.resolve(args['web-dir']) : null;
  if (!webDir) {
    webDir = path.join(TMP, 'web');
    console.log('expo web export …');
    execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', webDir], { cwd: ROOT, stdio: 'ignore' });
  }
  const server = await serve(webDir);
  const base = `http://127.0.0.1:${PORT}/`;
  const captions = loadCaptions();
  const browser = await chromium.launch();
  const jobs = [];
  for (const lc of LOCALES) {
    if (TARGETS.includes('iphone-duo')) {
      for (const s of DUO_SCENES) {
        jobs.push({ lc, scene: s, devKey: 'iduoOuter', out: path.join(OUT_IOS, lc, 'iphone-duo-outer') });
        jobs.push({ lc, scene: s, devKey: 'iduoInner', out: path.join(OUT_IOS, lc, 'iphone-duo-inner') });
      }
    }
    for (const s of SCENES) {
      if (TARGETS.includes('ios')) {
        jobs.push({ lc, scene: s, devKey: s === 6 ? 'duo' : 'iphone', out: path.join(OUT_IOS, lc, 'iphone-6.9') });
        if (s !== 6) jobs.push({ lc, scene: s, devKey: 'ipad', out: path.join(OUT_IOS, lc, 'ipad-13') });
      }
      if (TARGETS.includes('android')) {
        jobs.push({ lc, scene: s, devKey: s === 6 ? 'aduo' : 'aphone', out: path.join(OUT_ANDROID, lc, 'phone') });
        if (s !== 6) {
          jobs.push({ lc, scene: s, devKey: 'atab7', out: path.join(OUT_ANDROID, lc, 'tablet-7') });
          jobs.push({ lc, scene: s, devKey: 'atab10', out: path.join(OUT_ANDROID, lc, 'tablet-10') });
        }
      }
    }
  }
  const shotPage = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage();
  let done = 0;
  for (const j of jobs) {
    const dev = DEVICES[j.devKey];
    const shot = await captureApp(browser, base, j.devKey, j.lc, j.scene);
    const html = composeHtml({ ...j, caption: captions[j.lc][j.scene], shot });
    const htmlFile = path.join(TMP, `c-${j.devKey}-${j.lc}-${j.scene}.html`);
    fs.writeFileSync(htmlFile, html);
    await shotPage.setViewportSize({ width: dev.out[0], height: dev.out[1] });
    await shotPage.goto(`file://${htmlFile}`);
    await shotPage.waitForLoadState('load');
    fs.mkdirSync(j.out, { recursive: true });
    const outFile = path.join(j.out, `${String(j.scene).padStart(2, '0')}-${SCENE_NAMES[j.scene]}.png`);
    await shotPage.screenshot({ path: outFile, omitBackground: false });
    if (fs.readFileSync(outFile)[25] === 6) throw new Error(`알파 채널이 있는 PNG: ${outFile}`); // IHDR color type 6 = RGBA
    fs.rmSync(shot.file);
    done += 1;
    if (done % 10 === 0) console.log(`${done}/${jobs.length}`);
  }
  await browser.close();
  server.close();
  if (!args['keep-tmp']) fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`완료: ${done}장`);
}
main().catch((e) => { console.error(e); process.exit(1); });
