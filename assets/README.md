# assets/

Only one photo is used by this site:

| File | Size | Used for |
|---|---|---|
| `profile.jpg` | 500 x 500 | Profile / avatar in the ABOUT zone |

The same photo is baked into `js/photos.js` as a data URI — that baked copy is
what the WebGL card stands and textures use, because WebGL refuses textures
loaded from `file://` image files. If `profile.jpg` is missing, the site
falls back to procedurally drawn Canvas2D artwork and keeps working.

All gallery cards (skills and projects) are procedural Canvas2D artwork
generated at runtime in `js/posters.js` — there are no other image assets,
so nothing else can 404 at a domain root or a subpath.
