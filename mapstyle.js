// GTA VI style map themes on OpenFreeMap (OpenStreetMap / OpenMapTiles schema).
// "night" = the dark radar look (charcoal land, grey roads, slate water).
// "day"   = the light paper-map version.  Only the GPS route and waypoint are pink.
window.VI_THEMES = {
  night: {
    land: '#25282c', land2: '#2a2e33', park: '#2b3a2d', wood: '#26332a', sand: '#454131',
    water: '#2c4a63', waterEdge: '#3f6584', river: '#2c4a63',
    minor: '#44484e', path: '#3a3e43', secondary: '#5f646b', primary: '#80868d', motorway: '#a9aeb4',
    casing: '#1c1e21', rail: '#383b40', boundary: '#6a6f76',
    label: '#e9eaec', roadLabel: '#b8bcc1', waterLabel: '#8fb0cc', halo: '#141619',
    bld: ['#33373c', '#3d4248', '#4a5057', '#5a6169'],
    sky: { 'sky-color': '#0c0e11', 'horizon-color': '#2d3238', 'fog-color': '#1b1e22',
      'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.8, 'atmosphere-blend': 0.6 },
    light: '#ffffff'
  },
  day: {
    land: '#ebe6da', land2: '#e3ddce', park: '#c6dbb0', wood: '#b5cf9e', sand: '#f2e3b8',
    water: '#86c6de', waterEdge: '#6fb3cf', river: '#86c6de',
    minor: '#ffffff', path: '#d9d2c3', secondary: '#ffffff', primary: '#fff3c9', motorway: '#ffd979',
    casing: '#c9c1b0', rail: '#b8b0a0', boundary: '#a49a87',
    label: '#2c2c2c', roadLabel: '#4d4a44', waterLabel: '#2f7092', halo: '#ffffff',
    bld: ['#d9d3c6', '#cfc8b9', '#c4bcab', '#b6ad9b'],
    sky: { 'sky-color': '#7fc3e8', 'horizon-color': '#f4ecdc', 'fog-color': '#efe8da',
      'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.85, 'atmosphere-blend': 0.6 },
    light: '#fff6e8'
  }
};

window.makeViStyle = function (mini, themeName) {
  const C = VI_THEMES[themeName] || VI_THEMES.night;
  const cls = (...v) => ['match', ['get', 'class'], v, true, false];
  const w = (a, b, c) => ['interpolate', ['exponential', 1.6], ['zoom'], 6, a, 12, b, 18, c];
  const road = (id, classes, minzoom, color, width, casing) => {
    const out = [];
    if (casing) out.push({ id: id + '-case', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom,
      filter: cls(...classes), layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.casing, 'line-width': w(width[0] + 0.6, width[1] + 1.4, width[2] + 3) } });
    out.push({ id, type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom,
      filter: cls(...classes), layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-width': w(...width) } });
    return out;
  };
  const day = themeName === 'day';

  const layers = [
    { id: 'bg', type: 'background', paint: { 'background-color': C.land } },
    { id: 'landuse-res', type: 'fill', source: 'omt', 'source-layer': 'landuse',
      filter: cls('residential', 'suburb', 'neighbourhood', 'commercial', 'industrial', 'retail'),
      paint: { 'fill-color': C.land2 } },
    { id: 'landcover-wood', type: 'fill', source: 'omt', 'source-layer': 'landcover',
      filter: cls('wood', 'forest'), paint: { 'fill-color': C.wood } },
    { id: 'landcover-grass', type: 'fill', source: 'omt', 'source-layer': 'landcover',
      filter: cls('grass', 'farmland', 'wetland'), paint: { 'fill-color': C.park, 'fill-opacity': 0.6 } },
    { id: 'landcover-sand', type: 'fill', source: 'omt', 'source-layer': 'landcover',
      filter: cls('sand', 'beach'), paint: { 'fill-color': C.sand } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': C.park } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': C.water } },
    { id: 'water-edge', type: 'line', source: 'omt', 'source-layer': 'water',
      paint: { 'line-color': C.waterEdge, 'line-width': 1 } },
    { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway',
      paint: { 'line-color': C.river, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 16, 4] } },
    { id: 'aeroway', type: 'fill', source: 'omt', 'source-layer': 'aeroway',
      filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': C.land2 } },
    { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11,
      filter: cls('rail', 'transit'), paint: { 'line-color': C.rail, 'line-width': 1.4, 'line-dasharray': [3, 2] } },
    { id: 'road-path', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 15,
      filter: cls('path'), paint: { 'line-color': C.path, 'line-width': 1, 'line-dasharray': [2, 2] } },
    ...road('road-minor', ['minor', 'service', 'track'], 12, C.minor, [0.3, 1, 10], day),
    ...road('road-secondary', ['secondary', 'tertiary'], 8, C.secondary, [0.4, 1.6, 14], day),
    ...road('road-primary', ['primary', 'trunk'], 6, C.primary, [0.6, 2.2, 18], true),
    ...road('road-motorway', ['motorway'], 4, C.motorway, [0.8, 2.8, 20], true),
    { id: 'boundary', type: 'line', source: 'omt', 'source-layer': 'boundary',
      filter: ['<=', ['get', 'admin_level'], 2],
      paint: { 'line-color': C.boundary, 'line-width': 1, 'line-dasharray': [4, 3] } }
  ];

  if (!mini) {
    layers.push(
      { id: 'buildings-3d', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 13,
        paint: {
          'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6],
            0, C.bld[0], 15, C.bld[1], 50, C.bld[2], 150, C.bld[3]],
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, ['coalesce', ['get', 'render_height'], 6]],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.92,
          'fill-extrusion-vertical-gradient': true
        } },
      { id: 'road-label', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14,
        layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11 },
        paint: { 'text-color': C.roadLabel, 'text-halo-color': C.halo, 'text-halo-width': 1.5 } },
      { id: 'water-label', type: 'symbol', source: 'omt', 'source-layer': 'water_name',
        filter: cls('ocean', 'sea', 'bay', 'lake', 'river', 'strait'),
        layout: { 'text-field': ['upcase', ['get', 'name']], 'text-font': ['Noto Sans Italic'], 'text-size': 12, 'text-letter-spacing': 0.2 },
        paint: { 'text-color': C.waterLabel, 'text-halo-color': C.water, 'text-halo-width': 1 } },
      { id: 'place-small', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: cls('suburb', 'neighbourhood', 'quarter', 'village', 'hamlet'), minzoom: 10,
        layout: { 'text-field': ['upcase', ['get', 'name']], 'text-font': ['Noto Sans Bold'],
          'text-size': 11, 'text-letter-spacing': 0.15 },
        paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 1.6 } },
      { id: 'place-big', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: cls('city', 'town', 'country', 'state'),
        layout: { 'text-field': ['upcase', ['get', 'name']], 'text-font': ['Noto Sans Bold'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 11, 10, 17], 'text-letter-spacing': 0.2 },
        paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 2 } }
    );
  }

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
    light: { anchor: 'viewport', color: C.light, intensity: 0.3, position: [1.3, 210, 35] },
    layers
  };
};
