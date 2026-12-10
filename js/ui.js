/* =========================================================================
   UI — panels, minimap, HUD, and the mobile joystick.
   Every card image goes through makeCard() so your photos in assets/ are used
   when present and the drawn artwork stands in when they're not.
   ========================================================================= */

/* Brand icons for the contact buttons: official simple-icons glyphs,
   drawn in currentColor at 21px. One map, used by every contact button. */
const ICONS = {
  gmail:    '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"/></svg>',
  github:   '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>'
};

const UI = {
  el: {}, current: null, minimapCtx: null,
  fpsSamples: [], lastFpsPaint: 0,
  stick: null,

  init() {
    const $ = s => document.querySelector(s);
    this.el = {
      loader: $('#loader'), loadBar: $('#loadBar'), loadStat: $('#loadStat'),
      hud: $('#hud'), nav: $('#nav'), panels: $('#panels'),
      hint: $('#hint'), firstHint: $('#firstHint'), overviewBtn: $('#overviewBtn'),
      minimap: $('#minimap'), coords: $('#coords'), fps: $('#fps'), zone: $('#zone'),
      tierline: $('#tierline'), radar: $('#radar'),
      fxToggle: $('#fxToggle'), helpBtn: $('#helpBtn'), help: $('#help'),
      joy: $('#joy'), joyKnob: $('#joyKnob'), joyWrap: $('#joyWrap'),
      sprintBtn: $('#sprintBtn'), lookPad: $('#lookPad'), mobileBar: $('#mobileBar')
    };

    this.minimapCtx = this.el.minimap.getContext('2d');
    this._sizeMinimap();
    addEventListener('resize', () => this._sizeMinimap());
    if (new URLSearchParams(location.search).get('debug') === '1') document.body.classList.add('debug');
    this._buildNav();
    this._buildPanels();
    this._wireButtons();
    let hintSeen = false;
    try { hintSeen = !!localStorage.getItem('amirhossein.hint'); } catch (e) { /* storage may refuse */ }
    if (!hintSeen && this.el.firstHint) this.el.firstHint.classList.remove('hidden');
    if (IS_MOBILE) this._enableMobile();
  },

  /* Keep the canvas backing store matched to the CSS size (--map) and the
     device pixel ratio, so the bigger map is genuinely sharper rather than
     just scaled up. */
  _sizeMinimap() {
    const cv = this.el.minimap;
    if (!cv) return;
    const css = parseInt(getComputedStyle(document.documentElement)
      .getPropertyValue('--map'), 10) || 240;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const px = Math.round(css * dpr);
    this.mapCss = css;          // logical size — detail thresholds use this
    if (cv.width !== px) {
      cv.width = px;
      cv.height = px;
      // Setting width/height resets the drawing surface. Re-acquire the context
      // so we never paint 480px coordinates onto a 240px surface (which clipped
      // the map to its top-left quadrant).
      this.minimapCtx = cv.getContext('2d');
    }
  },

  /* One-time hint: hide it and remember, so it never nags twice. Called
     by its own × button and by the first successful navigation. */
  dismissHint() {
    if (this.el.firstHint) this.el.firstHint.classList.add('hidden');
    try { localStorage.setItem('amirhossein.hint', '1'); } catch (e) { /* storage may refuse */ }
  },

  setProgress(pct, msg) {
    this.el.loadBar.style.width = Math.min(100, pct) + '%';
    if (msg) this.el.loadStat.textContent = msg;
  },
  hideLoader() {
    this.el.loader.classList.add('gone');
    this.el.hud.classList.remove('hidden');
    setTimeout(() => this.el.loader.remove(), 900);
  },

  /* --------------------------------------------------------------- nav */
  _buildNav() {
    const frag = document.createDocumentFragment();
    DATA.nodes.forEach((n, i) => {
      const a = document.createElement('button');
      a.className = 'nav-item';
      a.dataset.section = n.id;
      a.textContent = n.label;
      a.addEventListener('click', () => { this.dismissHint(); World.flyTo(n.id); });   // the flight opens the panel on approach
      frag.appendChild(a);
    });
    const sr = document.createElement('button');
    sr.className = 'nav-item nav-showreel';
    sr.dataset.section = 'projects';
    sr.textContent = 'Showreel';
    sr.setAttribute('aria-label', 'Showreel — video editing samples');
    sr.addEventListener('click', () => { this.dismissHint(); World.flyTo('projects'); });
    frag.appendChild(sr);
    this.el.nav.appendChild(frag);
  },

  _setNavActive(id) {
    this.el.nav.querySelectorAll('.nav-item').forEach(b => {
      b.classList.toggle('active', b.dataset.section === id);
    });
  },

  /* ------------------------------------------------------------ panels */
  _panelShell(id, title, bodyHTML) {
    return `
      <section class="panel" id="panel-${id}" data-panel="${id}" aria-hidden="true">
        <header class="panel-head">
          <h2>${title}</h2>
          <button class="panel-x" data-close aria-label="close">✕</button>
        </header>
        <div class="panel-body">${bodyHTML}</div>
      </section>`;
  },

  _buildPanels() {
    const D = DATA;
    const html = [];

    /* ABOUT — 500x500 profile slot */
    html.push(this._panelShell('about', 'About', `
      <div class="idcard">
        <div class="avatar-wrap">
          <span class="avatar-ring"></span>
          <div class="avatar-slot" data-card="profile" data-key="profile"
               data-src="${(typeof PHOTOS !== 'undefined' && PHOTOS.profile) || D.identity.img}" data-w="${SIZES.profile.w}" data-h="${SIZES.profile.h}"></div>
        </div>
        <div class="idmeta">
          <h3>${D.identity.name}</h3>
          <p class="tagline">${D.identity.tagline}</p>
          <div class="statgrid">
            ${D.identity.stats.map(s => `
              <div class="statcell"><span class="sk">${s.label}</span><span class="sv">${s.value}</span></div>
            `).join('')}
          </div>
        </div>
      </div>
      <h4 class="sub">Bio</h4>
      ${D.identity.bio.map(p => `<p class="bio">${p}</p>`).join('')}
      <h4 class="sub">Skills</h4>
      <div class="skills">
        ${D.skills.map(s => `
          <div class="skill">
            <div class="skill-top"><span>${s.name}</span><span>${s.level}%</span></div>
            <div class="bar"><i style="--w:${s.level}%"></i></div>
          </div>`).join('')}
      </div>`));

    /* SKILLS — 600x800 professional cards, ringed around the SKILLS section */
    html.push(this._panelShell('skills', 'Skills', `
      <p class="hintline">Skill cards stand in a ring around the Skills section. Cards always turn to face you.</p>
      <div class="grid2 card-grid">
        ${D.cards.skills.map(g => `
          <figure class="card art" data-kind="skills" data-key="${g.key}" style="--accent:${g.css}">
            <div class="art-slot ratio-34" data-card="skills" data-key="${g.key}"
                 data-src="${(typeof PHOTOS !== 'undefined' && PHOTOS[g.key]) || g.img || ''}" data-w="${SIZES.card.w}" data-h="${SIZES.card.h}"></div>
            <figcaption>
              <h4>${g.title}</h4>
              <p>${g.note}</p>
            </figcaption>
          </figure>`).join('')}
      </div>`));

    /* EXPERIENCE — credentials, track record and focus areas */
    html.push(this._panelShell('experience', 'Experience', `
      ${D.experience.map(x => `
        <article class="proj">
          <div class="proj-head"><h4>${x.title}</h4></div>
          <p class="hintline">${x.meta}</p>
          ${x.points.map(pt => `<p class="bio">▸ ${pt}</p>`).join('')}
        </article>`).join('')}
      <h4 class="sub">Focus areas</h4>
      <div class="plats">${D.focus.map(f => `<span class="plat">${f}</span>`).join('')}</div>`));

    /* PROJECTS */
    html.push(this._panelShell('projects', 'Projects', `
      ${D.projects.map(p => `
        <article class="proj" style="--accent:${p.accent}">
          <div class="proj-head"><h4>${p.name}</h4><span class="ver">${p.version}</span></div>
          <p>${p.desc}</p>
          <div class="plats">${p.platforms.map(x => `<span class="plat">${x}</span>`).join('')}</div>
          <a class="btn" href="${p.url}" target="_blank" rel="noopener noreferrer">${p.cta || 'Open on GitHub →'}</a>
        </article>`).join('')}
      <h4 class="sub">Project cards</h4>
      <div class="grid2 card-grid">
        ${D.cards.projects.map(g => `
          <figure class="card art" data-kind="projects" data-key="${g.key}" style="--accent:${g.css}">
            <div class="art-slot ratio-34" data-card="projects" data-key="${g.key}"
                 data-src="${(typeof PHOTOS !== 'undefined' && PHOTOS[g.key]) || g.img || ''}" data-w="${SIZES.card.w}" data-h="${SIZES.card.h}"></div>
            <figcaption>
              <h4>${g.title}</h4>
              <p>${g.note}</p>
            </figcaption>
          </figure>`).join('')}
      </div>`));

    /* CONTACT — four identical champagne buttons, one per channel */
    html.push(this._panelShell('contact', 'Contact', `
      <div class="contact-grid">
        ${D.contact.map(c => `
          <a class="btn contact-btn" href="${c.href}" aria-label="${c.label} — ${c.value}"${c.key === 'email' ? '' : ' target="_blank" rel="noopener noreferrer"'}>${ICONS[c.icon] || ''}<span>${c.value}</span></a>`).join('')}
      </div>
      <p class="hintline">Open to freelance video editing and motion design work.</p>`));

    this.el.panels.innerHTML = html.join('');
    this._fillArtSlots();

    this.el.panels.querySelectorAll('[data-close]').forEach(b => {
      b.addEventListener('click', () => this.closePanel());
    });

    /* Tapping a card opens the lightbox. Delegated from #panels so it survives
       any future re-render, and keyboard-operable because a card is not a
       <button>: Enter/Space must do what a tap does. */
    this.el.panels.querySelectorAll('.card.art').forEach(fig => {
      const key = fig.dataset.key;
      const kind = fig.dataset.kind;
      fig.setAttribute('tabindex', '0');
      fig.setAttribute('role', 'button');
      fig.setAttribute('aria-label', 'open ' + key + ' full size');
      const open = (e) => {
        e.preventDefault();
        Lightbox.open(kind, key, fig.querySelector('.art-slot'));
      };
      fig.addEventListener('click', open);
      fig.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') open(e);
      });
    });
  },

  /* every slot gets a canvas: your photo if it loads, drawn art if not */
  _fillArtSlots() {
    this.el.panels.querySelectorAll('[data-card]').forEach(slot => {
      const key = slot.dataset.key;
      const src = slot.dataset.src || '';
      const w = parseInt(slot.dataset.w, 10);
      const h = parseInt(slot.dataset.h, 10);

      /* forTexture:false — this canvas is only ever DISPLAYED, never uploaded
         to GPU 3D, so a file:// photo tainting it is harmless. That is why your
         photos still appear in the panels even when the page is opened straight
         from the folder with no server. */
      const cv = makeCard(key, src, w, h, (canvas, usedImage) => {
        slot.classList.toggle('has-photo', !!usedImage);
      }, { forTexture: false });
      cv.className = 'art-canvas';
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', key);
      slot.appendChild(cv);
    });
  },

  openPanel(id, fromWorld = false) {
    if (this.current === id) return;
    this.el.panels.querySelectorAll('.panel').forEach(p => {
      const on = p.dataset.panel === id;
      p.classList.toggle('open', on);
      p.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    this.current = id;
    this._setNavActive(id);
    // Back-to-overview appears once a zone has been entered and stays
    // until it is used — closing the panel must not take it away (on a
    // phone the panel covers the button, so it is needed right after).
    if (this.el.overviewBtn) this.el.overviewBtn.classList.remove('hidden');
    // lets the CSS hide the first-visit hint + key hints so they can never sit on
    // top of the panel text you're trying to read
    document.body.classList.add('panel-open');
    const node = DATA.nodes.find(n => n.id === id);
    if (node) this.el.zone.textContent = node.label;
  },

  closePanel(fromWorld = false) {
    /* A hand close (✕, double-tap) inside a zone dismisses that zone: the
       proximity watcher must not reopen the panel while the visitor is
       still standing in it. Proximity's own closes pass `true` and never
       dismiss — leaving a zone is not a dismissal. */
    if (!fromWorld && typeof World !== 'undefined' && World.activeNode) {
      World.dismissed = World.activeNode;
    }
    this.el.panels.querySelectorAll('.panel').forEach(p => {
      p.classList.remove('open');
      p.setAttribute('aria-hidden', 'true');
    });
    this.current = null;
    this._setNavActive(null);
    document.body.classList.remove('panel-open');
    this.el.zone.textContent = 'OPEN PLAZA';
  },

  /* The effects toggle lives in the help overlay (the topbar stays clean);
     the B shortcut calls syncFx too, so the label never drifts. */
  syncFx(on) {
    if (!this.el.fxToggle) return;
    this.el.fxToggle.textContent = on ? 'Reduce effects: Off' : 'Reduce effects: On';
    this.el.fxToggle.setAttribute('aria-pressed', on ? 'false' : 'true');
  },

  _wireButtons() {
    if (this.el.overviewBtn) {
      this.el.overviewBtn.addEventListener('click', () => {
        this.el.overviewBtn.classList.add('hidden');
        this.closePanel(true);
        World.overview();
      });
    }
    const fhX = document.getElementById('firstHintX');
    if (fhX) fhX.addEventListener('click', () => this.dismissHint());
    this.el.fxToggle.addEventListener('click', () => {
      this.syncFx(World.toggleBloom());
    });
    this.el.helpBtn.addEventListener('click', () => this.el.help.classList.toggle('open'));
    this.el.help.addEventListener('click', e => {
      if (e.target === this.el.help) this.el.help.classList.remove('open');
    });
  },

  setLocked(locked) {
    if (IS_MOBILE) return;
    // While the pointer is trapped the first-visit hint would be dead
    // weight in the middle of the view — hide it (not a dismissal:
    // releasing the lock brings it back if it was never closed).
    if (this.el.firstHint) {
      let seen = false;
      try { seen = !!localStorage.getItem('amirhossein.hint'); } catch (e) { /* ignore */ }
      this.el.firstHint.classList.toggle('hidden', locked || seen);
    }
    this.el.hint.classList.toggle('dim', locked);
  },

  /* ═════════════════════════ MOBILE CONTROLS ═════════════════════════
     Left: analogue joystick (drag the knob, walk speed scales with distance).
     Right: look pad — drag anywhere to turn the camera.
     Sprint toggle sits above the joystick.
     ================================================================ */
  _enableMobile() {
    document.body.classList.add('is-mobile');
    this.el.mobileBar.classList.remove('hidden');

    const joy = this.el.joy, knob = this.el.joyKnob;
    let radius = 52, cx = 0, cy = 0, id = null;

    const measure = () => {
      const r = joy.getBoundingClientRect();
      radius = r.width / 2;
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
    };
    measure();
    addEventListener('resize', measure);
    addEventListener('orientationchange', () => setTimeout(measure, 250));

    const setKnob = (dx, dy) => {
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    };

    const move = (touch) => {
      let dx = touch.clientX - cx, dy = touch.clientY - cy;
      const d = Math.hypot(dx, dy);
      const max = radius * 0.72;
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      setKnob(dx, dy);
      World.joy.x = dx / max;
      World.joy.y = dy / max;
      World.joy.active = true;
      joy.classList.add('active');
    };

    const end = () => {
      id = null;
      setKnob(0, 0);
      World.joy.x = World.joy.y = 0;
      World.joy.active = false;
      joy.classList.remove('active');
    };

    joy.addEventListener('touchstart', e => {
      if (World.flight || World.introFlight) World.cancelFlight('input');
      measure();
      id = e.changedTouches[0].identifier;
      move(e.changedTouches[0]);
      e.preventDefault();
    }, { passive: false });

    joy.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) if (t.identifier === id) move(t);
      e.preventDefault();
    }, { passive: false });

    joy.addEventListener('touchend', e => {
      for (const t of e.changedTouches) if (t.identifier === id) end();
    }, { passive: true });
    joy.addEventListener('touchcancel', end, { passive: true });

    // sprint toggle
    this.el.sprintBtn.addEventListener('click', () => {
      World.joy.sprint = !World.joy.sprint;
      this.el.sprintBtn.classList.toggle('on', World.joy.sprint);
      this.el.sprintBtn.textContent = World.joy.sprint ? 'RUN ON' : 'RUN';
    });

    // look pad
    const pad = this.el.lookPad;
    let lookId = null, lx = 0, ly = 0;
    /* Tap-vs-drag: a tap on a card stand must open it, a drag must look around.
       Tracked by distance and duration from touchstart — anything under ~12px
       and 350ms counts as a tap, which is roughly what every mobile OS uses. */
    let tapX = 0, tapY = 0, tapT = 0, moved = 0;

    pad.addEventListener('touchstart', e => {
      if (World.flight || World.introFlight) World.cancelFlight('input');
      const t = e.changedTouches[0];
      lookId = t.identifier; lx = t.clientX; ly = t.clientY;
      tapX = t.clientX; tapY = t.clientY; tapT = Date.now(); moved = 0;
    }, { passive: true });
    pad.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier !== lookId) continue;
        moved = Math.max(moved, Math.hypot(t.clientX - tapX, t.clientY - tapY));
        World.look(t.clientX - lx, t.clientY - ly, CFG.touchSens);
        lx = t.clientX; ly = t.clientY;
      }
      e.preventDefault();
    }, { passive: false });
    const endLook = () => { lookId = null; };
    pad.addEventListener('touchend', endLook, { passive: true });
    pad.addEventListener('touchcancel', endLook, { passive: true });

    /* A clean tap: did it land on a card stand? If so open the lightbox. This is
       the phone equivalent of the desktop click handler in main.js. */
    pad.addEventListener('touchend', e => {
      if (Lightbox.isOpen()) return;
      if (moved > 12 || Date.now() - tapT > 350) return;      // that was a drag
      const t = e.changedTouches[0];
      if (!t) return;
      const label = World.pickLabel(t.clientX, t.clientY);
      if (label) {
        this.dismissHint();
        World.flyTo(label);
        tapT = 0;              // consumed
        return;
      }
      const hit = World.pickCard(t.clientX, t.clientY);
      if (hit) {
        Lightbox.open(hit.kind, hit.key, null,
          () => World.cardScreenRect(hit.card));
        tapT = 0;              // consumed: don't let the double-tap fire too
      }
    }, { passive: true });

    // double-tap the look pad to open/close the nearest panel
    let lastTap = 0;
    pad.addEventListener('touchend', () => {
      if (Lightbox.isOpen() || !tapT) return;
      const now = Date.now();
      if (now - lastTap < 300) {
        if (this.current) this.closePanel();
        else if (World.activeNode) { World.dismissed = null; this.openPanel(World.activeNode); }
      }
      lastTap = now;
    }, { passive: true });
  },

  /* ----------------------------------------------------------- minimap
     v7: bigger canvas (240 on desktop) so it earns real detail — tower
     footprints, a distance-fading grid, gallery ring outlines, labelled
     zones and a proper view cone. Everything scales off S so the smaller
     phone sizes stay legible instead of turning to mush. */
  drawMinimap() {
    const c = this.minimapCtx;
    if (!c) return;
    const S = this.el.minimap.width;      // backing-store pixels
    const L = this.mapCss || S;           // logical (CSS) size
    const k = S / 240;                    // detail scale factor

    /* The map covers more than the walkable area (±60) so the boundary,
       zones and gallery rings sit in context. */
    const E = CFG.mapExtent;
    const B = CFG.bounds;
    const toPx = v => ((v + E) / (E * 2)) * S;

    c.clearRect(0, 0, S, S);

    // backdrop with a soft radial falloff
    c.fillStyle = 'rgba(10,12,16,.85)';
    c.fillRect(0, 0, S, S);
    const rg = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    rg.addColorStop(0, 'rgba(255,255,255,.05)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, S, S);

    // grid: minor + major
    const cells = L >= 200 ? 12 : 8;
    c.lineWidth = 1;
    c.strokeStyle = 'rgba(255,255,255,.05)';
    for (let i = 1; i < cells; i++) {
      const p = (i / cells) * S;
      c.beginPath(); c.moveTo(p, 0); c.lineTo(p, S); c.stroke();
      c.beginPath(); c.moveTo(0, p); c.lineTo(S, p); c.stroke();
    }
    c.strokeStyle = 'rgba(255,255,255,.10)';
    c.beginPath(); c.moveTo(S / 2, 0); c.lineTo(S / 2, S); c.stroke();
    c.beginPath(); c.moveTo(0, S / 2); c.lineTo(S, S / 2); c.stroke();

    // the walkable boundary — shows where the invisible wall is
    const b0 = toPx(-B), b1 = toPx(B);
    c.strokeStyle = 'rgba(255,255,255,.28)';
    c.setLineDash([4 * k, 4 * k]);
    c.strokeRect(b0, b0, b1 - b0, b1 - b0);
    c.setLineDash([]);

    // axial wayfinding hairlines (champagne, faint)
    c.strokeStyle = 'rgba(200,169,106,.12)';
    c.lineWidth = 1;
    DATA.nodes.forEach(n => {
      const d = Math.hypot(n.x, n.z);
      if (d < 17) return;
      const ux = n.x / d, uz = n.z / d;
      c.beginPath();
      c.moveTo(toPx(ux * 16.5), toPx(uz * 16.5));
      c.lineTo(toPx(ux * (d - n.radius)), toPx(uz * (d - n.radius)));
      c.stroke();
    });
    c.beginPath(); c.moveTo(toPx(0), toPx(16.5)); c.lineTo(toPx(0), toPx(34)); c.stroke();

    // gallery runways: thin rectangles under each card row
    DATA.nodes.forEach(n => {
      if (!n.gallery || !n.row) return;
      const list = DATA.cards[n.gallery];
      const rowLen = (list.length - 1) * n.row.gap + 6;
      const wWorld = n.row.az === 1 ? 7 : rowLen;
      const hWorld = n.row.az === 1 ? rowLen : 7;
      const x = toPx(n.row.cx), y = toPx(n.row.cz);
      const w = (wWorld / (E * 2)) * S, h = (hWorld / (E * 2)) * S;
      c.strokeStyle = 'rgba(200,169,106,.22)';
      c.strokeRect(x - w / 2, y - h / 2, w, h);
    });

    // card stands
    World.cards.forEach(cd => {
      const hex = '#' + cd.accent.toString(16).padStart(6, '0');
      const x = toPx(cd.mesh.position.x), y = toPx(cd.mesh.position.z);
      const s = Math.max(2, 3 * k);
      c.fillStyle = hex + 'cc';
      c.fillRect(x - s / 2, y - s / 2, s, s);
    });

    // zone columns + trigger radius + label
    DATA.nodes.forEach(n => {
      const hex = '#' + n.colour.toString(16).padStart(6, '0');
      const x = toPx(n.x), y = toPx(n.z);
      const active = UI.current === n.id;

      c.strokeStyle = hex + (active ? '99' : '4d');
      c.lineWidth = active ? 1.8 : 1;
      c.beginPath();
      c.arc(x, y, (n.radius / (E * 2)) * S, 0, Math.PI * 2);
      c.stroke();

      c.save();
      c.shadowColor = hex;
      c.shadowBlur = (active ? 14 : 8) * k;
      c.fillStyle = hex;
      c.beginPath();
      c.arc(x, y, (active ? 4.4 : 3.4) * k, 0, Math.PI * 2);
      c.fill();
      c.restore();

    });

    /* Zone labels: collision-aware placement. Candidates in order —
       outward (right-aligned ending 7k left of the dot for x<-8,
       left-aligned starting 7k right for x>8, centred above for the
       axis) — then above, below, inward. A candidate is rejected if it
       leaves the canvas or touches a placed label or any dot. On small
       maps, numerals (nav order) replace the words. */
    const dotPx = DATA.nodes.map(n => ({ x: toPx(n.x), y: toPx(n.z), r: 4.4 * k }));
    if (L >= 160) {
      const fs = Math.max(7, Math.round(7.5 * k));
      c.font = `700 ${fs}px Manrope, "Segoe UI", system-ui, sans-serif`;
      c.textBaseline = 'middle';
      const placed = [];
      const hits = (r) => placed.some(q =>
        r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y) ||
        dotPx.some(d => r.x - 2 * k < d.x + d.r && r.x + r.w + 2 * k > d.x - d.r &&
                         r.y - 2 * k < d.y + d.r && r.y + r.h + 2 * k > d.y - d.r);
      DATA.nodes.forEach(n => {
        const hex = '#' + n.colour.toString(16).padStart(6, '0');
        const active = UI.current === n.id;
        const dx = toPx(n.x), dy = toPx(n.z);
        const w = c.measureText(n.label).width, h = fs + 2 * k;
        const cand = [];
        if (n.x < -8) cand.push({ x: dx - 7 * k - w, y: dy - h / 2, align: 'left' });
        else if (n.x > 8) cand.push({ x: dx + 7 * k, y: dy - h / 2, align: 'left' });
        else cand.push({ x: dx - w / 2, y: dy - 10 * k - h / 2, align: 'left' });
        cand.push({ x: dx - w / 2, y: dy - 10 * k - h / 2, align: 'left' });
        cand.push({ x: dx - w / 2, y: dy + 10 * k - h / 2, align: 'left' });
        if (n.x < -8) cand.push({ x: dx + 7 * k, y: dy - h / 2, align: 'left' });
        else if (n.x > 8) cand.push({ x: dx - 7 * k - w, y: dy - h / 2, align: 'left' });
        else cand.push({ x: dx - w / 2, y: dy + 10 * k - h / 2, align: 'left' });
        let pick = null;
        for (const cd of cand) {
          const r = { x: cd.x, y: cd.y, w, h };
          if (r.x < 2 || r.y < 2 || r.x + r.w > S - 2 || r.y + r.h > S - 2) continue;
          if (hits(r)) continue;
          pick = cd; break;
        }
        if (!pick) pick = cand[0];
        placed.push({ x: pick.x, y: pick.y, w, h });
        c.textAlign = 'left';
        c.lineWidth = Math.max(2, 3 * k);
        c.strokeStyle = 'rgba(10,12,16,.9)';
        c.strokeText(n.label, pick.x, pick.y + h / 2);
        c.fillStyle = active ? hex : 'rgba(236,235,230,.8)';
        c.fillText(n.label, pick.x, pick.y + h / 2);
        c.lineWidth = 1;
      });
    } else {
      const fs = Math.max(7, Math.round(7 * k));
      c.font = `700 ${fs}px Manrope, "Segoe UI", system-ui, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      DATA.nodes.forEach((n, idx) => {
        const x = toPx(n.x) + 5 * k, y = toPx(n.z) - 5 * k;
        c.lineWidth = Math.max(2, 3 * k);
        c.strokeStyle = 'rgba(10,12,16,.9)';
        c.strokeText(String(idx + 1), x, y);
        c.fillStyle = 'rgba(236,235,230,.85)';
        c.fillText(String(idx + 1), x, y);
        c.lineWidth = 1;
      });
    }

    // player: view cone + arrow
    const px = toPx(World.camera.position.x), py = toPx(World.camera.position.z);
    c.save();
    c.translate(px, py);
    c.rotate(-World.yaw);

    const coneR = 30 * k;
    const cg = c.createRadialGradient(0, 0, 0, 0, 0, coneR);
    cg.addColorStop(0, 'rgba(200,169,106,.30)');
    cg.addColorStop(1, 'rgba(200,169,106,0)');
    c.fillStyle = cg;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, coneR, -Math.PI / 2 - 0.52, -Math.PI / 2 + 0.52);
    c.closePath();
    c.fill();

    c.save();
    c.shadowColor = '#c8a96a';
    c.shadowBlur = 9 * k;
    c.fillStyle = '#c8a96a';
    c.beginPath();
    c.moveTo(0, -6 * k);
    c.lineTo(4.4 * k, 4.4 * k);
    c.lineTo(0, 2.4 * k);
    c.lineTo(-4.4 * k, 4.4 * k);
    c.closePath();
    c.fill();
    c.restore();
    c.restore();

    // frame on top of everything
    c.strokeStyle = 'rgba(255,255,255,.14)';
    c.lineWidth = 1;
    c.strokeRect(0.5, 0.5, S - 1, S - 1);
  },

  updateHud(dt) {
    const p = World.camera.position;
    this.el.coords.textContent =
      `X ${p.x.toFixed(1).padStart(6)}  Z ${p.z.toFixed(1).padStart(6)}`;

    this.fpsSamples.push(1 / Math.max(dt, 0.0001));
    if (this.fpsSamples.length > 30) this.fpsSamples.shift();
    const now = performance.now();
    if (now - this.lastFpsPaint > 250) {
      const avg = this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length;
      this.el.fps.textContent = Math.round(avg) + ' FPS';
      this.lastFpsPaint = now;

      // show which quality tier the GPU probe picked
      if (this.el.tierline && World.stats) {
        const s = World.stats();
        this.el.tierline.textContent =
          `${s.tier.toUpperCase()} · ${s.lights}/${s.lightBudget} LIGHTS · ${s.fragUniforms}u`;
      }
    }
    this.drawMinimap();
  }
};

window.UI = UI;
