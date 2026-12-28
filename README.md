# Lakes of Emigrant Wilderness

A map and guide to the lakes of California's Emigrant Wilderness, with field notes and photos.
It is a plain static site with no build step, so GitHub Pages can serve it from the main branch.

- `index.html`, `site.css`, `site.js`: the site
- `geo.js`: map shapes and lake measurements, generated from U.S. Geological Survey data
- `notes.js`: background notes, dams and rules, edited by hand
- `field-notes.json`: visit dates, notes and photo captions, by lake
- `photos/`: one JPEG per photo, named by the `id` in `field-notes.json`

```json
{ "gem-lake": { "visited": "2027-06-28", "text": "Notes", "photos": [{ "id": "gem-1", "caption": "South shore" }] } }
```

To preview it, run `python3 -m http.server` here and open http://localhost:8000.
