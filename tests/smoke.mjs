// Wrapt smoke test: loads the app at phone and PC sizes in every map style and
// fails on JavaScript errors, a map that never loads, or broken layout rules.
//
//   cd tests && npm install && npx playwright install chromium && npm run smoke
//
// By default all outside servers are mocked (map libraries come from node_modules,
// tiles and search return nothing), so the result doesn't depend on free community
// servers being up. Set LIVE=1 to use the real network instead.
// Screenshots go to tests/out/.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT = path.join(HERE, 'out');
const LIVE = process.env.LIVE === '1';
const PRESTATYN = { latitude: 53.3366, longitude: -3.4074 };

const STYLES = [
  { name: 'standard-light', family: 'standard', mode: 'light', ui: 'std', dark: false },
  { name: 'standard-dark',  family: 'standard', mode: 'dark',  ui: 'std', dark: true },
  { name: 'uk-roads',       family: 'uk',       mode: null,    ui: 'uk',  dark: false },
  { name: 'gta6-day',       family: 'gta6',     mode: 'day',   ui: 'gta', dark: false },
  { name: 'gta6-night',     family: 'gta6',     mode: 'night', ui: 'gta', dark: true },
];
const DEVICES = [
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  { name: 'pc',    viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
];

// ---------- tiny static server for the repo ----------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.pbf': 'application/x-protobuf', '.ttf': 'font/ttf' };
function serve() {
  const srv = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// ---------- mocked outside world ----------
// OpenMapTiles layer names, so the mocked tile source matches what the styles expect
const OMT_LAYERS = ['aerodrome_label', 'aeroway', 'boundary', 'building', 'housenumber', 'landcover', 'landuse', 'mountain_peak',
  'park', 'place', 'poi', 'transportation', 'transportation_name', 'water', 'water_name', 'waterway'];
const libFile = (pkg, rel) => path.join(HERE, 'node_modules', pkg, rel);
async function mockNetwork(ctx, origin, seen) {
  await ctx.route('**/*', async route => {
    const url = route.request().url();
    if (url.startsWith(origin)) return route.continue();
    const host = new URL(url).host;
    seen.add(host);
    let m;
    if ((m = url.match(/unpkg\.com\/maplibre-gl@[^/]+\/dist\/(.+)$/))) return route.fulfill({ path: libFile('maplibre-gl', 'dist/' + m[1]) });
    if ((m = url.match(/unpkg\.com\/pmtiles@[^/]+\/dist\/(.+)$/))) return route.fulfill({ path: libFile('pmtiles', 'dist/' + m[1]) });
    if (host === 'fonts.googleapis.com') return route.fulfill({ contentType: 'text/css', body: '' });
    if (url === 'https://tiles.openfreemap.org/planet') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({
      tilejson: '3.0.0', minzoom: 0, maxzoom: 14, vector_layers: OMT_LAYERS.map(id => ({ id, fields: {} })),
      tiles: ['https://tiles.openfreemap.org/planet/test/{z}/{x}/{y}.pbf'] }) });
    if (host === 'tiles.openfreemap.org') return route.fulfill({ status: 200, contentType: 'application/x-protobuf', body: Buffer.alloc(0) });
    if (host === 'stac.overturemaps.org') return route.fulfill({ contentType: 'application/json', body: '{}' });
    if (/overpass|kumi\.systems|private\.coffee|maps\.mail\.ru/.test(host)) return route.fulfill({ contentType: 'application/json', body: '{"elements":[]}' });
    if (host === 'photon.komoot.io') return route.fulfill({ contentType: 'application/json', body: '{"type":"FeatureCollection","features":[]}' });
    if (host === 'nominatim.openstreetmap.org') return route.fulfill({ contentType: 'application/json', body: '[]' });
    return route.fulfill({ status: 503, body: '' });   // anything else: pretend it's down
  });
}

// Spy on location requests so we can check PC never asks on load.
function geoSpy() {
  window.__geoCalls = 0;
  const g = navigator.geolocation;
  if (!g) return;
  for (const k of ['getCurrentPosition', 'watchPosition']) {
    const orig = g[k].bind(g);
    g[k] = (...a) => { window.__geoCalls++; return orig(...a); };
  }
}

// ---------- checks ----------
async function runCase(browser, origin, dev, style) {
  const name = `${dev.name}/${style.name}`;
  const problems = [];
  const seen = new Set();
  const ctx = await browser.newContext({
    viewport: dev.viewport, isMobile: dev.isMobile, hasTouch: dev.hasTouch, deviceScaleFactor: dev.deviceScaleFactor,
    colorScheme: style.dark ? 'dark' : 'light', locale: 'en-GB', timezoneId: 'Europe/London',
    serviceWorkers: 'block',
    ...(dev.name === 'phone' ? { geolocation: PRESTATYN, permissions: ['geolocation'] } : {}),
  });
  if (!LIVE) await mockNetwork(ctx, origin, seen);
  await ctx.addInitScript(([fam, mode]) => {
    try {
      localStorage.setItem('vimap.family.v1', JSON.stringify(fam));
      if (mode) localStorage.setItem('vimap.modes.v1', JSON.stringify({ [fam]: mode }));
      localStorage.setItem('vimap.view.v1', JSON.stringify({ c: [-3.4074, 53.3366], z: 15 }));
    } catch {}
  }, [style.family, style.mode]);
  await ctx.addInitScript(geoSpy);
  const page = await ctx.newPage();
  page.on('pageerror', e => problems.push(`JS error: ${e.message}`));
  page.on('console', msg => {
    if (msg.type() !== 'error') return;
    const t = msg.text();
    // a server that's down is not an app bug (the app handles it); everything else is
    if (/Failed to load resource/.test(t)) return;
    const line = `console error: ${t.split('\n')[0]}`;
    if (!problems.includes(line)) problems.push(line);
  });

  await page.goto(origin + '/index.html', { waitUntil: 'load' });
  // wait for the base map tiles (Overture buildings are optional and may be slow)
  const loaded = await page.waitForFunction(() => { try { return window.__vimap.map.isSourceLoaded('omt'); } catch { return false; } }, null, { timeout: 20000 })
    .then(() => true, () => false);
  if (!loaded) problems.push('map style never finished loading: ' + await page.evaluate(() => { const m = window.__vimap?.map; if (!m) return 'no map';
    return Object.keys(m.getStyle()?.sources || {}).map(k => `${k}=${m.isSourceLoaded(k) ? 'ok' : 'loading'}`).join(' '); }));
  await page.waitForTimeout(1500);   // let late timers and layer setup run

  const st = await page.evaluate(() => {
    const vis = id => { const el = document.getElementById(id); if (!el || el.hidden) return false;
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
    const m = window.__vimap?.map;
    return {
      pc: document.body.classList.contains('pc'), phone: document.body.classList.contains('phone'),
      ui: document.body.dataset.ui, mode: document.body.dataset.mode,
      layers: m?.getStyle()?.layers?.length || 0, route: !!m?.getLayer('route-line'),
      search: vis('search'), dirBtn: vis('dirBtn'), chips: vis('chips'), styleBtn: vis('styleBtn'), picker: vis('picker'),
      overflowX: document.documentElement.scrollWidth > innerWidth + 1,
      geo: window.__geoCalls,
    };
  });
  const want = (ok, msg) => { if (!ok) problems.push(msg); };
  want(dev.name === 'pc' ? st.pc && !st.phone : st.phone && !st.pc, `layout class wrong (pc=${st.pc}, phone=${st.phone})`);
  want(st.ui === style.ui, `expected UI "${style.ui}", got "${st.ui}"`);
  want(st.mode === (style.dark ? 'dark' : 'light'), `expected ${style.dark ? 'dark' : 'light'} mode, got "${st.mode}"`);
  want(st.layers > 20, `map has only ${st.layers} layers`);
  want(st.route, 'route layer missing from map');
  want(st.search, 'search box not visible');
  want(st.styleBtn, 'map style button not visible');
  want(!st.picker, 'Map Select is open on load (should only open on first run)');
  want(!st.overflowX, 'page scrolls sideways');
  if (dev.name === 'pc') {
    want(st.dirBtn, 'PC directions button not visible');
    want(st.geo === 0, `PC asked for location on load (${st.geo} calls)`);
  } else {
    want(!st.dirBtn, 'directions button showing on phone');
  }

  // open and close Map Select, which rebuilds nothing but touches a lot of UI
  await page.click('#styleBtn');
  const opened = await page.waitForSelector('#picker:not([hidden])', { timeout: 3000 }).then(() => true, () => false);
  want(opened, 'Map Select did not open');
  if (opened) { await page.click('#pkBack'); await page.waitForTimeout(400); }

  await mkdir(path.join(OUT, dev.name), { recursive: true });
  await page.screenshot({ path: path.join(OUT, dev.name, style.name + '.png') });
  await ctx.close();
  return { name, problems, hosts: [...seen] };
}

// Every font folder needs all 256 glyph ranges, or MapLibre drops whole tiles.
async function checkFonts() {
  const problems = [];
  const dir = path.join(ROOT, 'fonts');
  for (const d of await readdir(dir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const missing = [];
    for (let i = 0; i < 256; i++) {
      const f = `${i * 256}-${i * 256 + 255}.pbf`;
      if (!existsSync(path.join(dir, d.name, f))) missing.push(f);
    }
    if (missing.length) problems.push(`fonts/${d.name}: missing ${missing.length} glyph ranges (first: ${missing[0]})`);
  }
  return problems;
}

const srv = await serve();
const origin = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
let failed = 0;
const fontProblems = await checkFonts();
console.log(fontProblems.length ? `FAIL  fonts\n      ${fontProblems.join('\n      ')}` : 'ok    fonts (all glyph ranges present)');
failed += fontProblems.length ? 1 : 0;
for (const dev of DEVICES) for (const style of STYLES) {
  let r;
  try { r = await runCase(browser, origin, dev, style); }
  catch (e) { r = { name: `${dev.name}/${style.name}`, problems: [`test crashed: ${e.message.split('\n')[0]}`] }; }
  if (r.problems.length) { failed++; console.log(`FAIL  ${r.name}\n      ${r.problems.join('\n      ')}`); }
  else console.log(`ok    ${r.name}`);
}
await browser.close();
srv.close();
console.log(failed ? `\n${failed} check(s) failed. Screenshots in tests/out/` : `\nAll good. Screenshots in tests/out/`);
process.exit(failed ? 1 : 0);
