# Changelog

## 3.0.0 — formal redesign

- **Axial gallery layout.** The five sections (About, Skills, Projects,
  Experience, Contact) now sit on a spacious axial plan — Skills and
  Projects as straight card rows on the east/west wings — with a matte
  floor, soft horizon backdrop, floor hairlines for wayfinding, and
  floating zone labels with nothing built underneath them.
- **Cinematic navigation.** Nav tabs, keys `1–5` and mobile taps glide
  the camera to each section (letterbox bars, destination reveal, intro
  glide) instead of teleporting; `Esc` cancels a flight first, walking
  input cancels too, and a reduced-motion fade path is kept.
- **Real ambient soundtrack.** The procedural music engine is gone. A
  recorded track (`assets/audio/ambient.mp3`, ≈60s) plays through a
  dual-deck equal-power crossfade loop — off by default, lazy-loaded
  only on the first sound-on gesture, with `file://` direct playback,
  Media Session controls, and a first-gesture startup fix so a restored
  "on" choice is audible immediately.
- **Contact fixes.** The contact section shows one primary email button
  plus the GitHub card (the duplicate email entry was removed), with
  the footer "Open to freelance video editing and motion design work."
- **Formal visual system.** Near-black surfaces, one champagne accent,
  self-hosted Manrope / Inter / JetBrains Mono, no game-style UI
  elements; boot-error card restyled to the same palette.
- **2.x bug fixes carried in:** navigation-vs-proximity panel fights,
  Android audio unlock, graphics-context-loss toast, font-race label
  redraws, mobile minimap/panel overlap fixes, and root-domain
  portability (relative paths, `.nojekyll`).

## 2.0.0

- Professional edition of the portfolio: honest identity (Video Editor ·
  Motion Designer · Digital Creator), professional sections only, new
  contact email, custom card photography.
