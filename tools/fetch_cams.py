# Downloads every fixed and average speed camera in Great Britain + Ireland from OpenStreetMap into cams-gb.json
import json, re, sys, urllib.request, urllib.parse
BB = '49.8,-10.7,60.9,1.9'
Q = (f'[out:json][timeout:180];(node["highway"="speed_camera"]({BB});'
     f'rel["type"="enforcement"]["enforcement"~"^(maxspeed|average_speed)$"]({BB}););->.a;'
     '(node.a;node(r.a:"device");node(r.a:"from");node(r.a:"to"););out;rel.a;out tags;')
SERVERS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
           'https://overpass.private.coffee/api/interpreter']
for s in SERVERS:
    try:
        req = urllib.request.Request(s, data=urllib.parse.urlencode({'data': Q}).encode(),
                                     headers={'User-Agent': 'Wrapt speed camera list (github.com/fartgun/VI-map)'})
        els = json.load(urllib.request.urlopen(req, timeout=240)).get('elements', [])
        nodes = [e for e in els if e['type'] == 'node']
        if len(nodes) < 1000: raise ValueError(f'only {len(nodes)} cameras')
        pts, seen = [], set()
        for n in nodes:
            if n['id'] in seen: continue
            seen.add(n['id']); t = n.get('tags', {})
            avg = 1 if (t.get('speed_camera:type') == 'average' or re.search(r'average|specs', t.get('description', '') + t.get('note', ''), re.I) or not t.get('highway')) else 0
            pts.append([round(n['lon'], 5), round(n['lat'], 5), (t.get('maxspeed', '') or '').replace(' mph', ''), avg])
        pts.sort()
        json.dump({'source': 'OpenStreetMap contributors (ODbL)', 'bbox': [-10.7, 49.8, 1.9, 60.9], 'p': pts},
                  open('cams-gb.json', 'w'), separators=(',', ':'))
        print(s, len(pts), 'cameras'); sys.exit(0)
    except Exception as e:
        print('failed', s, e)
sys.exit(1)
