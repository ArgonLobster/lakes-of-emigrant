# Lakes of Emigrant Wilderness

A map and guide to the lakes of California's Emigrant Wilderness, with field notes and photos.
It is a plain static site with no build step, so GitHub Pages can serve it from the main branch.

- `index.html`, `site.css`, `site.js`: the site
- `geo.js`: map shapes, creeks and lake measurements, generated from U.S. Geological Survey data
- `contours.js`: summits and creeks for the map on each lake page, from USGS elevation (3DEP) and hydrography (NHD) data
- `relief.jpg`: shaded relief of the whole map; `relief/`: the same in sharp squares, loaded when zoomed in
- `lines/`: contour lines in the same squares, every 40 feet with a heavier one every 200
  (relief and lines are drawn from 1-meter USGS 3DEP lidar: CA_SierraNevada_B22, and CA_YosemiteNP_2019_D19 where that has gaps; each square covers 100 map units and is named column-row)
- `notes.js`: public descriptions, area names and area lines, edited by hand
- `field-notes.json`: visit dates, notes and photo captions, by lake
  (an optional `reports` text replaces that lake's public description from `notes.js`)
  (a photo with `"hidden": true` is left off the page)
  (`noted` is when that lake's notes last changed, `described` when its public description did)
  (an optional `trips` entry holds trips: `{"trips": [{ "id", "start", "end", "name", "legs": [{ "id", "leg", "day", "dest", "poi", "miles", "up", "down", "photos" }] }]}`, with `photos` as for a lake; miles hiked is the sum of the legs, and `up` and `down` are in feet; without it, trips are worked out from the visit dates)
- `photos/`: one JPEG per photo, named by the `id` in `field-notes.json`

```json
{ "gem-lake": { "visited": "2027-06-28", "text": "Notes", "photos": [{ "id": "gem-1", "caption": "South shore" }] } }
```

With each update, set the `datetime` on `#updated` in `index.html`. It is the "Site last updated" date on the Notes page.

To preview it, run `python3 -m http.server` here and open http://localhost:8000.

`satellite.jpg` (whole map), `photo/` (sharp squares, loaded when zoomed in) and `photo/close/` (half-size squares, twice as sharp, around the named lakes) are USDA NAIP aerial photos from August 7-13, 2022, from the USGS National Map. Their broad colors come from a Sentinel-2 image from August 3, 2025 (contains modified Copernicus Sentinel data 2025).
