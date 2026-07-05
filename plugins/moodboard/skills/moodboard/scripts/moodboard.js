#!/usr/bin/env node
/*
 * moodboard.js — collect reference images for a keyword into a local folder.
 *
 * Usage:
 *   node moodboard.js --keyword "말차코어" [--count 10] [--source pinterest|naver]
 *                     [--out "C:/path/to/folder"] [--originals]
 *
 * Design notes:
 * - Self-bootstraps Playwright + Chromium into a stable cache (~/.moodboard-cache)
 *   the first time it runs, so the skill works from any project without a
 *   pre-existing node_modules. Subsequent runs are fast (nothing to install).
 * - Runs headless. Collects image URLs from the search results grid, upgrades
 *   thumbnail URLs to a larger size, downloads the first N, and writes an
 *   index.html contact sheet so the result is viewable at a glance.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const http = require('http');
const { execSync } = require('child_process');

// ---------- arg parsing ----------
function parseArgs(argv) {
  const a = { count: 10, source: 'pinterest', originals: false };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--keyword' || k === '-k') a.keyword = argv[++i];
    else if (k === '--count' || k === '-n') a.count = parseInt(argv[++i], 10);
    else if (k === '--source' || k === '-s') a.source = String(argv[++i]).toLowerCase();
    else if (k === '--out' || k === '-o') a.out = argv[++i];
    else if (k === '--originals') a.originals = true;
  }
  return a;
}

// ---------- self-bootstrapping playwright ----------
function ensurePlaywright() {
  const cache = path.join(os.homedir(), '.moodboard-cache');
  const pwPath = path.join(cache, 'node_modules', 'playwright');
  if (!fs.existsSync(cache)) fs.mkdirSync(cache, { recursive: true });
  const pkg = path.join(cache, 'package.json');
  if (!fs.existsSync(pkg)) fs.writeFileSync(pkg, JSON.stringify({ name: 'moodboard-cache', private: true }));
  if (!fs.existsSync(pwPath)) {
    console.error('[moodboard] first run: installing playwright (one-time)…');
    execSync('npm install playwright', { cwd: cache, stdio: 'inherit' });
  }
  // ensure the chromium browser binary exists
  try {
    execSync('npx playwright install chromium', { cwd: cache, stdio: 'inherit' });
  } catch (e) {
    console.error('[moodboard] warning: chromium install step reported an issue, continuing:', e.message);
  }
  return require(pwPath);
}

// ---------- download helper ----------
function download(url, dest) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('http:') ? http : https;
    const file = fs.createWriteStream(dest);
    mod.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      if (res.statusCode !== 200) {
        file.close(); fs.unlink(dest, () => {});
        return reject(new Error('HTTP ' + res.statusCode));
      }
      res.pipe(file);
      file.on('finish', () => file.close(() => resolve()));
    }).on('error', (e) => { fs.unlink(dest, () => {}); reject(e); });
  });
}

// ---------- per-source collectors ----------
async function collectPinterest(page, keyword, want, originals) {
  const url = 'https://www.pinterest.com/search/pins/?q=' + encodeURIComponent(keyword);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(4000);
  const found = new Set();
  for (let i = 0; i < 15 && found.size < want + 10; i++) {
    const srcs = await page.$$eval('img', els => els.map(e => e.src).filter(Boolean));
    for (let s of srcs) {
      if (/i\.pinimg\.com\/(236x|474x|736x|originals)/.test(s)) {
        s = originals ? s.replace(/\/(236x|474x|736x)\//, '/originals/')
                      : s.replace(/\/(236x|474x)\//, '/736x/');
        found.add(s);
      }
    }
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(1500);
  }
  return [...found];
}

async function collectNaver(page, keyword, want) {
  const url = 'https://search.naver.com/search.naver?where=image&sm=tab_jum&query=' + encodeURIComponent(keyword);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(3000);
  const found = new Set();
  for (let i = 0; i < 15 && found.size < want + 10; i++) {
    const srcs = await page.$$eval('img', els => els.map(e => e.src).filter(Boolean));
    for (const s of srcs) {
      // Naver serves image-search thumbnails from pstatic/dthumb hosts
      if (/(pstatic\.net|dthumb|search\.naver)/.test(s) && /^https?:/.test(s) && !/logo|sprite|icon/.test(s)) {
        found.add(s);
      }
    }
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(1200);
  }
  return [...found];
}

// ---------- contact sheet ----------
function writeContactSheet(dir, keyword, files) {
  const cards = files.map(f =>
    `<figure><img src="./${f}" loading="lazy"><figcaption>${f}</figcaption></figure>`
  ).join('\n');
  const html = `<!doctype html><meta charset="utf-8">
<title>Moodboard — ${keyword}</title>
<style>
  body{font-family:system-ui,Segoe UI,sans-serif;background:#111;color:#eee;margin:0;padding:24px}
  h1{font-weight:600;font-size:20px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
  figure{margin:0;background:#1c1c1c;border-radius:10px;overflow:hidden}
  img{width:100%;display:block;object-fit:cover}
  figcaption{font-size:11px;color:#888;padding:6px 8px}
</style>
<h1>🎨 Moodboard — “${keyword}” · ${files.length} images</h1>
<div class="grid">
${cards}
</div>`;
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

// ---------- main ----------
(async () => {
  const args = parseArgs(process.argv);
  if (!args.keyword) {
    console.error('ERROR: --keyword is required. Example: node moodboard.js --keyword "말차코어" --count 10');
    process.exit(2);
  }
  const count = Number.isFinite(args.count) && args.count > 0 ? args.count : 10;
  const source = ['pinterest', 'naver'].includes(args.source) ? args.source : 'pinterest';

  // default output: ~/Downloads/moodboards/<safe-keyword>
  const safe = args.keyword.replace(/[\\/:*?"<>|]/g, '_').trim();
  const outDir = args.out || path.join(os.homedir(), 'Downloads', 'moodboards', safe);
  fs.mkdirSync(outDir, { recursive: true });

  const { chromium } = ensurePlaywright();
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 1000 },
    locale: 'ko-KR',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  });
  const page = await context.newPage();

  console.error(`[moodboard] source=${source} keyword="${args.keyword}" want=${count}`);
  let urls = [];
  if (source === 'pinterest') urls = await collectPinterest(page, args.keyword, count, args.originals);
  else urls = await collectNaver(page, args.keyword, count);
  await browser.close();

  console.error(`[moodboard] collected ${urls.length} candidate URLs`);
  const saved = [];
  for (const u of urls) {
    if (saved.length >= count) break;
    const n = saved.length + 1;
    const ext = (u.match(/\.(jpg|jpeg|png|webp|gif)/i) || ['', 'jpg'])[1].toLowerCase();
    const name = `${safe}_${String(n).padStart(2, '0')}.${ext}`;
    try { await download(u, path.join(outDir, name)); saved.push(name); }
    catch (e) { /* skip failures, try next candidate */ }
  }

  if (saved.length) writeContactSheet(outDir, args.keyword, saved);

  // machine-readable summary on stdout (the rest of the logs go to stderr)
  console.log(JSON.stringify({
    keyword: args.keyword, source, requested: count, saved: saved.length,
    outDir, contactSheet: saved.length ? path.join(outDir, 'index.html') : null, files: saved,
  }, null, 2));

  if (saved.length < count) {
    console.error(`[moodboard] note: saved ${saved.length}/${count}. The source may require login or throttled results; try --source naver or a different keyword.`);
  }
})().catch(e => { console.error('ERR', e); process.exit(1); });
