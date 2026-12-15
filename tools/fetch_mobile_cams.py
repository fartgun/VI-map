# Downloads every mobile speed camera site in Wales from GoSafe (the Welsh road casualty reduction partnership)
# into mobile-cams.json. GoSafe lists the sites its camera vans currently work from on its camera map
# (https://www.gosafe.org/camera-map/) and updates the list as sites are added or retired.
import html, json, re, sys, time, urllib.request
URL = 'https://www.gosafe.org/camera-map/'
req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (compatible; Wrapt mobile camera list; github.com/fartgun/wrapt)'})
page = urllib.request.urlopen(req, timeout=60).read().decode('utf-8', 'replace')
m = re.search(r'var pois\s*=\s*(\[.*?\]\]);', page, re.S)
if not m: sys.exit('camera list not found on the GoSafe camera map page')
# each row: name, lat, lon, type, link, type, local authority, id, speed limit
rows = json.loads(m.group(1))
pts, seen = [], {}
for r in rows:
    if len(r) < 9 or r[3].strip().lower() != 'mobile': continue
    try: lat, lon = float(r[1]), float(r[2])
    except ValueError: continue
    if not (51.3 < lat < 53.5 and -5.4 < lon < -2.6): continue          # outside Wales: a typo in the source
    name = re.sub(r'\s+', ' ', html.unescape(r[0])).strip(' ,/')
    if re.fullmatch(r'\d+', name): name = ''                             # some sites are only a number
    k = (round(lon, 5), round(lat, 5))
    if k in seen:                                                        # eastbound + westbound share a point
        continue
    seen[k] = 1
    pts.append([k[0], k[1], str(r[8]).strip(), name, r[6].strip()])
if len(pts) < 100: sys.exit(f'only {len(pts)} mobile sites, not saving')
pts.sort()
json.dump({'source': 'GoSafe (gosafe.org camera map)', 'area': 'Wales', 'updated': time.strftime('%Y-%m-%d'), 'p': pts},
          open('mobile-cams.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(pts), 'mobile camera sites')
