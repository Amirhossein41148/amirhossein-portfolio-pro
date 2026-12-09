# assets/

Photos used by this site:

| File | Size | Used for |
|---|---|---|
| `profile.jpg` | 500 x 500 | Profile / avatar in the ABOUT zone |
| `cards/premiere-pro.jpg` | 600 x 800 | PREMIERE PRO skill card |
| `cards/photoshop.jpg` | 600 x 800 | PHOTOSHOP skill card |
| `cards/after-effects.jpg` | 600 x 800 | AFTER EFFECTS skill card |
| `cards/motion-design.jpg` | 600 x 800 | MOTION DESIGN skill card |
| `cards/harmonia.jpg` | 600 x 800 | HARMONIA project card |
| `cards/3d-portfolio.jpg` | 600 x 800 | 3D PORTFOLIO project card |

Every photo is also baked into `js/photos.js` as a data URI — the baked copy
is what the 3D card stands, the panels and the lightbox actually display,
because the 3D engine refuses textures loaded from `file://` image files.
That makes the site immune to image 404s at a domain root, at any subpath,
and straight from a folder. If a photo file is missing entirely, the site
falls back to procedurally drawn Canvas2D artwork (`js/posters.js`) and
keeps working.

## Audio

| File | Used for |
|---|---|
| `audio/ambient.mp3` | Background soundtrack (off by default; see the Audio section of the top-level README and `audio/README.md`) |
