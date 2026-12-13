// GTA VI inspired map style on OpenFreeMap (OpenStreetMap / OpenMapTiles schema).
// Free, global, no API key. Building heights come from OSM data.
window.makeViStyle = function (mini) {
  const C = {
    land: '#1a1030',
    land2: '#22143d',
    park: '#173b3f',
    wood: '#143433',
    sand: '#5b3a4f',
    water: '#0b6c86',
    waterDeep: '#08465f',
    river: '#1490ad',
    minor: '#3b2a5c',
    minorHi: '#4e3878',
    secondary: '#7a3b8f',
    primary: '#c2408f',
    motorway: '#ff4fa3',
    rail: '#5a4a7a',
    label: '#f4ecff',
    halo: '#14092a',
    accent: '#ff7ad1'
  };
  const cls = (...v) => ['match', ['get', 'class'], v, true, false];
  const w = (a, b, c) => ['interpolate', ['exponential', 1.6], ['zoom'], 6, a, 12, b, 18, c];

  const layers = [
    { id: 'bg', type: 'background', paint: { 'background-color': C.land } },
    { id: 'landuse-res', type: 'fill', source: 'omt', 'source-layer': 'landuse',
      filter: cls('residential', 'suburb', 'neighbourhood'),
      paint: { 'fill-color': C.land2, 'fill-opacity': 0.8 } },
    { id: 'landcover-wood', type: 'fill', source: 'omt', 'source-layer': 'landcover',
      filter: cls('wood', 'forest'), paint: { 'fill-color': C.wood, 'fill-opacity': 0.9 } },
    { id: 'landcover-grass', type: 'fill', source: 'omt', 'source-layer': 'landcover',
      filter: cls('grass', 'farmland', 'wetland'), paint: { 'fill-color': C.park, 'fill-opacity': 0.55 } },
    { id: 'landcover-sand', type: 'fill', source: 'omt', 'source-layer': 'landcover',
      filter: cls('sand', 'beach'), paint: { 'fill-color': C.sand, 'fill-opacity': 0.8 } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park',
      paint: { 'fill-color': C.park, 'fill-opacity': 0.75 } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water',
      paint: { 'fill-color': ['interpolate', ['linear'], ['zoom'], 3, C.waterDeep, 10, C.water] } },
    { id: 'water-edge', type: 'line', source: 'omt', 'source-layer': 'water',
      paint: { 'line-color': '#3fd6e8', 'line-opacity': 0.35, 'line-width': 1.2, 'line-blur': 1 } },
    { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway',
      paint: { 'line-color': C.river, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 16, 4] } },
    { id: 'aeroway', type: 'fill', source: 'omt', 'source-layer': 'aeroway',
      filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': '#2d2050' } },
    { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11,
      filter: cls('rail', 'transit'),
      paint: { 'line-color': C.rail, 'line-width': 1.2, 'line-dasharray': [3, 2] } },
    { id: 'road-minor', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 12,
      filter: cls('minor', 'service', 'track'),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.minor, 'line-width': w(0.3, 1, 10) } },
    { id: 'road-path', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 15,
      filter: cls('path'),
      paint: { 'line-color': C.minorHi, 'line-width': 1, 'line-dasharray': [2, 2] } },
    { id: 'road-secondary', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 8,
      filter: cls('secondary', 'tertiary'),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.secondary, 'line-width': w(0.4, 1.6, 14) } },
    { id: 'road-primary-glow', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 6,
      filter: cls('primary', 'trunk'),
      paint: { 'line-color': C.primary, 'line-opacity': 0.35, 'line-blur': 4, 'line-width': w(2, 5, 30) } },
    { id: 'road-primary', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 6,
      filter: cls('primary', 'trunk'),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.primary, 'line-width': w(0.6, 2.2, 18) } },
    { id: 'road-motorway-glow', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 4,
      filter: cls('motorway'),
      paint: { 'line-color': C.motorway, 'line-opacity': 0.45, 'line-blur': 5, 'line-width': w(3, 7, 36) } },
    { id: 'road-motorway', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 4,
      filter: cls('motorway'),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.motorway, 'line-width': w(0.8, 2.6, 20) } },
    { id: 'boundary', type: 'line', source: 'omt', 'source-layer': 'boundary',
      filter: ['<=', ['get', 'admin_level'], 2],
      paint: { 'line-color': C.accent, 'line-opacity': 0.5, 'line-width': 1, 'line-dasharray': [4, 3] } }
  ];

  if (!mini) {
    layers.push(
      { id: 'buildings-3d', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 13,
        paint: {
          'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6],
            0, '#2c1b4d', 15, '#4a2a78', 40, '#7a3ea8', 90, '#c552c0', 200, '#ff8ad8'],
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, ['coalesce', ['get', 'render_height'], 6]],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.88,
          'fill-extrusion-vertical-gradient': true
        } },
      { id: 'road-label', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14,
        layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'],
          'text-size': 11, 'text-letter-spacing': 0.05 },
        paint: { 'text-color': '#d9c9f2', 'text-halo-color': C.halo, 'text-halo-width': 1.5 } },
      { id: 'water-label', type: 'symbol', source: 'omt', 'source-layer': 'water_name',
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'text-size': 13 },
        paint: { 'text-color': '#8fe9f5', 'text-halo-color': C.waterDeep, 'text-halo-width': 1 } },
      { id: 'place-small', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: cls('suburb', 'neighbourhood', 'quarter', 'village', 'hamlet'), minzoom: 10,
        layout: { 'text-field': ['upcase', ['get', 'name']], 'text-font': ['Noto Sans Bold'],
          'text-size': 11, 'text-letter-spacing': 0.15 },
        paint: { 'text-color': '#ffd1f0', 'text-halo-color': C.halo, 'text-halo-width': 2 } },
      { id: 'place-big', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: cls('city', 'town', 'country', 'state'),
        layout: { 'text-field': ['upcase', ['get', 'name']], 'text-font': ['Noto Sans Bold'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 11, 10, 18], 'text-letter-spacing': 0.2 },
        paint: { 'text-color': C.label, 'text-halo-color': C.accent, 'text-halo-width': 0.6, 'text-halo-blur': 1 } }
    );
  }

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
    light: { anchor: 'viewport', color: '#ffc8ec', intensity: 0.35, position: [1.3, 200, 40] },
    layers
  };
};
