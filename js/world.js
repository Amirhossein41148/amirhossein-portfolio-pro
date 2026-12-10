/* =========================================================================
   WORLD — the 3D engine.

   Formal edition: a calm, architectural gallery plaza. Flat zone inlays and
   floating labels instead of vertical structures; gallery cards as quiet
   exhibits on floor plates; one distant ring of plain architectural massing
   for a backdrop; restrained bloom only (no chromatic aberration, no film
   grain); a few slow dust motes. Quality tiers so phones stay smooth.

   Card galleries BILLBOARD toward the player, so text is never mirrored.
   Photo support: assets/… images are used when present, drawn art otherwise.
   Depends on: THREE r128, DATA, SIZES, makeCard/makePoster (posters.js)
   ========================================================================= */

/* ── URL overrides, handy for testing on a desktop ──────────────────────────
     ?mobile=1   force the touch UI (joystick + look pad)
     ?mobile=0   force the desktop UI
     ?fx=low     force the reduced-quality tier
     ?fx=high    force the full-quality tier
   ------------------------------------------------------------------------ */
const QS = new URLSearchParams(location.search);

const IS_MOBILE = QS.get('mobile') === '1' ? true
  : QS.get('mobile') === '0' ? false
  : (/Android|iPhone|iPad|iPod|Mobile|Silk/i.test(navigator.userAgent)
     || (window.matchMedia && matchMedia('(pointer: coarse)').matches));

/* ══════════════════ GPU CAPABILITY PROBE ══════════════════════════════════
   The v6 build died on phones with a BLACK SCREEN. Cause: the 3D engine forward-
   renders, so every light is compiled as uniforms into every material's
   fragment shader. v6 created 21 PointLights (10 of them one-per-card), which
   needs ~126 uniform vectors before textures/fog/tonemapping are counted.
   Mid-range Android caps MAX_FRAGMENT_UNIFORM_VECTORS at 224-256, so the
   shader failed to LINK and nothing was ever drawn.

   So: ask the GPU what it can take, then pick a tier that fits. Never assume.
   ------------------------------------------------------------------------ */
function probeGPU() {
  const out = {
    ok: false, fragUniforms: 0, maxTexture: 0, renderer: '', tier: 'low',
    reason: '', gl: null, canvas: null, webgl2: false
  };

  /* CRITICAL: probe the REAL canvas we will render into, and keep the context.
     v7 created a throwaway probe canvas and then let the 3D engine create a second
     context. Desktop browsers allow ~16 live GPU 3D contexts, but plenty of
     Android WebViews and older iOS Safari allow very few — sometimes one — so
     the renderer's context creation silently returned null and the scene never
     drew. One context, created once, handed to the 3D engine. */
  let cv = null;
  try {
    cv = document.getElementById('scene');
  } catch (e) { /* fall through */ }
  if (!cv) {
    try { cv = document.createElement('canvas'); } catch (e) {
      out.reason = 'Cannot create a canvas element.';
      return out;
    }
  }
  out.canvas = cv;

  const attrs = {
    alpha: false, antialias: !IS_MOBILE, depth: true, stencil: false,
    powerPreference: 'default',
    failIfMajorPerformanceCaveat: false,
    preserveDrawingBuffer: false
  };

  let gl = null;
  try {
    gl = cv.getContext('webgl2', attrs);
    if (gl) out.webgl2 = true;
    if (!gl) gl = cv.getContext('webgl', attrs);
    if (!gl) gl = cv.getContext('experimental-webgl', attrs);
  } catch (e) {
    out.reason = 'GPU 3D threw: ' + e.message;
    return out;
  }
  if (!gl) {
    out.reason = 'This browser or device refused to create a GPU 3D context. ' +
      'Hardware acceleration may be disabled.';
    return out;
  }

  out.ok = true;
  out.gl = gl;

  try {
    out.fragUniforms = gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) || 0;
    out.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) out.renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '';
  } catch (e) { /* keep defaults */ }

  const u = out.fragUniforms;
  const soft = IS_MOBILE ? 0 : 1;
  // Tier from the real uniform budget, not from the user agent.
  if (u >= 900 && soft) out.tier = 'ultra';
  else if (u >= 500 && soft) out.tier = 'high';
  else if (u >= 260) out.tier = 'mid';
  else out.tier = 'low';

  /* A phone reporting a big budget is still a phone: thermal and fill-rate
     limited. Cap mobile at 'mid' regardless of what it claims. */
  if (IS_MOBILE && (out.tier === 'ultra' || out.tier === 'high')) out.tier = 'mid';

  return out;
}

const GPU = probeGPU();

/* ?fx=low|mid|high|ultra forces a tier; ?fx also still accepts low/high */
const FORCED = QS.get('fx');
const TIER = (FORCED && /^(low|mid|high|ultra)$/.test(FORCED)) ? FORCED : GPU.tier;
const FX_LOW = TIER === 'low' || TIER === 'mid';

/* ── Tier table ────────────────────────────────────────────────────────────
   `lights` is the hard cap on real PointLights added to the scene. Card glow
   and column glow fall back to additive meshes, which cost zero uniforms.
   ------------------------------------------------------------------------ */
const TIERS = {
  low:   { particles: 0,   bloom: 0.15, pixelRatio: 1.5,  lights: 3,
           antialias: false, minimap: 200, fog: 0.009, far: 300 },
  mid:   { particles: 180, bloom: 0.17, pixelRatio: 1.75, lights: 5,
           antialias: false, minimap: 220, fog: 0.008, far: 340 },
  high:  { particles: 250, bloom: 0.18, pixelRatio: 2,    lights: 6,
           antialias: true,  minimap: 240, fog: 0.0065, far: 420 },
  ultra: { particles: 250, bloom: 0.20, pixelRatio: 2.5,  lights: 6,
           antialias: true,  minimap: 240, fog: 0.0065, far: 420 }
};

const CFG = {
  walkSpeed: 7.6,
  sprintMul: 2.05,
  accel: 12,
  friction: 9,
  lookSens: 0.0022,
  touchSens: 0.0034,
  pitchLimit: Math.PI / 2.4,
  eyeHeight: 1.72,
  bob: { amp: 0.055, freq: 9.5 },
  bounds: 60,
  /* How much of the world the minimap covers: the walkable area (±60) plus
     breathing room, so the boundary, zones and gallery rings sit in context. */
  mapExtent: 74,

  tier: TIER,
  gpu: GPU,
  q: TIERS[TIER] || TIERS.low,

  colors: {
    cyan: 0xc8a96a, pink: 0xc8a96a, purple: 0xc8a96a,
    gold: 0xc8a96a, mint: 0xc8a96a, bg: 0x0a0c10
  }
};

const World = {
  scene: null, camera: null, renderer: null, composer: null, clock: null,
  bloomPass: null,
  nodes: [], cards: [], particles: null,
  yaw: 0, pitch: 0,
  vel: null,
  keys: Object.create(null),
  joy: { x: 0, y: 0, active: false },     // -1..1 from the on-screen stick
  locked: false, bobT: 0, activeNode: null,
  flight: null,           // active cinematic flight (flyTo) — see _flightStep
  introFlight: null,      // the one-off spawn glide (intro)
  navHold: null,          // landing spot of a nav teleport — proximity is hands-off until the player walks away from it
  dismissed: null,        // zone whose panel the visitor closed by hand — proximity must not reopen it while they are still inside
  bloomOn: true, ready: false,
  openedBy: null,         // 'walk' | 'nav' — how the current panel was opened; only 'walk' panels auto-close
  _dwellFor: null, _dwellT: 0,   // proximity dwell: a zone must be occupied 350ms before its panel opens
  inputBlocked: false,                    // true while the lightbox is open
  hoverLabel: null,                       // zone id under the cursor (desktop hover raycast)
  _tmpV: null,
  lightBudget: 0, lightsUsed: 0, renderFails: 0,

  /* Only hands out a real PointLight while the tier's budget allows it.
     Everything else gets an additive glow sprite, which costs no uniforms —
     this is what keeps the fragment shader inside a phone's limit. */
  _light(colour, intensity, distance, decay) {
    if (this.lightsUsed >= this.lightBudget) return null;
    this.lightsUsed++;
    return new THREE.PointLight(colour, intensity, distance, decay || 2);
  },

  /* Drop everything built so far so init() can be retried from scratch on a
     lower tier. Without this the retry would stack a second scene on top of the
     first and run out of memory on the very device we're trying to rescue. */
  reset() {
    this.ready = false;
    if (this.flight) { this.flight.resolve({ cancelled: true, reason: 'reset' }); this.flight = null; }
    this.introFlight = null;
    try {
      if (this.scene) {
        this.scene.traverse(o => {
          if (o.geometry && o.geometry.dispose) o.geometry.dispose();
          const m = o.material;
          if (m) {
            (Array.isArray(m) ? m : [m]).forEach(mm => {
              if (mm.map && mm.map.dispose) mm.map.dispose();
              if (mm.dispose) mm.dispose();
            });
          }
        });
      }
    } catch (e) { /* best effort */ }

    this.scene = null;
    this.camera = null;
    this.composer = null;
    this.bloomPass = null;
    this.nodes = [];
    this.cards = [];
    this.particles = null;
    this._shafts = null;
    this._govAcc = 0; this._govFrames = 0; this._govCool = 0;
    this.lightsUsed = 0;
    this.renderFails = 0;

    // keep the same renderer/context — creating another is what mobile hates
    if (this.renderer && this.renderer.renderLists) {
      try { this.renderer.renderLists.dispose(); } catch (e) { /* ignore */ }
    }
  },

  /* Rewrite the active tier to the cheapest settings for a retry. */
  forceLowTier() {
    CFG.tier = 'low';
    CFG.q = TIERS.low;
    this.bloomOn = false;
    if (typeof window !== 'undefined') window.TIER = 'low';
  },

  /* ---------------------------------------------------------------- init */
  init(canvas) {
    if (!GPU.ok) throw new Error(GPU.reason || 'GPU 3D unavailable');
    if (window.__bootlog) __bootlog('Starting renderer…');

    this.lightBudget = CFG.q.lights;
    this.lightsUsed = 0;

    this.clock = new THREE.Clock();
    this.vel = new THREE.Vector3();
    this._tmpV = new THREE.Vector3();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(CFG.colors.bg);
    this.scene.fog = new THREE.FogExp2(CFG.colors.bg, CFG.q.fog);

    this.camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.1, CFG.q.far);
    // YXZ: yaw on Y then pitch on X. Any other order bleeds pitch into roll
    // and visibly tilts the horizon while looking around.
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(0, CFG.eyeHeight, 36);
    this.yaw = 0;
    this.pitch = -0.02;

    /* Reuse the renderer across a retry. Building a second renderer means
       a second context, which is exactly what mobile refuses. */
    if (!this.renderer) {
      const opts = {
        canvas,
        antialias: CFG.q.antialias,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false
      };
      if (GPU.gl && GPU.canvas === canvas) opts.context = GPU.gl;

      try {
        this.renderer = new THREE.WebGLRenderer(opts);
      } catch (e) {
        // last resort: let the 3D engine make its own context with plain defaults
        if (window.__bootlog) __bootlog('Retrying renderer without shared context…');
        this.renderer = new THREE.WebGLRenderer({
          canvas, antialias: false, failIfMajorPerformanceCaveat: false
        });
      }
    }

    /* Mobile GPUs are fill-rate bound: at devicePixelRatio 3 a 1080p phone
       renders ~7M pixels a frame and thermally throttles within seconds.
       The tier value is the CAP; the governor in frame() steps the live
       ratio down (and back up) from here as frame times demand. */
    const dpr = Math.min(devicePixelRatio || 1, CFG.q.pixelRatio);
    this._prCap = dpr;
    this._pr = dpr;
    this._govAcc = 0; this._govFrames = 0; this._govCool = 0;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    /* If the context is lost (backgrounded tab, GPU reset, thermal throttle)
       the canvas goes black permanently unless we handle it.
       Registered ONCE (see the _bound guard below): a low-tier retry re-runs
       init(), and stacking duplicate lost/restored/resize handlers made
       every retry handle the same event one more time than the last.
       Before the first frame, a lost context is a boot failure and keeps the
       __bootFail path. AFTER the scene is running it is usually transient —
       a toast, not an error card; __bootFail would be swallowed there anyway
       because the loader is already gone. */
    if (!this._bound) {
      canvas.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        this.contextLost = true;
        if (!this.ready) {
          if (window.__bootFail) {
            __bootFail('The graphics context was lost.',
              'This usually means the GPU reset or the device ran low on memory. Reload to recover.');
          }
          return;
        }
        this._toast(true, false);
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => {
          if (this.contextLost) this._toast(true, true);   // still gone after 5s: offer the reload
        }, 5000);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        this.contextLost = false;
        clearTimeout(this._toastTimer);
        this._toast(false, false);
        this._resize();
      });
      const rb = document.querySelector('#toast .toast-reload');
      if (rb) rb.addEventListener('click', () => location.reload());
    }

    if (window.__bootlog) __bootlog('Building the scene…');
    this._lights();
    this._ground();
    this._skyDome();
    this._backdrop();
    this._hall();
    this._nodes();
    this._waylines();
    this._galleries();
    this._particles();

    if (window.__bootlog) __bootlog('Compiling shaders…');
    this._composer();

    /* Force every shader to compile NOW, while we can still report a failure,
       instead of discovering it silently on the first frame. On a device that
       can't take the scene this is where it throws — with a message. */
    try {
      this.renderer.compile(this.scene, this.camera);
    } catch (e) {
      throw new Error('Shader compilation failed: ' + (e && e.message ? e.message : e));
    }

    /* Draw one frame right now, before the loader is dismissed. If the GPU
       can't render this scene we find out here, synchronously, and can report
       it — rather than hiding the loader to reveal a black page. */
    try {
      this.renderer.render(this.scene, this.camera);
    } catch (e) {
      throw new Error('First render failed: ' + (e && e.message ? e.message : e));
    }

    if (!this._bound) {
      addEventListener('resize', () => this._resize());
      addEventListener('orientationchange', () => setTimeout(() => this._resize(), 250));
      this._bound = true;
    }
    this.ready = true;
    if (window.__bootlog) __bootlog('Scene ready.');
  },

  /* -------------------------------------------------------------- lights */
  _lights() {
    // Calm, neutral lighting: a soft ambient base, a hemisphere fill and ONE
    // warm directional key. No coloured rim lights.
    this.scene.add(new THREE.AmbientLight(0xdfe4ee, 0.7));
    this.scene.add(new THREE.HemisphereLight(0x2a3040, 0x0a0c10, 0.5));

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 0.6);
    this.keyLight.position.set(30, 48, 18);
    this.scene.add(this.keyLight);

    /* Warm point lights above the three hero zones only (About, Skills,
       Projects), high and soft. The tier's light budget still applies —
       _light() returns null past it and the zone stays ambient-lit. For
       the two gallery wings the light sits 5 units toward the card row,
       so the exhibits — not the empty zone centre — get the warmth. */
    const hero = { about: 1, skills: 1, projects: 1 };
    DATA.nodes.forEach(n => {
      if (!hero[n.id]) return;
      const l = this._light(0xffe2b8, 0.8, 42, 1.6);
      if (l) {
        const lx = n.row ? n.x + Math.sign(n.row.cx - n.x) * 5 : n.x;
        l.position.set(lx, 9, n.z);
        this.scene.add(l);
      }
    });
  },

  /* -------------------------------------------------------------- ground */
  /* Polished dark floor texture (POT, repeated): near-black panels with
     faint large-format seams and a broad diagonal sheen — a fake
     reflection gradient, no real reflector. Mipmaps + anisotropy keep
     the seams from shimmering at grazing angles. */
  _floorTexture() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1024;
    const c = cv.getContext('2d');
    c.fillStyle = '#0d1016';
    c.fillRect(0, 0, 1024, 1024);
    c.strokeStyle = 'rgba(255,255,255,.030)';
    c.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      const p = i * 256;
      c.beginPath(); c.moveTo(p, 0); c.lineTo(p, 1024); c.stroke();
      c.beginPath(); c.moveTo(0, p); c.lineTo(1024, p); c.stroke();
    }
    const g = c.createLinearGradient(0, 0, 1024, 1024);
    g.addColorStop(0, 'rgba(255,226,184,0)');
    g.addColorStop(0.5, 'rgba(255,226,184,.055)');
    g.addColorStop(1, 'rgba(255,226,184,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 1024);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    tex.encoding = THREE.sRGBEncoding;
    return this._texSetup(tex, cv);
  },

  /* Soft radial gradient sprite texture (POT), shared by the centre
     light pool and its contact shadow. */
  _radialTexture(inner, outer) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 512;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(256, 256, 8, 256, 256, 254);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    return this._texSetup(tex, cv);
  },

  _ground() {
    const size = CFG.bounds * 2 + 46;

    // dark polished floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ map: this._floorTexture(), metalness: 0.25, roughness: 0.62 })
    );
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    // one large-format hairline grid, barely there
    const grid = new THREE.GridHelper(size, 30, 0x232833, 0x171c26);
    grid.material.transparent = true;
    grid.material.opacity = 0.06;
    grid.position.y = 0.02;
    this.scene.add(grid);

    // The plaza centre is marked by light, not by an object: a soft warm
    // radial pool (additive, no real PointLight — the tier light budget is
    // untouched) over a subtle contact shadow. No text on the floor.
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(17.5, 48),
      new THREE.MeshBasicMaterial({
        map: this._radialTexture('rgba(0,0,0,.5)', 'rgba(0,0,0,0)'),
        transparent: true, opacity: 0.55, depthWrite: false
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.024;
    this.scene.add(shadow);

    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(16, 64),
      new THREE.MeshBasicMaterial({
        map: this._radialTexture('rgba(255,226,184,.20)', 'rgba(255,226,184,0)'),
        transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.026;
    pool.userData.lightPool = true;
    this.scene.add(pool);
  },

  _skyDome() {
    // Smooth vertical gradient dome: bg at the horizon, a touch lighter up.
    const cv = document.createElement('canvas');
    cv.width = 4; cv.height = 512;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 512, 0, 0);
    g.addColorStop(0, '#0a0c10');
    g.addColorStop(1, '#0d1016');
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 512);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    this._texSetup(tex, cv);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(240, 24, 12),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(dome);
  },

  /* --------------------------------------------------- texture setup
     One place decides mipmaps/filtering for every CanvasTexture.
     Rule (the Android black-texture lesson, preserved): mipmaps are only
     legal when the context is WebGL2 OR the canvas is power-of-two —
     asking an older mobile GPU to mip an NPOT texture renders it BLACK.
     Every canvas in this scene is now POT by construction, so mipmaps +
     trilinear filtering + full anisotropy are the norm; the NPOT branch
     stays as the safe fallback for any future non-POT canvas. */
  _texSetup(tex, cv) {
    const pot = (v) => v > 0 && (v & (v - 1)) === 0;
    const isPOT = pot(cv.width) && pot(cv.height);
    const caps = (this.renderer && this.renderer.capabilities) || {};
    tex.anisotropy = caps.getMaxAnisotropy ? caps.getMaxAnisotropy() : 1;
    if (caps.isWebGL2 || isPOT) {
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
    } else {
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
    }
    tex.magFilter = THREE.LinearFilter;
    return tex;
  },

  /* ------------------------------------------------------------- backdrop
     One distant ring of plain architectural massing: dark flat-shaded boxes,
     no edges, no textures, no beacons. Fog does the rest. */
  _backdrop() {
    /* ONE soft architectural horizon: an open cylinder whose texture is a
       vertical alpha gradient (lit base fading to nothing) with faint
       vertical fins and a champagne hairline at the base. No discrete
       blocks, nothing for the eye to count. */
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 256;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0, 'rgba(24,29,40,.55)');
    g.addColorStop(1, 'rgba(24,29,40,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 256);
    c.fillStyle = 'rgba(255,255,255,.035)';
    for (let x = 0; x < 1024; x += 16) c.fillRect(x, 0, 1, 256);
    c.fillStyle = 'rgba(200,169,106,.25)';
    c.fillRect(0, 255, 1024, 1);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = 8;
    tex.encoding = THREE.sRGBEncoding;
    this._texSetup(tex, cv);
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(CFG.bounds + 34, CFG.bounds + 34, 30, 96, 1, true),
      new THREE.MeshBasicMaterial({
        map: tex, side: THREE.BackSide, transparent: true,
        depthWrite: false, fog: false
      })
    );
    wall.position.y = 15;
    wall.renderOrder = -1;
    this.scene.add(wall);
  },

  /* ---------------------------------------------------------- the hall
     A large gallery hall around the plaza, all procedural: tall wall
     panels with champagne inset trim (one repeated POT texture), a
     coffered ceiling with instanced linear light strips, a regular
     rhythm of instanced pilasters along the walls, and — on high/ultra —
     slow volumetric-looking light shafts over the three hero zones.
     Walls sit at bounds+2, outside every flyTo path (paths clamp to
     bounds-3) and clear of every card row. Fog does the fade into
     #0a0c10. Draw calls: 4 walls + 1 ceiling + 1 strip instance +
     1 column instance + 3 shafts. */
  _hall() {
    const B = CFG.bounds + 2;
    const H = 13;
    const tier = CFG.tier;

    // wall panels texture: dark panels, champagne inset hairline per panel
    const wcv = document.createElement('canvas');
    wcv.width = 1024; wcv.height = 256;
    const wc = wcv.getContext('2d');
    wc.fillStyle = '#0b0e13';
    wc.fillRect(0, 0, 1024, 256);
    for (let px = 0; px < 1024; px += 128) {
      wc.strokeStyle = 'rgba(255,255,255,.05)';
      wc.lineWidth = 2;
      wc.strokeRect(px + 1, -2, 128, 260);
      wc.strokeStyle = 'rgba(200,169,106,.15)';
      wc.lineWidth = 1;
      wc.strokeRect(px + 10.5, 12.5, 107, 231);
    }
    wc.fillStyle = 'rgba(200,169,106,.20)';
    wc.fillRect(0, 250, 1024, 2);
    const wallTex = new THREE.CanvasTexture(wcv);
    wallTex.wrapS = THREE.RepeatWrapping;
    wallTex.repeat.set(10, 1);
    wallTex.encoding = THREE.sRGBEncoding;
    this._texSetup(wallTex, wcv);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92, metalness: 0.05 });
    const wallGeo = new THREE.PlaneGeometry(B * 2, H);
    [[0, -B, 0], [0, B, Math.PI], [-B, 0, Math.PI / 2], [B, 0, -Math.PI / 2]].forEach(([x, z, ry]) => {
      const w = new THREE.Mesh(wallGeo, wallMat);
      w.position.set(x, H / 2, z);
      w.rotation.y = ry;
      w.userData.hall = 'wall';
      this.scene.add(w);
    });

    // coffered ceiling
    const ccv = document.createElement('canvas');
    ccv.width = ccv.height = 512;
    const cc = ccv.getContext('2d');
    cc.fillStyle = '#090b0f';
    cc.fillRect(0, 0, 512, 512);
    for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
      cc.strokeStyle = 'rgba(255,255,255,.055)';
      cc.lineWidth = 3;
      cc.strokeRect(gx * 256 + 8, gy * 256 + 8, 240, 240);
      cc.strokeStyle = 'rgba(0,0,0,.5)';
      cc.lineWidth = 10;
      cc.strokeRect(gx * 256 + 26, gy * 256 + 26, 204, 204);
      cc.strokeStyle = 'rgba(200,169,106,.07)';
      cc.lineWidth = 1;
      cc.strokeRect(gx * 256 + 34.5, gy * 256 + 34.5, 187, 187);
    }
    const ceilTex = new THREE.CanvasTexture(ccv);
    ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping;
    ceilTex.repeat.set(8, 8);
    ceilTex.encoding = THREE.sRGBEncoding;
    this._texSetup(ceilTex, ccv);
    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(B * 2, B * 2),
      new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.95, metalness: 0.03 })
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = H;
    ceil.userData.hall = 'ceiling';
    this.scene.add(ceil);

    // linear light strips in the ceiling (instanced, emissive-look basic
    // material — no real lights added, the tier light budget is untouched)
    const stripCount = tier === 'low' ? 0 : tier === 'mid' ? 4 : 6;
    if (stripCount) {
      const strips = new THREE.InstancedMesh(
        new THREE.BoxGeometry(26, 0.08, 0.5),
        new THREE.MeshBasicMaterial({ color: 0xffe2b8, fog: false }),
        stripCount
      );
      const m4 = new THREE.Matrix4();
      const zs = [-40, -24, -8, 8, 24, 40];
      for (let i = 0; i < stripCount; i++) {
        m4.makeTranslation(0, H - 0.06, zs[Math.floor(i * zs.length / stripCount)]);
        strips.setMatrixAt(i, m4);
      }
      strips.userData.hall = 'strips';
      this.scene.add(strips);
    }

    // pilasters: a regular rhythm along every wall (instanced)
    const perWall = tier === 'low' ? 4 : tier === 'mid' ? 6 : 8;
    const cols = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.7, H, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.85, metalness: 0.1 }),
      perWall * 4
    );
    const m4b = new THREE.Matrix4();
    const inset = B - 1.2;
    let ci = 0;
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < perWall; i++) {
        const p = -46 + (92 / Math.max(1, perWall - 1)) * i;
        let x = 0, z = 0;
        if (side === 0) { x = p; z = -inset; }
        else if (side === 1) { x = p; z = inset; }
        else if (side === 2) { x = -inset; z = p; }
        else { x = inset; z = p; }
        m4b.makeTranslation(x, H / 2, z);
        cols.setMatrixAt(ci++, m4b);
      }
    }
    cols.userData.hall = 'columns';
    this.scene.add(cols);

    // volumetric-looking light shafts over the hero zones (high/ultra)
    this._shafts = null;
    if (tier === 'high' || tier === 'ultra') {
      const scv = document.createElement('canvas');
      scv.width = 64; scv.height = 256;
      const sc = scv.getContext('2d');
      const sg = sc.createLinearGradient(0, 0, 0, 256);
      sg.addColorStop(0, 'rgba(255,226,184,.13)');
      sg.addColorStop(1, 'rgba(255,226,184,0)');
      sc.fillStyle = sg;
      sc.fillRect(0, 0, 64, 256);
      const shaftTex = new THREE.CanvasTexture(scv);
      shaftTex.encoding = THREE.sRGBEncoding;
      this._texSetup(shaftTex, scv);
      const shaftMat = new THREE.MeshBasicMaterial({
        map: shaftTex, color: 0xffe2b8, transparent: true, opacity: 0.55,
        blending: THREE.AdditiveBlending, depthWrite: false,
        side: THREE.DoubleSide, fog: false
      });
      const shaftGeo = new THREE.CylinderGeometry(1.3, 5.0, 9.6, 24, 1, true);
      this._shafts = [];
      [[0, -40], [-41, -6], [41, -6]].forEach(([x, z]) => {
        const s = new THREE.Mesh(shaftGeo, shaftMat);
        s.position.set(x, 5.0, z);
        s.userData.shaft = true;
        this.scene.add(s);
        this._shafts.push(s);
      });
    }
  },

  /* -------------------------------------------------------------- nodes */
  _drawLabel(cv, text, colourHex) {
    const s = cv.width / 640;   // draw scale relative to the old 640x160 canvas
    const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = colourHex; c.shadowBlur = 8 * s;
    c.fillStyle = colourHex;
    c.font = '700 ' + Math.round(76 * s) + 'px Manrope, "Segoe UI", system-ui, sans-serif';
    c.fillText(text, cv.width / 2, 84 * s);
    c.shadowBlur = 0;
  },

  _labelTexture(text, colourHex) {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 256;   // POT + 1.6x the old canvas: crisp at plaza distances
    this._drawLabel(cv, text, colourHex);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    /* POT by construction, so mipmaps are legal on every GPU (the old
       640x160 NPOT canvas was the Android black-texture risk — see
       _texSetup). Trilinear filtering + anisotropy keep the word sharp
       at oblique angles. */
    this._texSetup(tex, cv);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  },

  _labelSprite(text, colourHex, scale = 6.6) {
    const tex = this._labelTexture(text, colourHex);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    spr.scale.set(scale, scale / 4, 1);
    spr.userData.label = { text, colourHex };
    return spr;
  },

  /* Re-render every zone label in the real font. Labels are canvas textures
     drawn during init; if Manrope had not arrived by then they were baked
     in the fallback font for the life of the page. main.js calls this on
     document.fonts.ready. */
  refreshLabels() {
    if (!this.scene) return;
    this.scene.traverse(o => {
      if (!o.isSprite || !o.userData || !o.userData.label) return;
      const { text, colourHex } = o.userData.label;
      const old = o.material.map;
      o.material.map = this._labelTexture(text, colourHex);
      if (old) old.dispose();
      o.material.needsUpdate = true;
    });
  },

  _nodes() {
    DATA.nodes.forEach(n => {
      const g = new THREE.Group();
      const hex = '#' + n.colour.toString(16).padStart(6, '0');

      // low platform the zone sits on: a 9cm plinth disc with a champagne
      // hairline edge. Pure set-dressing — no collision, no step logic
      // anywhere in this scene, and the camera never reads floor height.
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(n.radius + 0.5, n.radius + 0.65, 0.09, 48),
        new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.9, metalness: 0.08 })
      );
      plinth.position.y = 0.045;
      plinth.userData.plinth = true;
      g.add(plinth);
      const plinthEdge = new THREE.Mesh(
        new THREE.RingGeometry(n.radius + 0.40, n.radius + 0.5, 56),
        new THREE.MeshBasicMaterial({
          color: CFG.colors.cyan, transparent: true, opacity: 0.22, side: THREE.DoubleSide
        })
      );
      plinthEdge.rotation.x = -Math.PI / 2;
      plinthEdge.position.y = 0.092;
      g.add(plinthEdge);

      // flat floor inlay ring — the zone is a place on the ground, not an object
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(n.radius - 0.12, n.radius, 56),
        new THREE.MeshBasicMaterial({
          color: n.colour, transparent: true, opacity: 0.10, side: THREE.DoubleSide
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.095;
      g.add(ring);

      // small floating label — and NOTHING under it: no post, no base, no
      // line. Base opacity .50, brightening to full with proximity. fog is
      // off so the word stays legible at plaza distances.
      const label = this._labelSprite(n.label, hex, 6.2);
      label.userData.nodeId = n.id;
      label.position.y = 3.2;
      label.material.opacity = 0.50;
      label.material.fog = false;
      g.add(label);

      g.position.set(n.x, 0, n.z);
      this.scene.add(g);

      this.nodes.push({
        id: n.id,
        position: new THREE.Vector3(n.x, 0, n.z),
        radius: n.radius,
        ring, label,
        view: n.view,   // camera framing for teleportTo (Step 6 data)
        reveal: 0,      // eased proximity factor, driven by _proximity/_animate
        nearK: 0
      });
    });
  },

  /* ------------------------------------------------------------ waylines
     Flat hairlines on the floor: one spoke from the centre light-pool edge toward
     each zone's ring edge, plus the south axis. They read as engraved
     wayfinding, not as objects. Each plane is rotated flat (order YXZ so
     the yaw is applied in the plane's own frame) and verified in tests by
     transforming its end points to world space. */
  _hairline(x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.10, len),
      new THREE.MeshBasicMaterial({
        color: CFG.colors.cyan, transparent: true, opacity: 0.16,
        side: THREE.DoubleSide, depthWrite: false
      })
    );
    m.rotation.order = 'YXZ';
    m.rotation.set(-Math.PI / 2, Math.atan2(x2 - x1, z2 - z1), 0);
    m.position.set((x1 + x2) / 2, 0.028, (z1 + z2) / 2);
    m.userData.segment = { x1, z1, x2, z2 };
    this.scene.add(m);
    return m;
  },

  _waylines() {
    DATA.nodes.forEach(n => {
      const d = Math.hypot(n.x, n.z);
      if (d < 17) return;
      const ux = n.x / d, uz = n.z / d;
      this._hairline(ux * 16.5, uz * 16.5, ux * (d - n.radius), uz * (d - n.radius));
    });
    this._hairline(0, 16.5, 0, 34);
  },

  /* ══════════════════════════ CARD GALLERIES ══════════════════════════
     One monolith per card. Each is a BILLBOARD: every frame it yaws to face
     the player (upright, no tilt), so you always read the front and the text
     can never appear mirrored. The old fixed-orientation panels are gone.
     ================================================================= */
  _makeCardMesh(entry, size, kind) {
    const target = { w: size.w, h: size.h };
    // world size: keep the exact source aspect ratio; a featured card
    // (the showreel) stands larger than the rest of its row
    const worldH = entry.big ? 5.8 : 4.8;
    const worldW = worldH * (target.w / target.h);

    /* forTexture:true — a canvas that has been tainted by a file:// photo
       cannot be uploaded to GPU 3D: the 3D engine throws SecurityError on EVERY
       frame and the whole scene goes black. makeCard checks for that and
       keeps the drawn art instead, which is always safe. The photo still
       shows on the DOM card in the panel, where readback is never needed.
       `decor` repaints the frame + title over the photo. */
    const decor = {
      title: entry.title || entry.name || '',
      sub: entry.sub || entry.note || '',
      accent: entry.css || '#c8a96a'
    };

    /* ░░ WHY THIS USES PHOTOS[] AND NOT entry.img ░░
       A photo loaded from a file:// URL taints any canvas it is drawn into, and
       GPU 3D rejects a tainted canvas: texImage2D throws SecurityError. Verified
       in Chrome — both the raw <img> and the canvas route fail:
         raw Image  -> "The image element contains cross-origin data"
         via canvas -> "Tainted canvases may not be loaded"
       There is no header you can set on a file:// URL to fix that, which is why
       the card stands in the gallery rings NEVER showed a real picture while the
       DOM cards in the panels did — those only need to be displayed, not read
       back. js/photos.js carries the same pictures as data: URIs, which count as
       same-origin and so upload cleanly. Falls back to the plain asset path if
       photos.js has not been baked. */
    const baked = (typeof PHOTOS !== 'undefined' && PHOTOS[entry.key]) || null;
    const src = baked || entry.img;

    /* The art is drawn once at 1024 wide (aspect preserved), then composited
       into a 1024x2048 POT canvas, letterboxed; the texture's repeat/offset
       crop the bars away so the plane shows exactly the art. POT is what
       makes mipmaps legal on every GPU — the old 600x800 NPOT canvas was
       the Android black-texture risk (see _texSetup). makeCard redraws the
       inner canvas when the photo lands; the callback re-composites. */
    const TEX_W = 1024, TEX_H = 2048;
    const innerW = TEX_W;
    const innerH = Math.round(TEX_W * target.h / target.w);
    const y0 = Math.floor((TEX_H - innerH) / 2);
    const cv = document.createElement('canvas');
    cv.width = TEX_W; cv.height = TEX_H;
    const composite = (inner) => {
      const c2 = cv.getContext('2d');
      c2.clearRect(0, 0, TEX_W, TEX_H);
      c2.drawImage(inner, 0, y0);
    };
    const inner = makeCard(entry.key, src, innerW, innerH, (canvas, used) => {
      // when the photo finishes loading, refresh the texture.
      // `mesh` is assigned a few lines below; the callback is always async, but
      // guard anyway so a synchronous future change can never throw here and
      // take the whole boot down with it.
      composite(canvas);
      if (typeof mesh !== 'undefined' && mesh.material && mesh.material.map) {
        mesh.material.map.needsUpdate = true;
        mesh._usedPhoto = !!used;
      }
    }, { forTexture: true, decor });
    composite(inner);

    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.repeat.set(1, innerH / TEX_H);
    tex.offset.set(0, 1 - (y0 + innerH) / TEX_H);
    this._texSetup(tex, cv);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;

    // FrontSide only: with billboarding you never see the back, and this
    // guarantees no mirrored text even for a single frame.
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(worldW, worldH),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide, transparent: false })
    );

    const frame = new THREE.Mesh(
      new THREE.PlaneGeometry(worldW + 0.30, worldH + 0.30),
      new THREE.MeshBasicMaterial({ color: entry.accent, transparent: true, opacity: 0.18 })
    );

    return { mesh, frame, worldW, worldH, canvas: cv, srcW: target.w, srcH: target.h };
  },

  _galleries() {
    // one shared soft contact-shadow texture for every card
    if (!this._shadowTex) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 128;
      const c = cv.getContext('2d');
      const g = c.createRadialGradient(64, 64, 4, 64, 64, 62);
      g.addColorStop(0, 'rgba(0,0,0,.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(cv);
      this._texSetup(tex, cv);
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      this._shadowTex = tex;
    }

    DATA.nodes.forEach(node => {
      if (!node.gallery || !node.row) return;
      const list = DATA.cards[node.gallery];
      const size = SIZES.card;
      const row = node.row;
      const rowLen = (list.length - 1) * row.gap;

      // runway: a quiet dark strip under the row, with a hairline edge
      const runway = new THREE.Mesh(
        new THREE.PlaneGeometry(7, rowLen + 6),
        new THREE.MeshBasicMaterial({ color: 0x11151c, transparent: true, opacity: 0.85 })
      );
      runway.rotation.x = -Math.PI / 2;
      runway.position.set(row.cx, 0.022, row.cz);
      this.scene.add(runway);

      const hw = 3.5, hh = (rowLen + 6) / 2;
      const edgeGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-hw, 0, -hh), new THREE.Vector3(hw, 0, -hh),
        new THREE.Vector3(hw, 0, hh), new THREE.Vector3(-hw, 0, hh)
      ]);
      const edge = new THREE.LineLoop(edgeGeo, new THREE.LineBasicMaterial({
        color: CFG.colors.cyan, transparent: true, opacity: 0.25
      }));
      edge.position.set(row.cx, 0.03, row.cz);
      this.scene.add(edge);

      list.forEach((entry, i) => {
        const off = (i - (list.length - 1) / 2) * row.gap;
        const x = row.cx + row.ax * off;
        const z = row.cz + row.az * off;

        const built = this._makeCardMesh(entry, size, node.gallery);
        const { mesh, frame, worldW, worldH, canvas, srcW, srcH } = built;
        const yBase = worldH / 2 + 0.55;

        mesh.position.set(x, yBase, z);
        frame.position.set(x, yBase, z);
        this.scene.add(frame);
        this.scene.add(mesh);

        // soft contact shadow grounding the floating card
        const shadow = new THREE.Mesh(
          new THREE.CircleGeometry(1.7, 24),
          new THREE.MeshBasicMaterial({
            map: this._shadowTex, transparent: true, opacity: 0.45, depthWrite: false
          })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.set(x, 0.027, z);
        this.scene.add(shadow);

        this.cards.push({
          kind: node.gallery, key: entry.key, mesh, frame,
          base: yBase, phase: i * 0.7, accent: entry.accent,
          worldW, worldH, srcW, srcH, canvas
        });
      });
    });
  },

  /* ----------------------------------------------------------- particles
     A few slow, neutral dust motes — nothing coloured, nothing additive.
     Count comes from the tier (0 on 'low'). */
  _particles() {
    const N = CFG.q.particles;
    if (!N) { this.particles = null; return; }
    const pos = new Float32Array(N * 3);
    let seed = 1234567;   // deterministic LCG: same dust field on every load
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (rnd() - 0.5) * (CFG.bounds * 2);
      pos[i * 3 + 1] = 0.3 + rnd() * 6.5;
      pos[i * 3 + 2] = (rnd() - 0.5) * (CFG.bounds * 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.particles = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xbfc3c9, size: 0.14, transparent: true, opacity: 0.12,
      depthWrite: false, sizeAttenuation: true
    }));
    this.scene.add(this.particles);
  },

  /* ----------------------------------------------------------- composer
     Bloom only — restrained (strength from the tier, threshold .9) so it
     lifts highlights and nothing more. On WebGL2 high/ultra the composer
     renders into a 4x multisample target: r128 has no default MSAA path for
     post-processing, and this is what removes the aliasing the raw canvas
     AA cannot reach once a composer is in the chain. */
  _composer() {
    const need = ['EffectComposer', 'RenderPass', 'UnrealBloomPass'];
    if (!need.every(k => typeof THREE[k] === 'function')) {
      this.bloomOn = false; this.composer = null; return;
    }
    try {
      let rt = null;
      if (GPU.webgl2 && (CFG.tier === 'high' || CFG.tier === 'ultra') &&
          typeof THREE.WebGLMultisampleRenderTarget === 'function') {
        const pr = this.renderer.getPixelRatio();
        rt = new THREE.WebGLMultisampleRenderTarget(
          Math.floor(innerWidth * pr), Math.floor(innerHeight * pr),
          { format: THREE.RGBAFormat }
        );
        rt.samples = 4;
        this._msaa = true;
      }
      this.composer = rt
        ? new THREE.EffectComposer(this.renderer, rt)
        : new THREE.EffectComposer(this.renderer);
      this.composer.addPass(new THREE.RenderPass(this.scene, this.camera));

      // Bloom at reduced resolution on weak tiers — the biggest single win
      // for fill-rate-limited mobile GPUs, and visually near-identical.
      const scale = CFG.tier === 'low' ? 0.5 : CFG.tier === 'mid' ? 0.7 : 1;
      this.bloomPass = new THREE.UnrealBloomPass(
        new THREE.Vector2(innerWidth * scale, innerHeight * scale),
        CFG.q.bloom, 0.4, 0.9
      );
      this.composer.addPass(this.bloomPass);

      const last = this.composer.passes[this.composer.passes.length - 1];
      if (last) last.renderToScreen = true;
    } catch (e) {
      console.warn('[world] post-processing unavailable:', e);
      this.composer = null; this.bloomOn = false;
    }
  },

  toggleBloom() {
    if (!this.composer) return false;
    this.bloomOn = !this.bloomOn;
    return this.bloomOn;
  },

  _resize() {
    const w = innerWidth, h = innerHeight;
    if (!w || !h) return;                 // phones report 0 mid-rotation
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      if (this._msaa) { const pr = this.renderer.getPixelRatio(); this.composer.setSize(w * pr, h * pr); }
      else this.composer.setSize(w, h);
    }
    if (this.bloomPass && this.bloomPass.resolution) {
      const scale = CFG.tier === 'low' ? 0.5 : CFG.tier === 'mid' ? 0.7 : 1;
      this.bloomPass.resolution.set(w * scale, h * scale);
    }
  },

  /* ------------------------------------------------------------ control */
  look(dx, dy, sens) {
    if (this.inputBlocked) return;      // a modal is up — see _move()
    const s = sens || CFG.lookSens;
    this.yaw -= dx * s;
    this.pitch -= dy * s;
    this.pitch = Math.max(-CFG.pitchLimit, Math.min(CFG.pitchLimit, this.pitch));
  },

  teleportTo(id) {
    const n = this.nodes.find(x => x.id === id);
    if (!n || !n.view) return;
    const v = n.view;
    const camX = v.cam[0], camZ = v.cam[1];
    const lookX = v.look[0], lookY = v.look[1], lookZ = v.look[2];
    this.camera.position.set(camX, CFG.eyeHeight, camZ);
    this.yaw = Math.atan2(camX - lookX, camZ - lookZ);
    const flat = Math.hypot(lookX - camX, lookZ - camZ);
    const pitch = Math.atan2(lookY - CFG.eyeHeight, flat);
    this.pitch = Math.max(-CFG.pitchLimit, Math.min(CFG.pitchLimit, pitch));
    this.vel.set(0, 0, 0);
    /* The nav click / number key that called this opens the destination
       panel itself. Claim the destination here and hold proximity off until
       the player walks away from the landing spot — otherwise the very next
       proximity pass (the camera lands OUTSIDE the destination zone, often
       still inside the zone the player came from) slams the panel the nav
       just opened. */
    this.activeNode = id;
    this.openedBy = 'nav';
    this.navHold = { x: camX, z: camZ };
    this.dismissed = null;
  },

  /* ══════════════════════ CINEMATIC NAVIGATION ══════════════════════
     flyTo glides the camera along a cubic Bezier to the zone's authored
     view pose. teleportTo stays as the reduced-motion / fallback path. */

  _easeInOutCubic(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; },
  _smoother(u) { u = Math.max(0, Math.min(1, u)); return u * u * u * (u * (u * 6 - 15) + 10); },
  _shortArc(a) { const TAU = Math.PI * 2; return ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; },

  /* Target pose from node.view, with an aspect-aware pull-back for the two
     gallery wings: if the authored cam is too close to fit the whole card
     row at this aspect, slide it back along the row-centre axis (max 14,
     never outside bounds-3) and re-derive yaw/pitch from the result. */
  _flightTarget(n) {
    const v = n.view;
    const dn = DATA.nodes.find(x => x.id === n.id) || {};   // World nodes carry no gallery/row — DATA does
    const p1 = new THREE.Vector3(v.cam[0], CFG.eyeHeight, v.cam[1]);
    if (dn.gallery && dn.row) {
      const list = DATA.cards[dn.gallery];
      const rowLen = (list.length - 1) * dn.row.gap;
      const aspect = innerWidth / Math.max(1, innerHeight);
      const halfH = Math.atan(Math.tan((v.fov * Math.PI / 180) / 2) * aspect);
      const need = (rowLen / 2 + 2.5) / Math.tan(halfH);
      const dx = p1.x - dn.row.cx, dz = p1.z - dn.row.cz;
      const cur = Math.hypot(dx, dz);
      if (need > cur && cur > 0.001) {
        const back = Math.min(need - cur, 14);
        p1.x += (dx / cur) * back;
        p1.z += (dz / cur) * back;
        const B = CFG.bounds - 3;
        p1.x = Math.max(-B, Math.min(B, p1.x));
        p1.z = Math.max(-B, Math.min(B, p1.z));
      }
    }
    const yaw1 = Math.atan2(p1.x - v.look[0], p1.z - v.look[2]);
    const flat = Math.hypot(v.look[0] - p1.x, v.look[2] - p1.z);
    const pitch1 = Math.max(-CFG.pitchLimit,
      Math.min(CFG.pitchLimit, Math.atan2(v.look[1] - CFG.eyeHeight, flat)));
    return { p1, yaw1, pitch1 };
  },

  _bezier(out, p0, c1, c2, p1, u) {
    const w = 1 - u;
    const a = w * w * w, b = 3 * w * w * u, c = 3 * w * u * u, d = u * u * u;
    out.set(
      a * p0.x + b * c1.x + c * c2.x + d * p1.x,
      a * p0.y + b * c1.y + c * c2.y + d * p1.y,
      a * p0.z + b * c1.z + c * c2.z + d * p1.z
    );
    return out;
  },

  _firstOffender(p0, c1, c2, p1) {
    const v = this._fv || (this._fv = new THREE.Vector3());
    for (let i = 0; i <= 48; i++) {
      this._bezier(v, p0, c1, c2, p1, i / 48);
      if (v.y >= 6.2) continue;
      for (const cd of this.cards) {
        const dx = v.x - cd.mesh.position.x, dz = v.z - cd.mesh.position.z;
        if (dx * dx + dz * dz < 2.4 * 2.4) return cd;
      }
    }
    return null;
  },

  _pathViolations(p0, c1, c2, p1) {
    const v = this._fv || (this._fv = new THREE.Vector3());
    let bad = 0;
    for (let i = 0; i <= 48; i++) {
      this._bezier(v, p0, c1, c2, p1, i / 48);
      if (v.y >= 6.2) continue;
      for (const cd of this.cards) {
        const dx = v.x - cd.mesh.position.x, dz = v.z - cd.mesh.position.z;
        if (dx * dx + dz * dz < 2.4 * 2.4) { bad++; break; }
      }
    }
    return bad;
  },

  /* Reduced motion: no flight at all — a 150ms fade to black, the teleport
     pose, the panel, then a 250ms fade back. */
  _fadeTeleport(id) {
    const el = document.getElementById('cineFade');
    const go = () => { this.teleportTo(id); UI.openPanel(id, false); };
    if (!el) { go(); return Promise.resolve(true); }
    el.style.transitionDuration = '150ms';
    el.style.opacity = '1';
    return new Promise(res => setTimeout(() => {
      go();
      el.style.transitionDuration = '250ms';
      el.style.opacity = '0';
      setTimeout(() => res(true), 260);
    }, 160));
  },

  flyTo(id, opts) {
    const n = this.nodes.find(x => x.id === id);
    if (!n || !n.view || !this.ready) return Promise.resolve(false);
    if (this.inputBlocked) return Promise.resolve(false);      // lightbox open

    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return this._fadeTeleport(id);
    }
    return this._flyToNode(n);
  },

  /* Back to the spawn overview: the same flight machinery with a null
     zone — no panel opens on landing, nothing becomes the active node. */
  overview() {
    if (!this.ready || this.inputBlocked) return Promise.resolve(false);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.camera.position.set(0, CFG.eyeHeight, 36);
      this.yaw = 0;
      this.pitch = -0.02;
      this.vel.set(0, 0, 0);
      this.activeNode = null;
      this.openedBy = null;
      this.navHold = null;
      return Promise.resolve(true);
    }
    return this._flyToNode({ id: null, view: { cam: [0, 36], look: [0, 3.0, -40], fov: 74 } });
  },

  _flyToNode(n) {
    const id = n.id;
    if (this.flight && this.flight.id === id) return this.flight.promise;
    if (this.introFlight) this.introFlight = null;

    // retarget: the old flight resolves as cancelled; the new one starts
    // from the CURRENT pose, so there is never a snap
    if (this.flight) {
      const f = this.flight;
      this.flight = null;
      f.resolve({ cancelled: true, reason: 'retarget' });
    }

    const { p1, yaw1, pitch1 } = this._flightTarget(n);
    const p0 = this.camera.position.clone();
    const dist = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    const capY = CFG.eyeHeight + 5.5;

    const c1 = new THREE.Vector3(
      p0.x + (-Math.sin(this.yaw)) * Math.min(10, dist * 0.25),
      Math.min(p0.y + 1.2 + dist * 0.03, capY),
      p0.z + (-Math.cos(this.yaw)) * Math.min(10, dist * 0.25)
    );
    let lx = p1.x - n.view.look[0], lz = p1.z - n.view.look[2];
    const ll = Math.hypot(lx, lz) || 1; lx /= ll; lz /= ll;
    const c2 = new THREE.Vector3(
      p1.x + lx * Math.min(12, dist * 0.3),
      Math.min(p1.y + 0.8, capY),
      p1.z + lz * Math.min(12, dist * 0.3)
    );

    // obstacle pass: if the sampled path clips a card, bend both control
    // points sideways (perpendicular to the flight path), away from the card
    let bc1 = c1, bc2 = c2;
    let bestBad = this._pathViolations(p0, c1, c2, p1);
    if (bestBad > 0) {
      bc1 = c1.clone(); bc2 = c2.clone();
      const chx = p1.x - p0.x, chz = p1.z - p0.z;
      const cl = Math.hypot(chx, chz) || 1;
      const px = -chz / cl, pz = chx / cl;
      const w1 = c1.clone(), w2 = c2.clone();
      for (let it = 0; it < 4 && bestBad > 0; it++) {
        const badCard = this._firstOffender(p0, w1, w2, p1);
        if (!badCard) { bc1.copy(w1); bc2.copy(w2); bestBad = 0; break; }
        const mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2;
        const s = Math.sign((badCard.mesh.position.x - mx) * px +
                            (badCard.mesh.position.z - mz) * pz) || 1;
        w1.x += px * -s * 6; w1.z += pz * -s * 6;
        w2.x += px * -s * 6; w2.z += pz * -s * 6;
        const bad = this._pathViolations(p0, w1, w2, p1);
        if (bad < bestBad) { bestBad = bad; bc1.copy(w1); bc2.copy(w2); }
      }
    }

    const dur = dist < 6 ? 1.2 : Math.max(2.2, Math.min(4.4, 2.0 + dist * 0.026));
    let resolveFn;
    const promise = new Promise(r => { resolveFn = r; });
    this.flight = {
      id, t: 0, dur, p0, p1, c1: bc1, c2: bc2,
      yaw0: this.yaw, yaw1, yawDelta: this._shortArc(yaw1 - this.yaw),
      pitch0: this.pitch, pitch1,
      fov0: this.camera.fov, fov1: n.view.fov,
      baseFog: this.scene.fog ? this.scene.fog.density : CFG.q.fog,
      baseBloom: this.bloomPass ? this.bloomPass.strength : 0,
      opened: false, fk: 0,
      openAt: innerWidth <= 720 ? 0.85 : 0.72,
      promise, resolve: resolveFn
    };
    if (UI.current && UI.current !== id) UI.closePanel(true);
    document.body.classList.add('flying');
    if (window.Audio2 && Audio2.whoosh) Audio2.whoosh(dur);
    return promise;
  },

  _flightStep(dt) {
    const f = this.flight;
    f.t += dt;
    const u = Math.min(1, f.t / f.dur);
    const e = this._easeInOutCubic(u);
    const pos = this._bezier(this._fPos || (this._fPos = new THREE.Vector3()),
      f.p0, f.c1, f.c2, f.p1, e);
    pos.y = Math.min(pos.y, CFG.eyeHeight + 5.5);
    this.camera.position.copy(pos);

    const s = this._smoother((u - 0.10) / 0.85);
    this.yaw = f.yaw0 + f.yawDelta * s;
    this.pitch = f.pitch0 + (f.pitch1 - f.pitch0) * s;
    const bank = (CFG.tier === 'high' || CFG.tier === 'ultra')
      ? 0.018 * Math.sin(2 * Math.PI * u) * Math.sign(f.yawDelta) : 0;
    this.camera.rotation.set(this.pitch, this.yaw, bank);

    const arc = Math.sin(Math.PI * u);
    this.camera.fov = f.fov0 + (f.fov1 - f.fov0) * u - 6 * arc;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog) this.scene.fog.density = f.baseFog * (1 - 0.22 * arc);
    if (this.bloomPass && (CFG.tier === 'high' || CFG.tier === 'ultra')) {
      this.bloomPass.strength = f.baseBloom + 0.10 * arc;
    }
    f.fk = this._smoother((u - 0.6) / 0.4);

    if (f.id && !f.opened && u >= f.openAt) { f.opened = true; UI.openPanel(f.id, false); }
    if (u >= 1) this._landFlight();
  },

  _landFlight() {
    const f = this.flight;
    this.camera.position.copy(f.p1);
    this.yaw = f.yaw1;
    this.pitch = f.pitch1;
    this.camera.rotation.set(f.pitch1, f.yaw1, 0);
    this.camera.fov = f.fov1;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog) this.scene.fog.density = f.baseFog;
    if (this.bloomPass) this.bloomPass.strength = f.baseBloom;
    this.vel.set(0, 0, 0);
    this.activeNode = f.id;
    this.openedBy = 'nav';
    this.navHold = { x: f.p1.x, z: f.p1.z };
    this.dismissed = null;
    if (f.id && !f.opened) { f.opened = true; UI.openPanel(f.id, false); }
    document.body.classList.remove('flying');
    if (f.id && window.Audio2 && Audio2.setZone) Audio2.setZone(f.id);
    this.flight = null;
    f.resolve(true);
  },

  /* Input cancel: freeze exactly where the camera is. Fog/bloom return to
     base; past the halfway point the destination panel still opens, held
     by navHold like a landing. */
  cancelFlight(reason) {
    if (this.introFlight) {
      this.introFlight = null;
      this.vel.set(0, 0, 0);
      return;
    }
    const f = this.flight;
    if (!f) return;
    this.flight = null;
    this.vel.set(0, 0, 0);
    if (this.scene.fog) this.scene.fog.density = f.baseFog;
    if (this.bloomPass) this.bloomPass.strength = f.baseBloom;
    document.body.classList.remove('flying');
    if (f.id && Math.min(1, f.t / f.dur) > 0.5) {
      this.activeNode = f.id;
      this.openedBy = 'nav';
      this.navHold = { x: this.camera.position.x, z: this.camera.position.z };
      UI.openPanel(f.id, false);
    }
    f.resolve({ cancelled: true, reason: reason || 'input' });
  },

  /* The spawn glide: high above the plaza, settling into the spawn pose.
     Desktop only, full tiers only, and always cancelable. */
  intro() {
    if (IS_MOBILE || CFG.tier === 'low' || QS.get('intro') === '0') return false;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    this.camera.position.set(0, CFG.eyeHeight + 6, 54);
    this.yaw = 0;
    this.pitch = -0.12;
    this.introFlight = {
      t: 0, dur: 3.2,
      p0: this.camera.position.clone(),
      p1: new THREE.Vector3(0, CFG.eyeHeight, 36),
      pitch0: -0.12, pitch1: -0.02
    };
    return true;
  },

  _introStep(dt) {
    const f = this.introFlight;
    f.t += dt;
    const u = Math.min(1, f.t / f.dur);
    const w = 1 - u;
    const e = 1 - w * w * w;   // easeOutCubic
    this.camera.position.lerpVectors(f.p0, f.p1, e);
    this.pitch = f.pitch0 + (f.pitch1 - f.pitch0) * e;
    this.yaw = 0;
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    if (u >= 1) {
      this.camera.position.copy(f.p1);
      this.pitch = f.pitch1;
      this.camera.rotation.set(this.pitch, 0, 0);
      this.introFlight = null;
    }
  },

  _move(dt) {
    /* A modal (the lightbox) owns the input while it is up: no walking, no
       looking. Without this you could drift away while reading a card and the
       "fly back to its place" animation would land somewhere meaningless. */
    if (this.inputBlocked) {
      this.vel.lerp(this._zero || (this._zero = new THREE.Vector3()), Math.min(1, CFG.friction * dt));
      this.camera.position.addScaledVector(this.vel, dt);
      this.camera.rotation.set(this.pitch, this.yaw, 0);
      return;
    }

    // keyboard
    let f = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
    let r = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0);
    // on-screen stick (analogue, wins when engaged)
    if (this.joy.active) { f = -this.joy.y; r = this.joy.x; }

    const mag = Math.min(1, Math.hypot(f, r));
    const sprint = this.keys.ShiftLeft || this.keys.ShiftRight || this.joy.sprint;
    const target = CFG.walkSpeed * (sprint ? CFG.sprintMul : 1) * (mag || 0);

    const fwd = this._tmpV.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = (this._right || (this._right = new THREE.Vector3()))
      .set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = (this._wish || (this._wish = new THREE.Vector3()))
      .set(0, 0, 0).addScaledVector(fwd, f).addScaledVector(right, r);

    if (wish.lengthSq() > 0.0001 && target > 0) {
      wish.normalize().multiplyScalar(target);
      this.vel.lerp(wish, Math.min(1, CFG.accel * dt));
      this.bobT += dt * CFG.bob.freq * (sprint ? 1.35 : 1);
    } else {
      this.vel.lerp(this._zero || (this._zero = new THREE.Vector3()), Math.min(1, CFG.friction * dt));
      this.bobT += dt * 1.6;
    }

    this.camera.position.addScaledVector(this.vel, dt);

    const B = CFG.bounds;
    this.camera.position.x = Math.max(-B, Math.min(B, this.camera.position.x));
    this.camera.position.z = Math.max(-B, Math.min(B, this.camera.position.z));

    const moving = this.vel.length() > 0.4;
    this.camera.position.y = CFG.eyeHeight + (moving ? Math.sin(this.bobT) * CFG.bob.amp : 0);

    this.camera.rotation.set(this.pitch, this.yaw, 0);

    // slight FOV kick while sprinting
    const wantFov = 74 + (sprint && moving ? 5 : 0);
    if (Math.abs(this.camera.fov - wantFov) > 0.05) {
      this.camera.fov += (wantFov - this.camera.fov) * Math.min(1, dt * 6);
      this.camera.updateProjectionMatrix();
    }
  },

  /* Show/hide the non-fatal graphics toast (#toast in index.html). */
  _toast(show, withReload) {
    const el = document.getElementById('toast');
    if (!el) return;
    if (!show) {
      el.classList.add('hidden');
      el.setAttribute('aria-hidden', 'true');
      return;
    }
    const rb = el.querySelector('.toast-reload');
    if (rb) rb.classList.toggle('hidden', !withReload);
    el.classList.remove('hidden');
    el.setAttribute('aria-hidden', 'false');
  },

  _proximity() {
    if (this.flight || this.introFlight) return;   // the camera is spoken for
    let best = null, bestD = Infinity;
    const p = this.camera.position;

    this.nodes.forEach(n => {
      const d = Math.hypot(p.x - n.position.x, p.z - n.position.z);
      /* Hysteresis: the zone you are already in only counts as LEFT beyond
         radius + 1.5. Entering and leaving on the same radius made a player
         standing on a zone edge flicker the panel open/closed every frame. */
      const inZone = d < (n.id === this.activeNode ? n.radius + 1.5 : n.radius);
      n.nearK = d < n.radius ? 1 : Math.max(0, 1 - (d - n.radius) / 8);
      if (inZone && d < bestD) { bestD = d; best = n.id; }
    });

    /* A zone the visitor closed by hand stays dismissed until they have
       fully left it (beyond the hysteresis ring) — one step inside it must
       not reopen what they just closed. */
    if (this.dismissed) {
      const dn = this.nodes.find(n => n.id === this.dismissed);
      if (!dn || Math.hypot(p.x - dn.position.x, p.z - dn.position.z) > dn.radius + 1.5) {
        this.dismissed = null;
      }
    }

    /* Hands off while a nav teleport is settling: the destination panel was
       opened by the click, and proximity only resumes once the player has
       walked more than 2 units from the landing spot. */
    if (this.navHold) {
      if (Math.hypot(p.x - this.navHold.x, p.z - this.navHold.z) > 2.0) this.navHold = null;
      else return;
    }

    if (best === this.activeNode) { this._dwellFor = null; return; }

    /* Leaving (to open air or straight into another zone): only a panel the
       visitor WALKED into auto-closes. A nav-opened panel stays theirs. */
    if (this.activeNode !== null && this.openedBy === 'walk' && UI.current === this.activeNode) {
      UI.closePanel(true);
    }
    this.activeNode = null;
    this.openedBy = null;

    if (!best || best === this.dismissed) { this._dwellFor = null; return; }

    /* Dwell: the new zone must be occupied for 350ms before its panel opens,
       so brushing a zone edge on the way past never pops a panel. */
    const now = performance.now();
    if (this._dwellFor !== best) { this._dwellFor = best; this._dwellT = now; return; }
    if (now - this._dwellT < 350) return;

    this._dwellFor = null;
    this.activeNode = best;
    this.openedBy = 'walk';
    UI.openPanel(best, true);
  },

  /* every card yaws to face the player — kills mirrored text for good */
  _billboard() {
    const p = this.camera.position;
    this.cards.forEach(c => {
      const a = Math.atan2(p.x - c.mesh.position.x, p.z - c.mesh.position.z);
      c.mesh.rotation.set(0, a, 0);
      c.frame.rotation.set(0, a, 0);
      // frame sits just behind the art relative to the viewer
      c.frame.position.x = c.mesh.position.x - Math.sin(a) * 0.04;
      c.frame.position.z = c.mesh.position.z - Math.cos(a) * 0.04;
    });
  },

  _animate(dt, t) {
    // light shafts: a barely-there rotation so the volume feels alive
    if (this._shafts) {
      this._shafts.forEach((s, i) => { s.rotation.y += dt * 0.03 * (i % 2 ? -1 : 1); });
    }

    // dust motes: one slow drift for the whole field, no per-point updates
    if (this.particles) {
      this.particles.rotation.y += dt * 0.004;
      this.particles.position.y = Math.sin(t * 0.05) * 0.25;
    }

    // zone rings + labels ease toward their proximity reveal; a flight's
    // destination gets its own flightK reveal on top, and every other
    // label dims while a flight is under way
    this.nodes.forEach((n, i) => {
      const target = n.nearK || 0;
      n.reveal += (target - n.reveal) * Math.min(1, dt * 5);
      const fkT = (this.flight && this.flight.id === n.id) ? (this.flight.fk || 0) : n.reveal;
      n.flightK = (n.flightK || 0) + (fkT - (n.flightK || 0)) * Math.min(1, dt * 4);
      const k = Math.max(n.reveal, n.flightK || 0);
      n.ring.material.opacity = 0.10 + k * 0.35;
      let lo = 0.50 + k * 0.50;
      if (this.flight && this.flight.id !== n.id) lo *= 0.6;
      if (this.hoverLabel === n.id) {
        lo = Math.min(1, lo + 0.3);
        n.label.scale.set(6.2 * 1.07, (6.2 / 4) * 1.07, 1);
      } else if (n.label.scale.x !== 6.2) {
        n.label.scale.set(6.2, 6.2 / 4, 1);
      }
      n.label.material.opacity = lo;
      n.label.position.y = 3.2 + Math.sin(t * 1.2 + i) * 0.05 + (n.flightK || 0) * 0.3;
    });

    // cards: a barely-there float and a very slight frame breathing
    this.cards.forEach((c, i) => {
      const y = c.base + Math.sin(t * 0.9 + c.phase) * 0.03;
      c.mesh.position.y = y;
      c.frame.position.y = y;
      c.frame.material.opacity = 0.18 + Math.sin(t * 1.8 + i) * 0.04;
    });
  },

  /* Dynamic resolution governor: average the frame time over ~60-frame
     windows. Sustained <45fps steps the pixel ratio down 0.25 (floor 1);
     sustained >58fps steps it back up toward the tier cap. A 2.5s
     cooldown after every change plus the wide dead-band between the
     thresholds keep it from flickering. Applying goes through
     setPixelRatio + the normal resize path, so the composer and the
     MSAA target follow. */
  _govern(dt) {
    if (!this.renderer || !this._prCap) return;
    this._govAcc += dt;
    this._govFrames++;
    if (this._govCool > 0) this._govCool -= dt;
    if (this._govFrames < 60) return;
    const fps = this._govFrames / Math.max(this._govAcc, 1e-4);
    this._govAcc = 0;
    this._govFrames = 0;
    if (this._govCool > 0) return;
    let next = this._pr;
    if (fps < 45) next = Math.max(1, this._pr - 0.25);
    else if (fps > 58) next = Math.min(this._prCap, this._pr + 0.25);
    if (next !== this._pr) {
      this._pr = next;
      this.renderer.setPixelRatio(next);
      if (this.composer && this.composer.setPixelRatio) this.composer.setPixelRatio(next);
      this._resize();
      this._govCool = 2.5;
    }
  },

  frame() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    this._govern(dt);

    if (this.flight) this._flightStep(dt);
    else if (this.introFlight) this._introStep(dt);
    else this._move(dt);
    this._proximity();
    this._billboard();
    this._animate(dt, t);

    /* Self-healing render: if the composer throws (driver quirk, lost context,
       out-of-memory on a weak phone) fall back to a plain render instead of
       letting the exception kill the animation loop and leave a black page. */
    try {
      if (this.composer && this.bloomOn) this.composer.render(dt);
      else this.renderer.render(this.scene, this.camera);
    } catch (e) {
      this.renderFails++;
      if (this.renderFails === 1) {
        console.warn('[world] render failed, dropping post-processing:', e);
        this.bloomOn = false;
        this.composer = null;
      }
      if (this.renderFails < 12) {
        try { this.renderer.render(this.scene, this.camera); } catch (e2) { /* give up quietly */ }
      }
    }

    return { dt, t };
  },

  /* Raycast the floating zone labels: a click/tap on a word flies there,
     and the desktop hover pass uses the same test for the pointer cursor
     and highlight. Sprites need raycaster.camera — setFromCamera provides
     it; the explicit assignment below is belt-and-braces for r128. */
  pickLabel(clientX, clientY) {
    if (!this.ready || !this.camera || !this.nodes.length) return null;
    if (!this._ray) this._ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2(
      (clientX / innerWidth) * 2 - 1,
      -(clientY / innerHeight) * 2 + 1
    );
    this._ray.setFromCamera(ndc, this.camera);
    if (!this._ray.camera) this._ray.camera = this.camera;
    const hits = this._ray.intersectObjects(this.nodes.map(n => n.label), false);
    return hits.length ? (hits[0].object.userData.nodeId || null) : null;
  },

  /* Scroll-to-move: glide along the view direction, clamped to the same
     bounds as walking. Used by the wheel handler — no keys, no lock. */
  dolly(d) {
    if (!this.ready || this.flight || this.introFlight) return;
    const B = CFG.bounds;
    this.camera.position.x = Math.max(-B, Math.min(B,
      this.camera.position.x - Math.sin(this.yaw) * d));
    this.camera.position.z = Math.max(-B, Math.min(B,
      this.camera.position.z - Math.cos(this.yaw) * d));
  },

  /* ══════════════════════ CLICK / TAP A CARD STAND ══════════════════════
     Turns a screen point into "which card stand did that hit?" so tapping a
     stand out in the gallery ring opens the same lightbox a panel card does.

     Uses a Raycaster against ONLY the card meshes — not the whole scene — so a
     tower or a particle can never swallow the hit, and the cost is 10 plane
     intersections rather than a full scene traverse.

     Returns { kind, key, rect } where rect is the stand's approximate on-screen
     box, which the lightbox flies the picture out of. */
  pickCard(clientX, clientY) {
    if (!this.ready || !this.camera || !this.cards.length) return null;
    if (!this._ray) this._ray = new THREE.Raycaster();

    const ndc = new THREE.Vector2(
      (clientX / innerWidth) * 2 - 1,
      -(clientY / innerHeight) * 2 + 1
    );
    this._ray.setFromCamera(ndc, this.camera);

    const meshes = this.cards.map(c => c.mesh);
    const hits = this._ray.intersectObjects(meshes, false);
    if (!hits.length) return null;

    /* Only count a stand you could plausibly be looking at. Without a distance
       cap you could tap a card 90 units away through the middle of the city. */
    if (hits[0].distance > 40) return null;

    const card = this.cards.find(c => c.mesh === hits[0].object);
    if (!card) return null;

    return { kind: card.kind, key: card.key, card, rect: this.cardScreenRect(card) };
  },

  /* Project a card's four corners and return the screen-space bounding box.
     The lightbox uses it as the FLIP source, so the picture appears to lift off
     the stand itself rather than fading in from nowhere. */
  cardScreenRect(card) {
    const c = this.camera;
    const hw = card.worldW / 2, hh = card.worldH / 2;
    const q = card.mesh.quaternion;
    const xs = [], ys = [];

    [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]].forEach(([dx, dy]) => {
      const v = new THREE.Vector3(dx, dy, 0).applyQuaternion(q).add(card.mesh.position);
      v.project(c);
      xs.push((v.x * 0.5 + 0.5) * innerWidth);
      ys.push((-v.y * 0.5 + 0.5) * innerHeight);
    });

    const left = Math.min.apply(null, xs), right = Math.max.apply(null, xs);
    const top = Math.min.apply(null, ys), bottom = Math.max.apply(null, ys);
    return {
      left, top, width: Math.max(2, right - left), height: Math.max(2, bottom - top)
    };
  },

  /* what the HUD/diagnostics line reports */
  stats() {
    return {
      tier: CFG.tier,
      lights: this.lightsUsed,
      lightBudget: this.lightBudget,
      fragUniforms: GPU.fragUniforms,
      gpu: GPU.renderer,
      objects: this.scene ? this.scene.children.length : 0,
      passes: this.composer ? this.composer.passes.length : 0
    };
  }
};

window.World = World;
window.CFG = CFG;
window.IS_MOBILE = IS_MOBILE;
window.FX_LOW = FX_LOW;
window.TIER = TIER;
window.GPU = GPU;
