(() => {
'use strict';

// ---------- config ----------
const ROUTERS = {
  car: 'https://routing.openstreetmap.de/routed-car/route/v1/driving/',
  foot: 'https://routing.openstreetmap.de/routed-foot/route/v1/driving/'
};
const PHOTON = 'https://photon.komoot.io';
const DEFAULT_CENTER = [-0.1276, 51.5072];
const LS_KEY = 'vimap.blips.v1';
const LS_VIEW = 'vimap.view.v1';

// ---------- helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const toRad = d => d * Math.PI / 180;
function haversine(a, b) {
  const R = 6371000, dLat = toRad(b[1] - a[1]), dLon = toRad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function fmtDist(m) {
  const yd = m * 1.09361;
  if (yd < 50) return 'Now';
  if (yd < 1000) return Math.round(yd / 10) * 10 + ' yd';
  const mi = m / 1609.34;
  return (mi < 10 ? mi.toFixed(1) : Math.round(mi)) + ' mi';
}
function fmtTime(s) {
  const m = Math.round(s / 60);
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
}
let toastT;
function toast(msg, ms = 2600) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
}
// distance from point p to segment ab in metres (local equirectangular)
function distToSeg(p, a, b) {
  const k = Math.cos(toRad(p[1])) * 111320, kl = 110540;
  const ax = (a[0] - p[0]) * k, ay = (a[1] - p[1]) * kl, bx = (b[0] - p[0]) * k, by = (b[1] - p[1]) * kl;
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  let t = L ? -(ax * dx + ay * dy) / L : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

// ---------- icons ----------
const BLIP_TYPES = {
  home:  { label: 'Home',   color: '#3fd6e8', path: '<path d="M8 17l8-7 8 7v8h-5v-5h-6v5H8z" fill="#fff"/>' },
  work:  { label: 'Work',   color: '#ffb36b', path: '<rect x="9" y="12" width="14" height="10" rx="1.5" fill="#fff"/><rect x="13" y="9" width="6" height="4" rx="1" fill="none" stroke="#fff" stroke-width="2"/>' },
  food:  { label: 'Food',   color: '#ff4fa3', path: '<path d="M10 8v7a3 3 0 003 3v6h2V8h-1v7h-1V8h-1v7h-1V8zM19 8c2 0 3 3 3 6h-2v10h-2V8z" fill="#fff"/>' },
  fuel:  { label: 'Fuel',   color: '#7ee36b', path: '<rect x="9" y="9" width="9" height="15" rx="1.5" fill="#fff"/><rect x="11" y="11" width="5" height="4" fill="#222"/><path d="M18 13l3 2v7a1.5 1.5 0 003 0v-9l-3-3" fill="none" stroke="#fff" stroke-width="1.8"/>' },
  friend:{ label: 'Friend', color: '#b44cff', path: '<circle cx="16" cy="12" r="4" fill="#fff"/><path d="M9 24c0-4 3-6 7-6s7 2 7 6z" fill="#fff"/>' },
  shop:  { label: 'Shop',   color: '#ffd84f', path: '<path d="M10 13h12l-1 11H11z" fill="#fff"/><path d="M13 13v-2a3 3 0 016 0v2" fill="none" stroke="#fff" stroke-width="2"/>' },
  star:  { label: 'Star',   color: '#ff7a59', path: '<path d="M16 8l2.4 5 5.4.6-4 3.7 1.1 5.4L16 20l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" fill="#fff"/>' },
  car:   { label: 'Car',    color: '#5b8cff', path: '<path d="M9 19l2-5h10l2 5v4h-2v-1H11v1H9z" fill="#fff"/><circle cx="12" cy="20" r="1.2" fill="#222"/><circle cx="20" cy="20" r="1.2" fill="#222"/>' }
};
const blipSvg = t => {
  const b = BLIP_TYPES[t] || BLIP_TYPES.star;
  return `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="${b.color}" stroke="#14092a" stroke-width="2.5"/>${b.path}</svg>`;
};
const ARROWS = {
  straight: '<path d="M16 4l7 9h-5v15h-4V13H9z" fill="#fff"/>',
  left: '<path d="M4 12l9-7v5h7a6 6 0 016 6v12h-4V16a2 2 0 00-2-2h-7v5z" fill="#fff"/>',
  right: '<path d="M28 12l-9-7v5h-7a6 6 0 00-6 6v12h4V16a2 2 0 012-2h7v5z" fill="#fff"/>',
  uturn: '<path d="M10 28V12a6 6 0 0112 0v6h4l-6 8-6-8h4v-6a2 2 0 00-4 0v16z" fill="#fff"/>',
  flag: '<path d="M8 4v24h3V18h12l-3-5 3-5H11V4z" fill="#fff"/>',
  round: '<circle cx="16" cy="14" r="6" fill="none" stroke="#fff" stroke-width="3"/><path d="M16 20v8" stroke="#fff" stroke-width="3"/>'
};
const arrowSvg = k => `<svg viewBox="0 0 32 32">${ARROWS[k] || ARROWS.straight}</svg>`;

// ---------- state ----------
const S = {
  pos: null, acc: null, heading: 0, speed: 0,
  follow: true, mode: 'drive', profile: 'car',
  dest: null, route: null, stepIdx: 0, lastReroute: 0, routing: false,
  blips: store.get(LS_KEY, []),
  ctxLngLat: null, editing: null
};

// ---------- maps ----------
const saved = store.get(LS_VIEW, null);
const map = new maplibregl.Map({
  container: 'map',
  style: makeViStyle(false),
  center: saved?.c || DEFAULT_CENTER,
  zoom: saved?.z ?? 15.5,
  pitch: 60, bearing: 0, maxPitch: 75,
  attributionControl: false,
  dragRotate: true, touchPitch: true
});
map.addControl(new maplibregl.AttributionControl({
  compact: true,
  customAttribution: '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'
}));

const mini = new maplibregl.Map({
  container: 'mini', style: makeViStyle(true),
  center: map.getCenter(), zoom: 14, interactive: false, attributionControl: false
});

function addRouteLayers(m, big) {
  if (m.getSource('route')) return;
  m.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  m.addLayer({ id: 'route-glow', type: 'line', source: 'route',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#c45bff', 'line-width': big ? 22 : 12, 'line-blur': big ? 10 : 5, 'line-opacity': 0.6 } });
  m.addLayer({ id: 'route-line', type: 'line', source: 'route',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#e98bff', 'line-width': big ? 7 : 5 } });
}
map.on('load', () => {
  addRouteLayers(map, true);
  // move route under 3D buildings so buildings occlude it naturally
  try { map.moveLayer('route-glow', 'buildings-3d'); map.moveLayer('route-line', 'buildings-3d'); } catch {}
  try { map.setSky && map.setSky({ 'sky-color': '#2a0f4a', 'horizon-color': '#ff7ab8', 'fog-color': '#3a1460',
    'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.85, 'atmosphere-blend': 0.8 }); } catch {}
  if (S.route) drawRoute();
});
mini.on('load', () => { addRouteLayers(mini, false); if (S.route) drawRoute(); });
map.on('error', e => { if (e?.error?.status === 0 || /Failed to fetch/.test(e?.error?.message || '')) toast('Map data not loading. Check your connection.'); });

// ---------- markers ----------
const playerEl = document.createElement('div');
playerEl.className = 'player';
playerEl.innerHTML = '<svg viewBox="0 0 32 32"><path d="M16 2l11 27-11-6-11 6z" fill="#fff" stroke="#ff4fa3" stroke-width="2" stroke-linejoin="round"/></svg>';
const player = new maplibregl.Marker({ element: playerEl, rotationAlignment: 'map', pitchAlignment: 'map' });

const wpEl = document.createElement('div');
wpEl.className = 'wpMark';
wpEl.innerHTML = '<svg viewBox="0 0 32 32"><path d="M16 2l10 14-10 14L6 16z" fill="#b44cff" stroke="#fff" stroke-width="2"/></svg>';
const wpMarker = new maplibregl.Marker({ element: wpEl });
const wpMini = new maplibregl.Marker({ element: (() => { const e = document.createElement('div'); e.style.cssText = 'width:12px;height:12px;background:#b44cff;border:2px solid #fff;transform:rotate(45deg)'; return e; })() });

let blipMarkers = [];
function renderBlips() {
  blipMarkers.forEach(m => m.remove()); blipMarkers = [];
  S.blips.forEach(b => {
    const el = document.createElement('div'); el.className = 'blip'; el.innerHTML = blipSvg(b.type); el.title = b.name;
    el.addEventListener('click', ev => { ev.stopPropagation(); openBlipMenu(b); });
    blipMarkers.push(new maplibregl.Marker({ element: el }).setLngLat(b.ll).addTo(map));
    const me = document.createElement('div'); me.style.cssText = 'width:16px;height:16px'; me.innerHTML = blipSvg(b.type);
    blipMarkers.push(new maplibregl.Marker({ element: me }).setLngLat(b.ll).addTo(mini));
  });
  const list = $('blipList');
  list.innerHTML = S.blips.length ? S.blips.map((b, i) =>
    `<li data-i="${i}"><span class="bl">${blipSvg(b.type)}</span><span>${esc(b.name)}</span>` +
    `<button data-go="${i}" title="Route here">GO</button><button data-edit="${i}" title="Edit">✎</button></li>`).join('')
    : '<li class="empty">No blips yet.</li>';
}
$('blipList').addEventListener('click', e => {
  const go = e.target.closest('[data-go]'), ed = e.target.closest('[data-edit]'), li = e.target.closest('li[data-i]');
  if (go) { const b = S.blips[+go.dataset.go]; setDest(b.ll, b.name); return; }
  if (ed) { openDialog(S.blips[+ed.dataset.edit]); return; }
  if (li) { const b = S.blips[+li.dataset.i]; S.follow = false; updateFollowBtn(); map.flyTo({ center: b.ll, zoom: 16 }); }
});
function saveBlips() { store.set(LS_KEY, S.blips); renderBlips(); }
function openBlipMenu(b) {
  showCtx(map.project(b.ll), b.ll, b);
}

// ---------- location ----------
function onPos(p) {
  const ll = [p.coords.longitude, p.coords.latitude];
  const first = !S.pos;
  S.pos = ll; S.acc = p.coords.accuracy;
  if (p.coords.speed != null && !isNaN(p.coords.speed)) S.speed = p.coords.speed;
  if (p.coords.heading != null && !isNaN(p.coords.heading) && S.speed > 1.5) S.heading = p.coords.heading;
  player.setLngLat(ll).setRotation(S.heading);
  if (first) { player.addTo(map); toast('Location locked'); }
  $('speedVal').textContent = Math.round(S.speed * 2.23694);
  if (first || S.follow) followCamera(first);
  if (S.route) progress();
}
function onPosErr(err) {
  if (err.code === 1) toast('Location blocked. Allow it in your browser to use GPS.', 4500);
  else toast('Waiting for GPS signal...');
}
if ('geolocation' in navigator) {
  navigator.geolocation.watchPosition(onPos, onPosErr, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
} else toast('This browser has no location support.');

// compass heading when stationary (phones)
function onOrient(e) {
  let h = null;
  if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
  else if (e.absolute && typeof e.alpha === 'number') h = 360 - e.alpha;
  if (h == null || S.speed > 1.5) return;
  S.heading = h;
  if (S.pos) player.setRotation(h);
}
if ('ondeviceorientationabsolute' in window) window.addEventListener('deviceorientationabsolute', onOrient);
else window.addEventListener('deviceorientation', onOrient);
// iOS needs a tap to grant compass
document.addEventListener('click', function askIOS() {
  document.removeEventListener('click', askIOS);
  if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function')
    DeviceOrientationEvent.requestPermission().catch(() => {});
}, { once: true });

let lastCam = 0;
function followCamera(instant) {
  if (!S.pos) return;
  const now = performance.now();
  if (!instant && now - lastCam < 250) return;
  lastCam = now;
  const drive = S.mode === 'drive';
  map.easeTo({
    center: S.pos,
    bearing: drive ? S.heading : map.getBearing(),
    pitch: drive ? 60 : map.getPitch(),
    zoom: instant ? 16.5 : map.getZoom(),
    offset: drive ? [0, Math.min(140, window.innerHeight * 0.18)] : [0, 0],
    duration: instant ? 0 : 900, essential: true
  });
}

// keep radar in sync with the main map
function syncMini() {
  const c = S.pos && S.follow ? S.pos : map.getCenter().toArray();
  const brg = S.mode === 'drive' ? (S.follow && S.pos ? S.heading : map.getBearing()) : 0;
  mini.jumpTo({ center: c, bearing: brg, zoom: Math.max(3, Math.min(map.getZoom() - 1.6, 15.5)) });
  $('radarN').style.transform = `translateX(-50%) rotate(${-brg}deg)`;
  $('radarPlayer').style.transform = `translate(-50%,-60%) rotate(${S.pos && S.follow ? 0 : (S.heading - brg)}deg)`;
}
map.on('move', syncMini);

// user drags = stop following
map.on('dragstart', () => { S.follow = false; updateFollowBtn(); });
function updateFollowBtn() { $('recenter').classList.toggle('on', S.follow); }
$('recenter').addEventListener('click', () => {
  if (!S.pos) { toast('No GPS fix yet'); return; }
  S.follow = true; updateFollowBtn(); followCamera(false);
});
updateFollowBtn();

// remember view
map.on('moveend', () => {
  store.set(LS_VIEW, { c: map.getCenter().toArray(), z: map.getZoom() });
  areaLookup();
});

// ---------- area name (reverse geocode) ----------
let areaT, lastArea = 0, areaAbort;
function areaLookup() {
  clearTimeout(areaT);
  areaT = setTimeout(async () => {
    if (Date.now() - lastArea < 4000) return;
    lastArea = Date.now();
    const c = S.pos && S.follow ? S.pos : map.getCenter().toArray();
    try {
      areaAbort?.abort(); areaAbort = new AbortController();
      const r = await fetch(`${PHOTON}/reverse?lon=${c[0]}&lat=${c[1]}&limit=1`, { signal: areaAbort.signal });
      const j = await r.json(); const p = j.features?.[0]?.properties;
      if (!p) return;
      $('areaName').textContent = p.district || p.locality || p.city || p.county || p.state || p.name || 'Unknown';
      $('areaSub').textContent = p.street || (p.city && p.city !== $('areaName').textContent ? p.city : p.country) || '';
    } catch {}
  }, 600);
}

// ---------- search ----------
let searchT, searchAbort, results = [], selIdx = -1;
$('search').addEventListener('input', e => {
  clearTimeout(searchT);
  const q = e.target.value.trim();
  if (q.length < 2) { hideResults(); return; }
  searchT = setTimeout(() => doSearch(q), 300);
});
$('search').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!results.length) return;
    selIdx = (selIdx + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length; paintResults();
  } else if (e.key === 'Enter') {
    e.preventDefault(); pickResult(selIdx >= 0 ? selIdx : 0);
  } else if (e.key === 'Escape') { hideResults(); e.target.blur(); }
});
async function doSearch(q) {
  const c = S.pos || map.getCenter().toArray();
  try {
    searchAbort?.abort(); searchAbort = new AbortController();
    const r = await fetch(`${PHOTON}/api/?q=${encodeURIComponent(q)}&limit=7&lon=${c[0]}&lat=${c[1]}`, { signal: searchAbort.signal });
    const j = await r.json();
    results = (j.features || []).map(f => {
      const p = f.properties;
      const name = p.name || [p.housenumber, p.street].filter(Boolean).join(' ') || p.city || 'Place';
      const sub = [p.housenumber && p.name ? null : null, p.street, p.city || p.county, p.country].filter(Boolean)
        .filter(v => v !== name).join(', ');
      return { name, sub, ll: f.geometry.coordinates };
    });
    selIdx = -1; paintResults();
  } catch (err) { if (err.name !== 'AbortError') toast('Search failed. Check your connection.'); }
}
function paintResults() {
  const ul = $('results');
  if (!results.length) { ul.innerHTML = '<li><small>No results</small></li>'; ul.classList.add('show'); return; }
  ul.innerHTML = results.map((r, i) => {
    const d = S.pos ? `${fmtDist(haversine(S.pos, r.ll))} · ` : '';
    return `<li data-i="${i}" class="${i === selIdx ? 'on' : ''}">${esc(r.name)}<small>${esc(d + r.sub)}</small></li>`;
  }).join('');
  ul.classList.add('show');
}
$('results').addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) pickResult(+li.dataset.i); });
function pickResult(i) {
  const r = results[i]; if (!r) return;
  hideResults(); $('search').value = r.name; $('search').blur();
  setDest(r.ll, r.name);
}
function hideResults() { $('results').classList.remove('show'); }
document.addEventListener('pointerdown', e => { if (!e.target.closest('#searchWrap')) hideResults(); });

// ---------- routing ----------
async function setDest(ll, name) {
  S.dest = { ll, name: name || 'Waypoint' };
  wpMarker.setLngLat(ll).addTo(map); wpMini.setLngLat(ll).addTo(mini);
  renderWp();
  if (!S.pos) {
    toast('Waypoint set. Route starts once GPS locks on.');
    S.follow = false; updateFollowBtn();
    map.flyTo({ center: ll, zoom: 15 });
    return;
  }
  await route();
  if (S.route) {
    // show the whole trip, then follow
    S.follow = false; updateFollowBtn();
    const bb = S.route.coords.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(S.route.coords[0], S.route.coords[0]));
    map.fitBounds(bb, { padding: { top: 140, bottom: 120, left: 60, right: 60 }, pitch: 0, bearing: 0, duration: 1200, maxZoom: 16 });
    setTimeout(() => { if (S.mode === 'drive' && S.route) { S.follow = true; updateFollowBtn(); followCamera(false); } }, 3000);
  }
}
async function route() {
  if (!S.dest || !S.pos || S.routing) return;
  S.routing = true;
  try {
    const url = `${ROUTERS[S.profile]}${S.pos[0]},${S.pos[1]};${S.dest.ll[0]},${S.dest.ll[1]}?overview=full&geometries=geojson&steps=true`;
    const r = await fetch(url); const j = await r.json();
    if (j.code !== 'Ok' || !j.routes?.length) { toast('No route found to there.'); S.route = null; drawRoute(); return; }
    const rt = j.routes[0];
    S.route = {
      coords: rt.geometry.coordinates, dist: rt.distance, dur: rt.duration,
      steps: rt.legs.flatMap(l => l.steps)
    };
    S.stepIdx = 0; S.lastReroute = Date.now();
    drawRoute(); progress();
  } catch { toast('Routing server not responding. Try again in a moment.'); }
  finally { S.routing = false; }
}
function drawRoute() {
  const data = { type: 'FeatureCollection', features: S.route ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: S.route.coords }, properties: {} }] : [] };
  [map, mini].forEach(m => m.getSource('route')?.setData(data));
  $('nav').hidden = !S.route;
  renderWp();
}
function clearRoute() {
  S.dest = null; S.route = null; wpMarker.remove(); wpMini.remove(); drawRoute();
  $('search').value = '';
}

function stepText(st) {
  const m = st.maneuver, road = st.name || st.ref || '';
  const mod = m.modifier || '';
  const dir = mod.includes('left') ? 'left' : mod.includes('right') ? 'right' : mod === 'uturn' ? 'uturn' : 'straight';
  let txt;
  switch (m.type) {
    case 'arrive': return { arrow: 'flag', txt: 'Arrive at ' + S.dest.name };
    case 'depart': txt = 'Head ' + (road ? 'along ' + road : 'off'); break;
    case 'roundabout': case 'rotary':
      return { arrow: 'round', txt: `Roundabout, take exit ${m.exit || 1}${road ? ' onto ' + road : ''}` };
    case 'merge': txt = 'Merge' + (road ? ' onto ' + road : ''); break;
    case 'on ramp': txt = 'Take the slip road' + (road ? ' to ' + road : ''); break;
    case 'off ramp': txt = 'Exit' + (road ? ' to ' + road : ''); break;
    case 'fork': txt = `Keep ${dir === 'straight' ? 'ahead' : dir}` + (road ? ' to ' + road : ''); break;
    default:
      txt = dir === 'straight' ? 'Continue' : dir === 'uturn' ? 'Make a U-turn' :
        `${mod.includes('slight') ? 'Bear' : 'Turn'} ${dir}`;
      if (road) txt += ' onto ' + road;
  }
  return { arrow: dir, txt };
}

function progress() {
  const R = S.route; if (!R || !S.pos) return;
  // how far are we from the line? find nearest segment
  let best = Infinity, bestI = 0;
  for (let i = 0; i < R.coords.length - 1; i++) {
    const d = distToSeg(S.pos, R.coords[i], R.coords[i + 1]);
    if (d < best) { best = d; bestI = i; }
  }
  if (best > 60 && Date.now() - S.lastReroute > 8000) { toast('Recalculating...'); S.lastReroute = Date.now(); route(); return; }
  // remaining distance along line
  let remain = haversine(S.pos, R.coords[bestI + 1] || R.coords[bestI]);
  for (let i = bestI + 1; i < R.coords.length - 1; i++) remain += haversine(R.coords[i], R.coords[i + 1]);
  // advance step when close to its manoeuvre
  while (S.stepIdx < R.steps.length - 1) {
    const st = R.steps[S.stepIdx + 1];
    const passed = haversine(S.pos, st.maneuver.location) < 25;
    // or the step's manoeuvre lies behind us on the line
    const idx = nearestIdx(R.coords, st.maneuver.location);
    if (passed || idx < bestI) S.stepIdx++; else break;
  }
  const next = R.steps[Math.min(S.stepIdx + 1, R.steps.length - 1)];
  const { arrow, txt } = stepText(next);
  $('navArrow').innerHTML = arrowSvg(arrow);
  $('navDist').textContent = fmtDist(haversine(S.pos, next.maneuver.location));
  $('navInstr').textContent = txt;
  const eta = R.dur * (remain / Math.max(R.dist, 1));
  const at = new Date(Date.now() + eta * 1000);
  $('navEta').innerHTML = `${esc(fmtDist(remain))}<br>${esc(fmtTime(eta))} · ${at.getHours().toString().padStart(2, '0')}:${at.getMinutes().toString().padStart(2, '0')}`;
  if (remain < 30) { toast('You have arrived at ' + S.dest.name, 4000); clearRoute(); }
}
const idxCache = new WeakMap();
function nearestIdx(coords, ll) {
  let m = idxCache.get(ll); if (m != null) return m;
  let best = Infinity, bi = 0;
  for (let i = 0; i < coords.length; i++) { const d = Math.abs(coords[i][0] - ll[0]) + Math.abs(coords[i][1] - ll[1]); if (d < best) { best = d; bi = i; } }
  idxCache.set(ll, bi); return bi;
}

function renderWp() {
  const box = $('wpBox');
  if (!S.dest) { box.innerHTML = '<p class="hint">No waypoint set. Search for somewhere or right click the map.</p>'; return; }
  const info = S.route ? `${fmtDist(S.route.dist)} · ${fmtTime(S.route.dur)}` : (S.pos ? 'Routing...' : 'Waiting for GPS');
  box.innerHTML = `<div class="wp"><b>${esc(S.dest.name)}</b><small>${esc(info)}</small>
    <div class="r"><button class="btn" id="wpGo">Go</button><button class="btn ghost" id="wpClear">Clear</button></div></div>`;
  $('wpGo').onclick = () => { setMode('drive'); S.follow = true; updateFollowBtn(); followCamera(false); };
  $('wpClear').onclick = clearRoute;
}

// ---------- profile ----------
$('profileBtn').addEventListener('click', () => {
  S.profile = S.profile === 'car' ? 'foot' : 'car';
  $('profileBtn').textContent = S.profile === 'car' ? 'CAR' : 'WALK';
  toast(S.profile === 'car' ? 'Driving directions' : 'Walking directions');
  if (S.dest) route();
});

// ---------- pause map mode ----------
function setMode(m) {
  S.mode = m;
  document.body.classList.toggle('pause', m === 'pause');
  document.body.classList.toggle('drive', m === 'drive');
  $('modeBtn').textContent = m === 'pause' ? 'BACK' : 'MAP';
  if (m === 'pause') {
    S.follow = false; updateFollowBtn();
    map.easeTo({ pitch: 0, bearing: 0, zoom: Math.min(map.getZoom(), 14), offset: [0, 0], duration: 700 });
  } else {
    if (S.pos) { S.follow = true; updateFollowBtn(); followCamera(false); }
    else map.easeTo({ pitch: 60, duration: 700 });
  }
}
$('modeBtn').addEventListener('click', () => setMode(S.mode === 'pause' ? 'drive' : 'pause'));
document.addEventListener('keydown', e => {
  if (e.target.matches('input')) return;
  const k = e.key.toLowerCase();
  if (k === 'm' || (k === 'escape' && $('dlgBack').hidden && $('ctx').hidden)) setMode(S.mode === 'pause' ? 'drive' : 'pause');
  else if (k === 'escape') { hideCtx(); closeDialog(); }
  else if (k === 'c') $('recenter').click();
  else if (k === 'x') clearRoute();
  else if (k === '/') { e.preventDefault(); $('search').focus(); }
});

// ---------- context menu (right click / long press) ----------
function showCtx(pt, ll, blip) {
  S.ctxLngLat = ll; S.ctxBlip = blip || null;
  const c = $('ctx');
  c.querySelector('[data-a=blip]').textContent = blip ? 'Edit blip' : 'Add blip here';
  c.hidden = false;
  const r = c.getBoundingClientRect();
  c.style.left = Math.min(pt.x, innerWidth - r.width - 8) + 'px';
  c.style.top = Math.min(pt.y, innerHeight - r.height - 8) + 'px';
}
function hideCtx() { $('ctx').hidden = true; }
map.on('contextmenu', e => { e.preventDefault(); showCtx(e.point, e.lngLat.toArray()); });
let lp;
map.on('touchstart', e => {
  if (e.originalEvent.touches.length !== 1) return;
  clearTimeout(lp);
  lp = setTimeout(() => showCtx(e.point, e.lngLat.toArray()), 550);
});
['touchend', 'touchmove', 'touchcancel', 'movestart'].forEach(ev => map.on(ev, () => clearTimeout(lp)));
map.on('click', hideCtx);
$('ctx').addEventListener('click', e => {
  const a = e.target.dataset.a; if (!a) return;
  hideCtx();
  if (a === 'wp') setDest(S.ctxLngLat, S.ctxBlip?.name);
  if (a === 'blip') openDialog(S.ctxBlip, S.ctxLngLat);
});

// ---------- blip dialog ----------
let dlgType = 'star';
$('blipTypes').innerHTML = Object.entries(BLIP_TYPES).map(([k, v]) =>
  `<button type="button" data-t="${k}">${blipSvg(k)}${esc(v.label)}</button>`).join('');
$('blipTypes').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  dlgType = b.dataset.t; paintTypes();
});
function paintTypes() { $('blipTypes').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === dlgType)); }
function openDialog(blip, ll) {
  S.editing = blip || { ll, name: '', type: 'star', id: Date.now() };
  dlgType = S.editing.type;
  $('dlgTitle').textContent = blip ? 'Edit blip' : 'New blip';
  $('blipName').value = S.editing.name;
  $('blipDel').hidden = !blip;
  paintTypes(); $('dlgBack').hidden = false;
  setTimeout(() => $('blipName').focus(), 50);
}
function closeDialog() { $('dlgBack').hidden = true; S.editing = null; }
$('blipCancel').onclick = closeDialog;
$('dlgBack').addEventListener('click', e => { if (e.target.id === 'dlgBack') closeDialog(); });
$('blipDel').onclick = () => {
  S.blips = S.blips.filter(b => b.id !== S.editing.id); saveBlips(); closeDialog(); toast('Blip removed');
};
$('dlg').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('blipName').value.trim(); if (!name) return;
  const b = S.editing; b.name = name; b.type = dlgType;
  if (!S.blips.includes(b)) S.blips.push(b);
  saveBlips(); closeDialog(); toast('Blip saved');
});

// ---------- go ----------
renderBlips(); renderWp(); syncMini(); areaLookup();
if (location.protocol === 'file:') toast('Open with start.bat for GPS to work', 5000);
else if (!isSecureContext) toast('Live location needs HTTPS. See README.', 5000);
})();
