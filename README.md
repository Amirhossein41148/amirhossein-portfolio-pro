# Amirhossein Safaei — Portfolio (Formal Edition)

The professional portfolio of **Amirhossein Safaei** — Video Editor · Motion
Designer · Digital Creator — presented as a walkable, real-time 3D scene.

Five sections: **About · Skills · Projects · Experience · Contact**.
Featured work: **Harmonia** (music player for Linux, Windows and Android) and
this **3D Portfolio** itself.

Zero build step. Plain vanilla JavaScript + WebGL (Three.js r128, vendored in
`vendor/`). No bundler, no framework, no CDN runtime dependencies, no external
font requests.

## Design system

- **Palette** — near-black surfaces (`#0a0c10` / `#10131a`), hairline borders
  (`rgba(255,255,255,.10)`), one restrained accent (`#c8a96a`). Per-card brand
  colours appear only as a 1px frame with a capped glow.
- **Type** — self-hosted, `font-display: swap`:
  - *Manrope* 600/700 — headings
  - *Inter* 400/500 — body
  - *JetBrains Mono* 400 — metadata (visible with `?debug=1`)
  - Files: `assets/fonts/{manrope-600,manrope-700,inter-400,inter-500,jetbrains-mono-400}.woff2`
    (latin subsets, OFL licensed, via Fontsource). Declared in `css/style.css`.
- Native cursor, no overlay effects on the UI layer; the lightbox is a smooth
  FLIP zoom with a `prefers-reduced-motion` path. Post-processing can be
  reduced from the help overlay ("Reduce effects", shortcut `B`).

## Run it

Serve the folder over HTTP (`file://` cannot load the module scripts in some
browsers, and the 3D engine cannot load `file://` textures):

    python3 -m http.server 8000
    # → http://localhost:8000/

## Deploy

The same build runs at a domain root **and** under any subpath: every local
reference is `./`-relative and `.nojekyll` is included.

- **User site (root):** push this tree to a repo named `<username>.github.io`
  and enable Pages (branch `main`, folder `/ (root)`).
- **Project site (subpath):** enable Pages on any repo — no changes needed.

## Controls

- **Desktop:** WASD / arrows to move, mouse (click to lock) to look,
  `1–5` jump to a section, `M` music, `B` reduce effects, `H` help, `Esc` close.
- **Phone:** left joystick to move (RUN = sprint), drag to look,
  double-tap a section column to open/close its panel, tap a card for the
  full-size view.
- Walk into a section and its panel opens; panels can also be opened from the
  top navigation. Add `?debug=1` to the URL to show the minimap read-out
  (coordinates / fps / quality tier).

## Photos

Card and profile photos live in `assets/` and are also baked into
`js/photos.js` as data URIs (what the 3D stands, panels and lightbox actually
display, since the engine refuses `file://` textures). To change a photo:
replace the file in `assets/`, re-bake it at the documented size (profile
500×500, cards 600×800) and update its entry in `js/photos.js`.

## Contact

**AmirhosseinSafaeiOG@gmail.com** · GitHub:
[Amirhossein41148](https://github.com/Amirhossein41148)
