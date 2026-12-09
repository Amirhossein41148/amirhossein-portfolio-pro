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

Serve the folder over HTTP (the scripts are classic scripts, not modules,
but HTTP is the supported path — among other things the soundtrack uses
its Web Audio graph there, while `file://` falls back to direct playback):

    python -m http.server 8080
    # → http://localhost:8080/

## Deploy

The same build runs at a domain root **and** under any subpath: every local
reference is `./`-relative and `.nojekyll` is included.

- **User site (root):** push this tree to a repo named `<username>.github.io`
  and enable Pages (branch `main`, folder `/ (root)`).
- **Project site (subpath):** enable Pages on any repo — no changes needed.

## Layout

The scene is an axial gallery on a 120-unit plaza (bounds ±60, spawn at
`(0, 36)` facing north). Zone centres, in navigation order:

| # | Section | Centre (x, z) | Notes |
|---|---|---|---|
| 1 | About | (0, −40) | North axis, facing the spawn |
| 2 | Skills | (−36, −6) | Card row along x = −46 (z −18, −10, −2, 6) |
| 3 | Projects | (36, −6) | Card row along x = 46 (z −10.5, −1.5) |
| 4 | Experience | (−26, 28) | South-west |
| 5 | Contact | (26, 28) | South-east |

Floating labels mark each zone (nothing is built underneath them);
champagne hairlines on the floor connect the central medallion to every
zone. The minimap mirrors the same layout.

## URL flags

- `?debug=1` — show the minimap read-out (coordinates / fps / tier).
- `?fx=low|mid|high|ultra` — force a quality tier (default: auto-detected).
- `?mobile=1` — force the mobile controls on a desktop browser.
- `?intro=0` — skip the opening camera glide.

## Controls

- **Desktop:** WASD / arrows to move, mouse (click to lock) to look,
  `1–5` fly to a section, `M` sound, `B` reduce effects, `H` help, `Esc` close.
- **Phone:** left joystick to move (RUN = sprint), drag to look,
  double-tap a section to open/close its panel, tap a card for the
  full-size view.
- Walk into a section and its panel opens; panels can also be opened from the
  top navigation. Add `?debug=1` to the URL to show the minimap read-out
  (coordinates / fps / quality tier).

## Audio

The background soundtrack is a single real track, `assets/audio/ambient.mp3`
(MP3, stereo, ≈60 seconds, **≤3.5MB budget**): a quiet, narrow-dynamics
ambient piece with no beat and no build, produced to about −22 LUFS. It is **off by
default** and lazy-loaded — nothing is fetched until the visitor turns
sound on with the speaker button (or `M`); the choice persists in
localStorage.

Playback loops seamlessly with a **dual-deck equal-power crossfade**: two
media elements alternate, and the next pass fades in over the last `XF`
seconds (8s by default; if a replacement track is shorter than `3 × XF`,
the crossfade clamps automatically to `duration / 4`). Over HTTP(S) the
decks run through a Web Audio graph (per-deck gains into a master gain);
on `file://` the player detects the protocol and plays directly with
stepped volume fades instead.

To replace the track: drop the new file at `assets/audio/ambient.mp3`
(same budget and loudness character), then bump `TRACK_VERSION` in
`js/audio.js` so returning visitors fetch the new file instead of a
cached copy. Working level and crossfade length are the `LEVEL` and `XF`
constants next to it. Track metadata lives in `assets/audio/README.md`.

## Photos

Card and profile photos live in `assets/` and are also baked into
`js/photos.js` as data URIs (what the 3D stands, panels and lightbox actually
display, since the engine refuses `file://` textures). To change a photo:
replace the file in `assets/`, re-bake it at the documented size (profile
500×500, cards 600×800) and update its entry in `js/photos.js`.

## Contact

**AmirhosseinSafaeiOG@gmail.com** · GitHub:
[Amirhossein41148](https://github.com/Amirhossein41148)
