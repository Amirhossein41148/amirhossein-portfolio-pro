# amirhossein-portfolio-pro

**Professional Edition — Interactive 3D Cyberpunk Engineering Portfolio (WebGL / Three.js)**

A walkable, real-time 3D portfolio plaza for **Amirhossein Safaei** — WebGL / Three.js
developer, motion designer and software builder. Hand-written vanilla JavaScript and
WebGL, with a **zero-build, zero-dependency** architecture: no framework, no bundler,
no CDN runtime dependencies. Open `index.html` and it runs.

> This is the strictly professional edition of the portfolio: profile, technical
> skills, featured projects, experience and direct contact only.

## The plaza

Five glowing pillar zones, warp keys **1–5** and a matching top nav:

| Key | Zone | Contents |
|-----|------|----------|
| 1 | **ABOUT** | Professional profile, bio and skill matrix |
| 2 | **SKILLS** | Gallery ring of 6 skill cards (Premiere Pro, Photoshop, After Effects, JavaScript, Three.js / WebGL, Motion Design) |
| 3 | **PROJECTS** | Gallery ring of 3 featured project cards + full project list (Harmonia, Cyberpunk 3D Portfolio, Premedo Agent) |
| 4 | **EXPERIENCE** | Track record, credentials and focus areas |
| 5 | **CONTACT** | GitHub and email — **AmirhosseinSafaeiOG@gmail.com** |

Every gallery card is procedural Canvas2D artwork generated at runtime
(`js/posters.js`), billboarded in 3D, and zoomable in a lightbox — in the panel
or directly from its stand in the plaza.

## Controls

- **Desktop:** WASD + mouse (pointer lock), Shift to sprint, **1–5** warp, **H** / **?** help, **B** effects, **M** music, Esc release
- **Mobile:** virtual joystick + drag-to-look, RUN toggle, tap cards to zoom
- **Quality tiers:** automatic GPU probing, override with `?fx=low` · `?fx=mid` · `?fx=high` · `?fx=ultra`

## Tech

- Three.js **r128**, vendored in `vendor/` (no CDN) with EffectComposer bloom / film / RGB-shift passes
- Web Audio API synth soundtrack and UI blips (`js/audio.js`) — no audio files
- Boot guard with a readable error card instead of a silent black screen
- The only photo, `assets/profile.jpg`, is also baked into `js/photos.js` as a data
  URI, because WebGL refuses textures loaded from `file://` images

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

## Structure

```
index.html        page shell, boot guard, HUD, help overlay, lightbox
css/style.css     all styling (hand-written, neon cyberpunk theme)
js/data.js        ALL content: profile, skills, cards, projects, experience, zones
js/posters.js     procedural Canvas2D card art + photo loader with fallback
js/photos.js      profile photo baked as a data URI (for WebGL textures)
js/world.js       Three.js scene: plaza, pillars, gallery rings, movement
js/ui.js          HUD, panels, minimap, mobile controls
js/lightbox.js    card zoom (FLIP-animated)
js/audio.js       Web Audio synth
js/main.js        boot, input, warp keys
vendor/           Three.js r128 + post-processing passes (vendored, no CDN)
assets/           profile.jpg only — every other visual is generated at runtime
```

## Contact

- GitHub: [Amirhossein41148](https://github.com/Amirhossein41148)
- Email: **AmirhosseinSafaeiOG@gmail.com**

## License

MIT for the code. The profile photograph in `assets/` is personal and is not
covered by the code license.
