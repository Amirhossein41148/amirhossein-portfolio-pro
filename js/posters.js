/* =========================================================================
   POSTERS — procedurally drawn card art on <canvas>.
   No external images: everything is generated at runtime, so nothing can
   404, hotlink-block, or leak a tracking request. Each function returns a
   canvas that is used BOTH in the DOM cards and as a the 3D engine texture.

   TO ADD A NEW POSTER: write drawX(ctx, W, H) and register it in POSTERS.
   ========================================================================= */

const P = {
  // helpers ---------------------------------------------------------------
  grad(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  },
  radial(ctx, x, y, r, stops) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  },
  circle(ctx, x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  },
  ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  },
  glow(ctx, colour, blur, fn) {
    ctx.save(); ctx.shadowColor = colour; ctx.shadowBlur = blur; fn(); ctx.restore();
  },
  // avatar face: two eyes + smile
  avatarFace(ctx, cx, cy, s, eye = '#12121c', blush = 'rgba(255,120,150,.55)') {
    P.ellipse(ctx, cx - s * 0.34, cy, s * 0.15, s * 0.21, eye);
    P.ellipse(ctx, cx + s * 0.34, cy, s * 0.15, s * 0.21, eye);
    P.circle(ctx, cx - s * 0.30, cy - s * 0.07, s * 0.055, '#ffffff');
    P.circle(ctx, cx + s * 0.38, cy - s * 0.07, s * 0.055, '#ffffff');
    P.ellipse(ctx, cx - s * 0.62, cy + s * 0.20, s * 0.16, s * 0.09, blush);
    P.ellipse(ctx, cx + s * 0.62, cy + s * 0.20, s * 0.16, s * 0.09, blush);
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.26, s * 0.20, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = eye; ctx.lineWidth = Math.max(2, s * 0.055);
    ctx.lineCap = 'round'; ctx.stroke();
  },
  stars(ctx, W, H, n, colour = 'rgba(255,255,255,.85)') {
    for (let i = 0; i < n; i++) {
      const x = Math.random() * W, y = Math.random() * H * 0.6, r = Math.random() * 1.6 + 0.4;
      ctx.globalAlpha = 0.3 + Math.random() * 0.7;
      P.circle(ctx, x, y, r, colour);
    }
    ctx.globalAlpha = 1;
  },
  scan(ctx, W, H, alpha = 0.07) {
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);
  },
  frame(ctx, W, H, colour) {
    ctx.strokeStyle = colour; ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, W - 24, H - 24);
    // corner ticks
    ctx.strokeStyle = colour; ctx.lineWidth = 3;
    const c = 26;
    [[12, 12, 1, 1], [W - 12, 12, -1, 1], [12, H - 12, 1, -1], [W - 12, H - 12, -1, -1]]
      .forEach(([x, y, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(x, y + sy * c); ctx.lineTo(x, y); ctx.lineTo(x + sx * c, y);
        ctx.stroke();
      });
  },
  caption(ctx, W, H, title, sub, colour) {
    const g = P.grad(ctx, 0, H * 0.62, 0, H, [[0, 'rgba(6,6,12,0)'], [0.55, 'rgba(6,6,12,.86)'], [1, 'rgba(6,6,12,.97)']]);
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.62, W, H * 0.38);
    ctx.textAlign = 'center';
    P.glow(ctx, colour, 18, () => {
      ctx.fillStyle = colour;
      ctx.font = `700 ${Math.round(W * 0.082)}px Manrope, "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(title, W / 2, H * 0.875);
    });
    ctx.fillStyle = 'rgba(226,232,255,.72)';
    ctx.font = `500 ${Math.round(W * 0.045)}px Inter, system-ui, sans-serif`;
    ctx.fillText(sub, W / 2, H * 0.945);
  }
};

/* ═══════════════ PROFESSIONAL CARDS (600x800, 3:4) ═════════════════════
   One parametric renderer for every skills / projects gallery card: a dark
   dark scene, a glowing monogram, orbit rings and a captioned footer. The
   per-card specs live here; the content itself lives in js/data.js. */

const PRO_CARD_SPECS = {
  // skills
  premiere:   { mono:'Pr', title:'PREMIERE PRO',    sub:'VIDEO EDITING',        accent:'#9999ff' },
  photoshop:  { mono:'Ps', title:'PHOTOSHOP',       sub:'IMAGE & DESIGN',       accent:'#31a8ff' },
  afterfx:    { mono:'Ae', title:'AFTER EFFECTS',   sub:'MOTION GRAPHICS · VFX', accent:'#d291ff' },
  motion:     { mono:'Mo', title:'MOTION DESIGN',   sub:'ANIMATION & RHYTHM',   accent:'#c98aa0' },
  // projects
  harmonia:    { mono:'Ha', title:'HARMONIA',       sub:'MUSIC PLAYER · v3.0.0', accent:'#7fb7bd' },
  portfolio3d: { mono:'3D', title:'3D PORTFOLIO',   sub:'INTERACTIVE 3D SHOWCASE', accent:'#a58fc4' }
};

function drawProCard(spec) {
  return function (ctx, W, H) {
    ctx.fillStyle = P.grad(ctx, 0, 0, 0, H, [[0, '#0b0b1c'], [0.55, '#101028'], [1, '#06060f']]);
    ctx.fillRect(0, 0, W, H);
    P.stars(ctx, W, H, 46, 'rgba(200,210,255,.7)');
    // horizon grid glow
    ctx.save();
    ctx.globalAlpha = 0.20; ctx.strokeStyle = spec.accent; ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) { const y = H * 0.56 + i * i * 3.2; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.restore();
    const cx = W / 2, cy = H * 0.40, R = W * 0.30;
    // orbit rings
    P.glow(ctx, spec.accent, 16, () => {
      ctx.strokeStyle = spec.accent; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    });
    P.circle(ctx, cx + R * 1.22, cy, 7, spec.accent);
    P.circle(ctx, cx - R, cy, 5, '#ffffff');
    // monogram
    ctx.textAlign = 'center';
    P.glow(ctx, spec.accent, 26, () => {
      ctx.fillStyle = '#f2f4ff';
      ctx.font = `900 ${Math.round(W * 0.30)}px Manrope, "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(spec.mono, cx, cy + W * 0.105);
    });
    // equalizer ticks under the ring (a nod to timeline / waveform work)
    ctx.fillStyle = spec.accent;
    const n = 15, bw = W * 0.032, gap = W * 0.018, x0 = cx - (n * bw + (n - 1) * gap) / 2;
    for (let i = 0; i < n; i++) {
      const h = (Math.sin(i * 1.7) * 0.5 + 0.5) * H * 0.055 + H * 0.018;
      ctx.globalAlpha = 0.35 + (h / (H * 0.075)) * 0.65;
      ctx.fillRect(x0 + i * (bw + gap), H * 0.60 - h, bw, h);
    }
    ctx.globalAlpha = 1;
    P.scan(ctx, W, H, 0.05);
    P.frame(ctx, W, H, spec.accent);
    P.caption(ctx, W, H, spec.title, spec.sub, spec.accent);
  };
}

/* ═══════════════ SHOWREEL — play-button art, no photo ═════════════════
   The featured Projects card: a champagne ring with a filled play
   triangle on the standard dark card scene. Procedural, like every
   fallback here — the card never carries an image. */
function drawShowreel(ctx, W, H) {
  const accent = '#c8a96a';
  ctx.fillStyle = P.grad(ctx, 0, 0, 0, H, [[0, '#0d1016'], [0.55, '#10131a'], [1, '#08090d']]);
  ctx.fillRect(0, 0, W, H);
  P.stars(ctx, W, H, 30, 'rgba(220,215,200,.55)');
  const cx = W / 2, cy = H * 0.40, R = W * 0.30;
  P.glow(ctx, accent, 18, () => {
    ctx.strokeStyle = accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  });
  // filled play triangle, optically centred
  P.glow(ctx, accent, 22, () => {
    ctx.fillStyle = '#ecebe6';
    const s = R * 0.62;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.52, cy - s * 0.62);
    ctx.lineTo(cx - s * 0.52, cy + s * 0.62);
    ctx.lineTo(cx + s * 0.72, cy);
    ctx.closePath(); ctx.fill();
  });
  // timeline ticks under the ring
  ctx.fillStyle = accent;
  const n = 15, bw = W * 0.032, gap = W * 0.018, x0 = cx - (n * bw + (n - 1) * gap) / 2;
  for (let i = 0; i < n; i++) {
    const h = (Math.sin(i * 1.7) * 0.5 + 0.5) * H * 0.055 + H * 0.018;
    ctx.globalAlpha = 0.35 + (h / (H * 0.075)) * 0.65;
    ctx.fillRect(x0 + i * (bw + gap), H * 0.60 - h, bw, h);
  }
  ctx.globalAlpha = 1;
  P.scan(ctx, W, H, 0.05);
  P.frame(ctx, W, H, accent);
  P.caption(ctx, W, H, 'SHOWREEL', 'VIDEO EDITING SAMPLES', accent);
}

/* ═══════════════════ PROFILE (500x500, square fallback) ═════════════════ */
function drawProfile(ctx, W, H) {
  ctx.fillStyle = P.grad(ctx, 0, 0, W, H, [[0, '#1b0a3a'], [0.55, '#3a0f5e'], [1, '#0a0418']]);
  ctx.fillRect(0, 0, W, H);
  P.stars(ctx, W, H, 40, 'rgba(220,200,255,.75)');

  const cx = W / 2, cy = H * 0.52, s = W * 0.20;
  // shoulders
  ctx.fillStyle = '#141426';
  ctx.beginPath();
  ctx.moveTo(cx - s * 1.75, H);
  ctx.quadraticCurveTo(cx - s * 1.55, cy + s * 0.80, cx, cy + s * 0.70);
  ctx.quadraticCurveTo(cx + s * 1.55, cy + s * 0.80, cx + s * 1.75, H);
  ctx.closePath(); ctx.fill();
  // collar
  P.glow(ctx, '#c8a96a', 18, () => {
    ctx.strokeStyle = '#c8a96a'; ctx.lineWidth = Math.max(2, s * 0.075);
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.85, cy + s * 0.78);
    ctx.quadraticCurveTo(cx, cy + s * 1.05, cx + s * 0.85, cy + s * 0.78);
    ctx.stroke();
  });
  // head
  P.circle(ctx, cx, cy - s * 0.15, s * 0.86, '#f7dcc0');
  // hair
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.30, s * 0.92, Math.PI * 0.98, Math.PI * 2.02);
  ctx.quadraticCurveTo(cx + s * 0.55, cy - s * 0.55, cx, cy - s * 0.72);
  ctx.quadraticCurveTo(cx - s * 0.55, cy - s * 0.55, cx - s * 0.92, cy - s * 0.30);
  ctx.fill();
  P.avatarFace(ctx, cx, cy - s * 0.10, s * 0.70);
  // visor glow across the eyes
  P.glow(ctx, '#c8a96a', 22, () => {
    ctx.fillStyle = 'rgba(200,169,106,.20)';
    ctx.fillRect(cx - s * 0.92, cy - s * 0.34, s * 1.84, s * 0.30);
    ctx.strokeStyle = 'rgba(200,169,106,.75)'; ctx.lineWidth = 2;
    ctx.strokeRect(cx - s * 0.92, cy - s * 0.34, s * 1.84, s * 0.30);
  });
  P.scan(ctx, W, H, 0.05);
  P.frame(ctx, W, H, '#c8a96a');
  ctx.textAlign = 'center';
  P.glow(ctx, '#c8a96a', 16, () => {
    ctx.fillStyle = '#ecebe6';
    ctx.font = `700 ${Math.round(W * 0.072)}px Manrope, "Segoe UI", system-ui, sans-serif`;
    ctx.fillText('AS', cx, H * 0.93);
  });
}

/* ---------------------------- registry -------------------------------- */
const POSTERS = {
  // profile — 1:1
  profile: drawProfile
};
Object.keys(PRO_CARD_SPECS).forEach(key => { POSTERS[key] = drawProCard(PRO_CARD_SPECS[key]); });
POSTERS.showreel = drawShowreel;

const _posterCache = {};

/** Render a poster to a fresh canvas. Cached by key+size. */
function makePoster(key, W = 600, H = 900) {
  const id = `${key}_${W}x${H}`;
  if (_posterCache[id]) return _posterCache[id];
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const fn = POSTERS[key];
  if (fn) {
    fn(ctx, W, H);
  } else {
    ctx.fillStyle = '#12121c'; ctx.fillRect(0, 0, W, H);
    P.frame(ctx, W, H, '#c8a96a');
    P.caption(ctx, W, H, String(key).toUpperCase(), 'no artwork yet', '#c8a96a');
  }
  _posterCache[id] = cv;
  return cv;
}

/* ═══════════════════════ IMAGE-WITH-FALLBACK LOADER ═════════════════════
   Tries to load `src` (your photo in assets/). If it 404s or is missing, the
   drawn artwork for `key` is used instead. Either way you get a canvas at the
   exact target size, cover-cropped from the centre so aspect never distorts.

   makeCard(key, src, W, H, onReady, opts)
     onReady(canvas, usedImage)  fires once the decision is made
     opts.decor       { title, sub, accent } — repaints the frame and
                      caption on top of your photo so it still reads as a card
     opts.forTexture  true when the canvas will be uploaded to GPU 3D. Enables
                      the taint check below, which is REQUIRED for the 3D engine.

   ░░ THREE BUGS LIVED HERE — DO NOT REINTRODUCE THEM ░░

   1. `img.crossOrigin = 'anonymous'` used to be set on EVERY image, including
      the relative ones in assets/. That one line is why no photo ever appeared
      when index.html was opened directly (file://) — the normal case for a PC
      double-click and for a folder unzipped on Android. A file:// image has an
      opaque origin, so an anonymous CORS request for it can never succeed:
      onerror fired for all ten photos and every card silently fell back to
      drawn art. Verified in Chrome — the same file loads WITHOUT the attribute
      and fails WITH it. crossOrigin only means anything for a genuinely
      cross-origin URL, so only such a URL gets it now.

   2. Drawing a file:// image into a canvas TAINTS that canvas. A tainted canvas
      cannot be uploaded as a GPU 3D texture: the 3D engine throws SecurityError on
      every frame, the render loop's fallback path throws too, and the entire
      3D scene goes black — far worse than one missing picture. So a photo bound
      for a texture is trial-drawn into a 1x1 scratch canvas first; if that
      cannot be read back, the photo is refused and the (always safe) drawn art
      is kept. The real canvas is never touched, because tainting is permanent.
      DOM cards in the panels pass forTexture:false and DO show the photo —
      display never needs readback, so those are safe either way.

   3. Ten full-size photos decoding at once is an out-of-memory risk on a phone
      (a full-size photo alone can be ≈ 17 MB decoded). OOM shows up as a lost
      GPU 3D context — another black screen. Loads now go through a small queue,
      and each decoded image is released as soon as it has been drawn.
   ===================================================================== */
function isCrossOrigin(src) {
  /* data: and blob: are same-origin by definition, but `new URL(...).origin`
     reports "null" for them — which made this return true and put a pointless
     (and on some engines fatal) crossOrigin attribute on every baked photo.
     Check them explicitly and first. */
  if (/^(data|blob):/i.test(src)) return false;
  // no scheme and no protocol-relative prefix => relative path => same origin
  if (!/^[a-z][a-z0-9+.-]*:/i.test(src) && !/^\/\//.test(src)) return false;
  try {
    return new URL(src, location.href).origin !== location.origin;
  } catch (e) {
    return false;
  }
}

/* Would drawing this image poison a canvas for GPU 3D? Test on a throwaway. */
function taintsCanvas(img) {
  try {
    const t = document.createElement('canvas');
    t.width = t.height = 1;
    const tc = t.getContext('2d');
    tc.drawImage(img, 0, 0, 1, 1);
    tc.getImageData(0, 0, 1, 1);
    return false;
  } catch (e) {
    return true;
  }
}

/* ── decode queue ──────────────────────────────────────────────────────────
   Two at a time on a phone, four on a desktop. Keeps peak memory bounded so a
   mid-range Android never loses its GPU 3D context while the gallery loads. */
const _imgQueue = [];
let _imgActive = 0;
function _queueLimit() {
  return (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 2 : 4;
}
function _pump() {
  while (_imgActive < _queueLimit() && _imgQueue.length) {
    const job = _imgQueue.shift();
    _imgActive++;
    job(() => { _imgActive--; _pump(); });
  }
}
/* exposed so a test can prove the queue actually drains */
function imgQueueState() { return { queued: _imgQueue.length, active: _imgActive }; }

function decorate(ctx, W, H, decor) {
  if (!decor) return;
  const accent = decor.accent || '#c8a96a';
  P.scan(ctx, W, H, 0.045);
  P.frame(ctx, W, H, accent);
  if (decor.title) P.caption(ctx, W, H, decor.title, decor.sub || '', accent);
}

function makeCard(key, src, W, H, onReady, opts) {
  opts = opts || {};
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  const drawFallback = () => {
    const art = makePoster(key, W, H);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(art, 0, 0, W, H);
  };

  // paint the fallback immediately so nothing is ever blank
  drawFallback();

  const finish = (used) => {
    cv._usedImage = used;
    if (onReady) onReady(cv, used);
  };

  if (!src) {
    // async so callers can rely on onReady never firing before they return
    setTimeout(() => finish(false), 0);
    return cv;
  }

  _imgQueue.push((release) => {
    let settled = false;
    const img = new Image();
    // ONLY for a real cross-origin URL — see note 1 above.
    if (isCrossOrigin(src)) img.crossOrigin = 'anonymous';

    const done = (used) => {
      if (settled) return;
      settled = true;
      img.onload = img.onerror = null;
      img.src = '';                 // let the decoded bitmap go — note 3
      release();
      finish(used);
    };

    img.onload = () => {
      if (!img.width || !img.height) return done(false);   // decoded to nothing
      if (opts.forTexture && taintsCanvas(img)) {          // note 2
        cv._taintRefused = true;
        return done(false);
      }
      // cover-crop into W x H
      const ir = img.width / img.height, tr = W / H;
      let sw = img.width, sh = img.height, sx = 0, sy = 0;
      if (ir > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; }
      else         { sh = img.width / tr;  sy = (img.height - sh) / 2; }
      try {
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      } catch (e) {
        drawFallback();                                    // never leave it half-drawn
        return done(false);
      }
      // keep the frame + caption on top of your photo
      if (opts.decor) decorate(ctx, W, H, opts.decor);
      else if (typeof cv._decorate === 'function') cv._decorate(ctx, W, H);
      done(true);
    };

    img.onerror = () => done(false);

    // A photo that never resolves must not wedge the queue.
    setTimeout(() => { if (!settled) done(false); }, 15000);

    img.src = src;
  });
  _pump();

  return cv;
}

window.makePoster = makePoster;
window.makeCard = makeCard;
window.imgQueueState = imgQueueState;
window.POSTERS = POSTERS;
window.P = P;
