# VI Map

A GTA VI style sat nav that works anywhere in the world. It has neon 3D buildings, a purple GPS route, a radar minimap, a pause-menu map and custom blips.

## Run it on your PC
1. Double-click **start.bat**.
2. Your browser opens at http://localhost:8080. Allow location when it asks.
3. Close the black window when you're done.

## Controls
| Action | PC | Phone |
|---|---|---|
| Search | type in the top bar (`/` jumps there) | tap the top bar |
| Pause map / back | `M` or `Esc`, or the MAP button | MAP button |
| Set waypoint / add blip | right click the map | long press the map |
| Recentre and follow | `C` or ◎ | ◎ |
| Clear route | `X` | Clear in the map panel |
| Tilt / rotate | right-drag or Ctrl+drag | two-finger drag / twist |
| Car or walking | CAR button | CAR button |

Blips are saved in the browser on that device.

## Put it on your phone (free, via GitHub Pages)
Live location on a phone needs an https link:
1. Make a free account at github.com and create a **public** repo called `vi-map`.
2. Click **Add file > Upload files** and drag in everything from this folder.
3. Go to **Settings > Pages**, set Source to **Deploy from a branch**, pick **main** and **/(root)**, then Save.
4. After about a minute it's live at `https://YOUR-NAME.github.io/vi-map/`.
5. Open that link in Chrome on your Android, then go to **⋮ > Add to Home screen**.

## Data sources (all free, no keys)
- Map tiles and 3D buildings: OpenFreeMap (OpenStreetMap data)
- Search: Photon by Komoot
- Routes: FOSSGIS OSRM servers (routing.openstreetmap.de)

These are free community servers, so please keep the app for personal use and don't spam requests.

## Map styles
Pick one from **Map Select** (the layers button, or `S`):
- **UK Roads**: OS road-atlas colours (blue motorways, green primary routes, red A roads, orange B roads), UK route-number shields, road-sign style directions in the Transport typeface, and live speed limit signs from OpenStreetMap.
- **VI Night / VI Day**: GTA VI inspired, with Bebas Neue labels.

## Credits
- Transport Heavy font: [AG Transport Heavy](https://github.com/smugpie/uk-ire-road-sign-fonts), derived from the UK Traffic Signs working drawings, Crown Copyright, Open Government Licence.
- Bebas Neue and Noto Sans: SIL Open Font License.
- Speed limits: OpenStreetMap contributors, via the Overpass API.
