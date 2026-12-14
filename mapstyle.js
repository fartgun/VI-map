// Map styles for VI Map, on OpenFreeMap vector tiles (OpenStreetMap / OpenMapTiles schema).
// Labels use our own glyph files in /fonts (Transport Heavy for UK, Bebas Neue for VI).
(function () {
// street furniture and other clutter we never draw as places
const POI_SKIP = ['bollard', 'gate', 'waste_basket', 'telephone', 'recycling', 'shelter', 'bench', 'drinking_water', 'lift_gate',
  'toilets', 'information', 'parking', 'bicycle_parking', 'motorcycle_parking', 'post_box', 'vending', 'atm', 'charging_station', 'office'];
const FONT_URL = new URL('fonts/', location.href).href + '{fontstack}/{range}.pbf';

const THEMES = [
  {
    id: 'uk', name: 'UK Roads', ui: 'uk', font: 'Transport Heavy', upper: false, day: true,
    c: {
      land: '#f4f2ec', res: '#ebe7de', park: '#cfe5bf', wood: '#b9d9a4', grass: '#dcebcc', sand: '#f3e6bd',
      water: '#9ccbe8', waterEdge: '#7fb6db', river: '#9ccbe8', aero: '#e4e0d6', rail: '#9b968c', path: '#bdb6a8',
      minor: '#ffffff', minorCase: '#c9c2b5',
      tertiary: '#ffe27a', tertiaryCase: '#c7a93f',
      secondary: '#f7a93b', secondaryCase: '#b8741a',
      primary: '#e2463b', primaryCase: '#9c2a22',
      trunk: '#14874a', trunkCase: '#0b5a30',
      motorway: '#2f7fd0', motorwayCase: '#174f8c',
      bld: ['#e2ddd3', '#d6d0c4', '#c9c2b4', '#bdb5a6'], bldOpacity: 0.95,
      label: '#1b1b1b', halo: '#ffffff', roadLabel: '#2b2b2b', waterLabel: '#2f6f9e', boundary: '#8f7aa8',
      route: '#7b2ff7', routeCase: '#ffffff',
      sky: { 'sky-color': '#a9d4f2', 'horizon-color': '#eef3f6', 'fog-color': '#eef0f0',
        'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85, 'atmosphere-blend': 0.6 },
      light: '#ffffff'
    }
  },
  {
    id: 'vi-night', name: 'VI Night', ui: 'gta', font: 'Bebas Neue', upper: true, day: false,
    c: {
      land: '#1f1c4e', res: '#211e52', park: '#13695a', wood: '#11604f', grass: '#13695a', sand: '#2f2b62',
      water: '#3c3b8c', waterEdge: '#4b4aa0', river: '#3c3b8c', aero: '#26235a', rail: '#55588a', path: '#6d7099',
      minor: '#8d92b6', minorCase: null,
      tertiary: '#8d92b6', tertiaryCase: null,
      secondary: '#9a9fc2', secondaryCase: null,
      primary: '#a3a8c9', primaryCase: null,
      trunk: '#aab0d0', trunkCase: null,
      motorway: '#b4b9d8', motorwayCase: null,
      bld: ['#5b6cb2', '#6274bb', '#6b7fc4', '#7489cf'], bldOpacity: 1,
      label: '#ffffff', halo: '#000000', roadLabel: '#ffffff', waterLabel: '#ffffff', boundary: '#8d92b6',
      route: '#ff6fa8', routeCase: '#ffffff',
      sky: { 'sky-color': '#0b0a26', 'horizon-color': '#3a3780', 'fog-color': '#26235e',
        'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.8, 'atmosphere-blend': 0.6 },
      light: '#ffffff'
    }
  },
  {
    id: 'vi-day', name: 'VI Day', ui: 'gta', font: 'Bebas Neue', upper: true, day: true,
    c: {
      land: '#bfdca5', res: '#cfe2b8', park: '#93c97a', wood: '#7fbd6a', grass: '#a6d38f', sand: '#ecdcaa',
      water: '#4fa9dc', waterEdge: '#3f97cc', river: '#4fa9dc', aero: '#d6dcc4', rail: '#8e9686', path: '#e9eedd',
      minor: '#ffffff', minorCase: '#a9b896',
      tertiary: '#ffffff', tertiaryCase: '#a9b896',
      secondary: '#ffffff', secondaryCase: '#98a885',
      primary: '#fff6d6', primaryCase: '#98a885',
      trunk: '#fff0b8', trunkCase: '#8f9c7a',
      motorway: '#ffe58a', motorwayCase: '#8f9c7a',
      bld: ['#f2efe4', '#ebe6d8', '#e2dccb', '#d8d1be'], bldOpacity: 1,
      label: '#ffffff', halo: '#000000', roadLabel: '#ffffff', waterLabel: '#ffffff', boundary: '#6e7f63',
      route: '#ff4f9a', routeCase: '#ffffff',
      sky: { 'sky-color': '#6fbfec', 'horizon-color': '#f3f0dc', 'fog-color': '#e8eedb',
        'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85, 'atmosphere-blend': 0.6 },
      light: '#fffaf0'
    }
  }
];

function makeStyle(theme, mini) {
  const C = theme.c, F = [theme.font];
  const cls = (...v) => ['match', ['get', 'class'], v, true, false];
  const w = (a, b, c) => ['interpolate', ['exponential', 1.6], ['zoom'], 6, a, 12, b, 18, c];
  const name = ['coalesce', ['get', 'name:latin'], ['get', 'name']];
  const txt = theme.upper ? ['upcase', name] : name;
  const road = (id, classes, minzoom, color, casing, width) => {
    const out = [];
    if (casing) out.push({ id: id + '-case', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom,
      filter: cls(...classes), layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': casing, 'line-width': w(width[0] + 0.8, width[1] + 1.6, width[2] + 3.5) } });
    out.push({ id, type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom,
      filter: cls(...classes), layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-width': w(...width) } });
    return out;
  };

  const layers = [
    { id: 'bg', type: 'background', paint: { 'background-color': C.land } },
    { id: 'landuse-res', type: 'fill', source: 'omt', 'source-layer': 'landuse',
      filter: cls('residential', 'suburb', 'neighbourhood', 'commercial', 'industrial', 'retail'), paint: { 'fill-color': C.res } },
    { id: 'landcover-wood', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: cls('wood', 'forest'), paint: { 'fill-color': C.wood } },
    { id: 'landcover-grass', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: cls('grass', 'farmland', 'wetland'), paint: { 'fill-color': C.grass } },
    { id: 'landcover-sand', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: cls('sand', 'beach'), paint: { 'fill-color': C.sand } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': C.park } },
    { id: 'landuse-green', type: 'fill', source: 'omt', 'source-layer': 'landuse',
      filter: cls('cemetery', 'pitch', 'playground', 'garden', 'stadium'), paint: { 'fill-color': C.park } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': C.water } },
    { id: 'water-edge', type: 'line', source: 'omt', 'source-layer': 'water', paint: { 'line-color': C.waterEdge, 'line-width': 1.2 } },
    { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway',
      paint: { 'line-color': C.river, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 16, 4] } },
    { id: 'aeroway', type: 'fill', source: 'omt', 'source-layer': 'aeroway', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': C.aero } },
    { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11,
      filter: cls('rail', 'transit'), paint: { 'line-color': C.rail, 'line-width': 1.5, 'line-dasharray': [3, 2] } },
    { id: 'road-path', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 15,
      filter: cls('path'), paint: { 'line-color': C.path, 'line-width': 1.2, 'line-dasharray': [2, 1.5] } },
    ...road('road-minor', ['minor', 'service', 'track'], 12, C.minor, C.minorCase, [0.4, 1.4, 12]),
    ...road('road-tertiary', ['tertiary'], 10, C.tertiary, C.tertiaryCase, [0.5, 1.8, 14]),
    ...road('road-secondary', ['secondary'], 8, C.secondary, C.secondaryCase, [0.5, 2, 15]),
    ...road('road-primary', ['primary'], 6, C.primary, C.primaryCase, [0.6, 2.4, 17]),
    ...road('road-trunk', ['trunk'], 5, C.trunk, C.trunkCase, [0.7, 2.7, 19]),
    ...road('road-motorway', ['motorway'], 4, C.motorway, C.motorwayCase, [0.9, 3, 21]),
    { id: 'boundary', type: 'line', source: 'omt', 'source-layer': 'boundary', filter: ['<=', ['get', 'admin_level'], 2],
      paint: { 'line-color': C.boundary, 'line-width': 1.2, 'line-dasharray': [4, 3] } }
  ];

  if (!mini) {
    const halo = { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': theme.upper ? 2.2 : 1.8 };
    const refOk = ['all', ['has', 'ref'], ['<=', ['length', ['get', 'ref']], 6]];
    const shield = ['case',
      ['==', ['get', 'class'], 'motorway'], 'shield-m',
      ['==', ['get', 'class'], 'trunk'], 'shield-t',
      ['==', ['slice', ['get', 'ref'], 0, 1], 'A'], theme.ui === 'uk' ? 'shield-a' : 'shield-t',
      'shield-b'];
    const shieldInk = ['case',
      ['==', ['get', 'class'], 'motorway'], '#ffffff',
      ['==', ['get', 'class'], 'trunk'], '#ffd200',
      ['==', ['slice', ['get', 'ref'], 0, 1], 'A'], theme.ui === 'uk' ? '#000000' : '#ffd200',
      '#000000'];
    layers.push(
      { id: 'buildings-3d', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 13,
        paint: {
          'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6], 0, C.bld[0], 12, C.bld[1], 40, C.bld[2], 120, C.bld[3]],
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, ['coalesce', ['get', 'render_height'], 6]],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': C.bldOpacity,
          'fill-extrusion-vertical-gradient': true
        } },
      { id: 'road-label', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14,
        filter: ['has', 'name'],
        layout: { 'symbol-placement': 'line', 'text-field': txt, 'text-font': F,
          'text-size': ['interpolate', ['linear'], ['zoom'], 14, theme.upper ? 15 : 12, 18, theme.upper ? 23 : 15], 'text-letter-spacing': theme.upper ? 0.04 : 0.02,
          'text-max-angle': 30, 'symbol-spacing': 350 },
        paint: { ...halo, 'text-color': C.roadLabel } },
      { id: 'road-shield', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 8,
        filter: ['all', refOk, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], true, false]],
        layout: { 'symbol-placement': 'line', 'symbol-spacing': 500, 'text-field': ['get', 'ref'], 'text-font': F,
          'text-size': theme.upper ? 15 : 12, 'text-rotation-alignment': 'viewport', 'icon-rotation-alignment': 'viewport',
          'icon-image': shield, 'icon-text-fit': 'both', 'icon-text-fit-padding': [2, 5, 1, 5] },
        paint: { 'text-color': shieldInk } },
      { id: 'water-label', type: 'symbol', source: 'omt', 'source-layer': 'water_name',
        filter: cls('ocean', 'sea', 'bay', 'lake', 'strait'),
        layout: { 'text-field': theme.upper ? ['upcase', name] : name, 'text-font': F, 'text-size': 15, 'text-letter-spacing': 0.15 },
        paint: { 'text-color': C.waterLabel, 'text-halo-color': theme.upper ? C.halo : C.water, 'text-halo-width': 1.5 } },
      // places: busy streets show everything once you're zoomed in; importance decides who shows first
      ...[[15, 0, 12], [16, 13, 40], [17, 41, 9999]].map(([mz, r0, r1]) => ({
        id: 'poi-' + mz, type: 'symbol', source: 'omt', 'source-layer': 'poi', minzoom: mz,
        filter: ['all', ['>=', ['get', 'rank'], r0], ['<=', ['get', 'rank'], r1], ['has', 'name'],
          ['!', ['match', ['get', 'class'], POI_SKIP, true, false]]],
        layout: { 'icon-image': ['concat', 'poi-', ['get', 'class'], ['case', ['==', ['get', 'class'], 'railway'], ['concat', '-', ['coalesce', ['get', 'subclass'], '']], '']],
          'icon-size': 0.85, 'icon-anchor': 'bottom', 'text-field': txt, 'text-font': F,
          'text-size': theme.upper ? 17 : 12, 'text-max-width': 8,
          'text-variable-anchor': ['top', 'right', 'left', 'bottom'], 'text-radial-offset': 0.4, 'text-justify': 'auto',
          'text-optional': true, 'symbol-sort-key': ['get', 'rank'] },
        paint: halo
      })),
      { id: 'place-small', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: cls('suburb', 'neighbourhood', 'quarter', 'village', 'hamlet'), minzoom: 10,
        layout: { 'text-field': txt, 'text-font': F, 'text-size': theme.upper ? 22 : 14, 'text-letter-spacing': theme.upper ? 0.05 : 0 },
        paint: halo },
      { id: 'place-big', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: cls('city', 'town', 'country', 'state', 'continent'),
        layout: { 'text-field': txt, 'text-font': F,
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 14, 10, theme.upper ? 26 : 20], 'text-letter-spacing': theme.upper ? 0.05 : 0 },
        paint: halo }
    );
  }

  return {
    version: 8,
    glyphs: FONT_URL,
    sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
    light: { anchor: 'viewport', color: C.light, intensity: 0.3, position: [1.3, 210, 35] },
    layers
  };
}

// ---------- images drawn at runtime (shields + POI badges) ----------
const POI = {
  food: 'M7 3v7a2 2 0 002 2v9h2V3h-1v6H9V3H8v6H7zM15 3c2 0 3 3 3 7h-2v11h-2V3z',
  drink: 'M5 3h14l-6 8v7h3v3H8v-3h3v-7z',
  bed: 'M2 6h2.5v7H21a1 1 0 011 1v6h-2.5v-2.5h-15V20H2zM6 9h5v3H6z',
  bag: 'M5 8h14l-1.2 13H6.2zM8.5 8V6.5a3.5 3.5 0 017 0V8h-2V6.5a1.5 1.5 0 00-3 0V8z',
  cart: 'M2 4h3.5l2.2 10h10.8l2.3-8H7.2l-.4-2H2zM9 17a2 2 0 110 4 2 2 0 010-4zM17 17a2 2 0 110 4 2 2 0 010-4z',
  fuel: 'M4 3h9v18H4zM6 5v5h5V5zM14.5 7l1.5-1.5 4 4V18a2.5 2.5 0 01-5 0v-5h-1v-2h3v7a.5.5 0 001 0v-7.5z',
  school: 'M12 4L1 9l11 5 9-4.1V16h2V9zM5 12.2V16c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.2z',
  church: 'M10 2h4v5h5v4h-5v11h-4V11H5V7h5z',
  hospital: 'M5 3h4.5v6.8h5V3H19v18h-4.5v-7.2h-5V21H5z',
  bank: 'M14.5 3a5 5 0 00-5 5v3H7v2.5h2.5V18H6v3h13v-3h-6.5v-4.5H16V11h-3.5V8a2 2 0 013.5-1.3l2-2A5 5 0 0014.5 3z',
  rail: 'M2 7.5L12 3l10 4.5-1 1.6L12 5 3 9.1zM2 10.5h20v2.2H8.6l11 3.9-.8 2.1L5.9 14.1v-1.4H2zM22 18.2v2.3H2v-2.2h13.4L4.5 14.4l.8-2.1 13 4.6v1.3z',
  bus: 'M5 3h14a2 2 0 012 2v12a2 2 0 01-2 2v2h-3v-2H8v2H5v-2a2 2 0 01-2-2V5a2 2 0 012-2zm0 3v5h14V6zm1.5 8a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm11 0a1.5 1.5 0 100 3 1.5 1.5 0 000-3z',
  post: 'M2 5h20v14H2zm2 2v.5l8 5.5 8-5.5V7l-8 5.5z',
  police: 'M12 2l9 3v6c0 5.5-3.8 9.7-9 11-5.2-1.3-9-5.5-9-11V5z',
  hall: 'M12 2l10 5v2H2V7zM4 10h3v8H4zm6.5 0h3v8h-3zM17 10h3v8h-3zM2 19h20v3H2z',
  scissors: 'M6 2a3.5 3.5 0 012.9 5.4L12 10.5l6.5-6.5H22L8.9 16.6A3.5 3.5 0 116 15a3.4 3.4 0 011.1.2l2.1-2.1-2.1-2.1A3.5 3.5 0 116 2zm0 2a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm0 13a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm8.6-4.2L22 20h-3.5l-5.6-5.5z',
  car: 'M5 11l1.6-4.8A2 2 0 018.5 5h7a2 2 0 011.9 1.2L19 11a2 2 0 012 2v5h-2v2h-3v-2H8v2H5v-2H3v-5a2 2 0 012-2zm2.2 0h9.6l-1.2-4H8.4zM6.5 13a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm11 0a1.5 1.5 0 100 3 1.5 1.5 0 000-3z',
  dot: 'M12 6a6 6 0 110 12 6 6 0 010-12z',
  star: 'M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 16.9 5.9 20.4l1.5-6.8L2.2 9l6.9-.7z'
};
const POI_MAP = { restaurant: 'food', fast_food: 'food', cafe: 'food', bakery: 'food', ice_cream: 'food', bar: 'drink', beer: 'drink',
  lodging: 'bed', campsite: 'bed', shop: 'bag', clothing_store: 'bag', shoe_shop: 'bag', jewelry: 'bag', gift: 'bag', books: 'bag',
  furniture: 'bag', hardware: 'bag', florist: 'bag', butcher: 'cart', grocery: 'cart', alcohol_shop: 'cart', fuel: 'fuel',
  school: 'school', college: 'school', kindergarten: 'school', library: 'school', place_of_worship: 'church',
  hospital: 'hospital', doctors: 'hospital', dentist: 'hospital', pharmacy: 'hospital', veterinary: 'hospital',
  bank: 'bank', railway: 'rail', bus: 'bus', attraction: 'star', museum: 'star', art_gallery: 'star', cinema: 'star', theatre: 'star',
  hairdresser: 'scissors', post: 'post', police: 'police', fire_station: 'police', town_hall: 'hall', car: 'car', car_repair: 'car',
  sports: 'star', stadium: 'star', swimming_pool: 'star', golf: 'star', playground: 'star', laundry: 'bag', mobile_phone: 'bag' };

function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

function addShield(map, id, theme) {
  const R = 2, S = 24 * R, [c, g] = canvas(S, S);
  const uk = theme.ui === 'uk';
  const spec = {
    'shield-m': ['#1f5da8', '#ffffff'], 'shield-t': ['#00703c', '#ffffff'],
    'shield-a': ['#ffffff', '#000000'], 'shield-b': ['#ffffff', '#000000']
  }[id];
  if (!spec) return false;
  roundRect(g, 1.5 * R, 1.5 * R, S - 3 * R, S - 3 * R, 4 * R); g.fillStyle = spec[0]; g.fill();
  g.lineWidth = 1.6 * R; g.strokeStyle = spec[1]; g.stroke();
  { roundRect(g, .4 * R, .4 * R, S - .8 * R, S - .8 * R, 5 * R); g.lineWidth = .8 * R; g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke(); }
  map.addImage(id, g.getImageData(0, 0, S, S), { pixelRatio: R, stretchX: [[6 * R, 18 * R]], stretchY: [[6 * R, 18 * R]], content: [5 * R, 5 * R, 19 * R, 19 * R] });
  return true;
}
function addPoi(map, id, theme) {
  const cls = id.replace(/^poi-/, '').split('-')[0];
  if (cls === 'railway' && !/station|halt/.test(id)) { // non-station railway POIs: draw nothing
    const [c, g] = canvas(2, 2); map.addImage(id, g.getImageData(0, 0, 2, 2)); return true;
  }
  const key = POI_MAP[cls] || 'dot';
  const R = 2, W = 30 * R, H = 36 * R, [c, g] = canvas(W, H);
  const uk = theme.ui === 'uk';
  const bg = uk ? '#ffffff' : (key === 'bed' ? '#5fd3bd' : key === 'rail' ? '#e2363a' : '#ffe1e8');
  const ink = uk ? (key === 'rail' ? '#e2363a' : key === 'hospital' ? '#1f5da8' : '#333333') : (key === 'rail' ? '#ffffff' : '#111111');
  g.fillStyle = 'rgba(0,0,0,.35)'; roundRect(g, 3 * R, 3 * R, 25 * R, 25 * R, 6 * R); g.fill();
  roundRect(g, 2 * R, 1 * R, 25 * R, 25 * R, 6 * R); g.fillStyle = bg; g.fill();
  if (uk) { g.lineWidth = 1.5 * R; g.strokeStyle = '#333'; g.stroke(); }
  g.beginPath(); g.moveTo(11 * R, 25.5 * R); g.lineTo(14.5 * R, 31 * R); g.lineTo(18 * R, 25.5 * R); g.fillStyle = bg; g.fill();
  g.save(); g.translate(5.5 * R, 4.5 * R); g.scale(.75 * R, .75 * R); g.fillStyle = ink; g.fill(new Path2D(POI[key])); g.restore();
  map.addImage(id, g.getImageData(0, 0, W, H), { pixelRatio: R });
  return true;
}
function addMissingImage(map, id, theme) {
  if (map.hasImage(id)) return;
  try { if (!addShield(map, id, theme) && !addPoi(map, id, theme)) { const [c, g] = canvas(2, 2); map.addImage(id, g.getImageData(0, 0, 2, 2)); } } catch {}
}

window.VI_THEMES = THEMES;
window.viTheme = id => THEMES.find(t => t.id === id) || THEMES[0];
window.makeViStyle = makeStyle;
window.viAddMissingImage = addMissingImage;
})();
