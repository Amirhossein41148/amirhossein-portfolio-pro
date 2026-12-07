# amirhossein-portfolio-pro

**Professional Edition — Interactive 3D Cyberpunk Portfolio**

A walkable, real-time 3D portfolio plaza for **Amirhossein Safaei** — video editor,
motion designer and digital creator. Hand-written vanilla JavaScript with a
**zero-build, zero-dependency** architecture: no framework, no bundler, no CDN
runtime dependencies. Open `index.html` and it runs.

> This is the strictly professional edition of the portfolio: profile, core
> skills, featured projects, experience and direct contact only.

## The plaza

Five glowing pillar zones, warp keys **1–5** and a matching top nav:

| Key | Zone | Contents |
|-----|------|----------|
| 1 | **ABOUT** | Professional profile, bio and skill matrix |
| 2 | **SKILLS** | Gallery ring of 4 skill cards — Premiere Pro, Photoshop, After Effects, Motion Design (2×2 in the panel) |
| 3 | **PROJECTS** | Gallery ring of 2 featured project cards — Harmonia and the 3D Portfolio — plus the full project list |
| 4 | **EXPERIENCE** | Track record, credentials and focus areas |
| 5 | **CONTACT** | GitHub and email — **AmirhosseinSafaeiOG@gmail.com** |

Every gallery card carries a real photograph (`assets/cards/`), baked into
`js/photos.js` as a data URI so it displays identically in the 2D panels, on
the 3D stands and in the full-screen lightbox — with procedurally drawn
Canvas2D artwork (`js/posters.js`) as a graceful fallback.

## Controls

- **Desktop:** WASD + mouse (pointer lock), Shift to sprint, **1–5** warp, **H** / **?** help, **B** effects, **M** music, Esc release
- **Mobile:** virtual joystick + drag-to-look, RUN toggle, tap cards to zoom
- **Quality tiers:** automatic GPU probing, override with `?fx=low` · `?fx=mid` · `?fx=high` · `?fx=ultra`

## Tech

- A vendored 3D engine (r128) in `vendor/` — no CDN — with post-processing passes (bloom / film / RGB shift)
- Web Audio API synth soundtrack and UI blips (`js/audio.js`) — no audio files
- Boot guard with a readable error card instead of a silent black screen
- All photos baked into `js/photos.js` as data URIs, because the 3D engine refuses textures loaded from `file://` images

## Deployment — root domain or any subpath

Every local reference in this project is a **relative path** (`./css/…`, `./js/…`,
`./vendor/…`, `assets/…`). There are no root-relative (`/…`) references and no
hardcoded subpath anywhere, so the *identical* tree works:

- at a domain root — e.g. a GitHub Pages **user site** repo named exactly
  `<username>.github.io`, served at `https://<username>.github.io/`
- at any project subpath — e.g. `https://<username>.github.io/amirhossein-portfolio-pro/`
- from a plain static folder or `file://`

### GitHub Pages (root domain)

1. Create a repository named exactly `premedo.github.io` **under the `Premedo`
   account** (a user site only serves from the account that owns it, and the
   repo name must match the username, lower-case).
2. Push this tree to its `main` branch.
3. In the repo: **Settings → Pages → Build and deployment → Deploy from a branch →
   `main` / `/ (root)`**.
4. Wait for the Pages build, then hard-refresh `https://premedo.github.io/`.

A `.nojekyll` file is included so Pages serves the tree exactly as committed
(no Jekyll processing of `vendor/` or asset folders).

### Local run

```bash
python -m http.server 8080
# → http://localhost:8080/
```

## Card photos — how `js/photos.js` is generated

`js/photos.js` is a **generated file** (`window.PHOTOS`): every card photo as a
base64 data URI, so the 3D stands can use the pictures as textures both from
`file://` and from a server (a texture loaded from a `file://` image file is
refused by the 3D engine; a data URI is accepted in both worlds). There is no
npm script for it — the bake is a short Python/Pillow procedure:

1. Sources: the originals in `assets/cards/` (`premiere-pro.jpg`,
   `photoshop.jpg`, `after-effects.jpg`, `motion-design.jpg`, `harmonia.jpg`,
   `3d-portfolio.jpg`) and `assets/profile.jpg`.
2. Each card image is centre-cropped/resized to **600×800** (3:4) and encoded
   as JPEG, quality 82, `optimize=True`; the profile picture is baked at
   500×500.
3. The data URIs are written into `js/photos.js` keyed by card key
   (`premiere`, `photoshop`, `afterfx`, `motion`, `harmonia`, `portfolio3d`,
   `profile`).

To rebake after replacing a photo, rerun that procedure and commit the
regenerated `js/photos.js` together with the new file in `assets/cards/`.

## Structure

```
index.html        page shell, boot guard, HUD, help overlay, lightbox
css/style.css     all styling (hand-written, neon cyberpunk theme)
js/data.js        ALL content: profile, skills, cards, projects, experience, zones
js/posters.js     procedural Canvas2D fallback card art + photo loader
js/photos.js      all photos baked as data URIs (what panels/stands/lightbox display)
js/world.js       the 3D scene: plaza, pillars, gallery rings, movement
js/ui.js          HUD, panels, minimap, mobile controls
js/lightbox.js    card zoom (FLIP-animated)
js/audio.js       Web Audio synth
js/main.js        boot, input, warp keys
vendor/           the 3D engine (r128) + post-processing passes, vendored, no CDN
assets/           profile.jpg + cards/*.jpg — the source photo files
```

## Contact

- GitHub: [Amirhossein41148](https://github.com/Amirhossein41148)
- Email: **AmirhosseinSafaeiOG@gmail.com**

## License

MIT for the code. The photographs in `assets/` are personal and are not
covered by the code license.
