/* =========================================================================
   MAIN — boot, input, render loop.
   Desktop: pointer lock + WASD. Mobile: on-screen joystick + look pad (ui.js).
   ========================================================================= */

(async function () {
  'use strict';

  const canvas = document.getElementById('scene');

  function fail(msg, detail) {
    // route through the boot guard so the report carries the full diagnostics
    if (window.__bootFail) { window.__bootFail(msg, detail); return; }
    const l = document.getElementById('loadStat');
    if (l) { l.textContent = msg; l.style.color = '#d97a7a'; }
    console.error('[boot]', msg, detail || '');
  }

  if (typeof THREE === 'undefined') {
    fail('The 3D engine failed to load.',
         'Check that the vendor/ folder sits next to index.html and that you are serving over http (not file://).');
    return;
  }

  /* Zone labels (world.js) and card art (posters.js) are painted to canvas
     with Manrope/Inter. Painted before the webfont arrives, that text is
     baked in the fallback font for the life of the page — so give the fonts
     a bounded chance to land BEFORE anything is drawn. Never longer than
     2.5s, and a font failure must never block boot. Labels additionally
     re-render on document.fonts.ready (below) if they still missed it. */
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('700 76px Manrope'),
        document.fonts.load('500 20px Inter')
      ]),
      new Promise(r => setTimeout(r, 2500))
    ]);
  } catch (e) { /* fonts are decoration — boot continues in the fallback */ }

  /* UI.init() builds every panel and card. It was outside the try/catch, so a
     throw in there (a bad photo path, a missing element) killed boot with the
     loader still spinning and nothing on screen. */
  try {
    if (window.__bootlog) __bootlog('Building the interface…');
    Lightbox.init();
    UI.init();
    Audio2.init();
  } catch (e) {
    fail('The interface could not be built.', e && e.message ? e.message : String(e));
    return;
  }

  const steps = [
    ['Loading scene', 30],
    ['Preparing cards', 65],
    ['Ready', 100]
  ];

  let stepI = 0;
  const tick = setInterval(() => {
    const [msg, pct] = steps[stepI] || steps[steps.length - 1];
    UI.setProgress(pct, msg);
    if (++stepI >= steps.length) clearInterval(tick);
  }, 180);

  /* Try the detected tier; if the GPU rejects the scene, retry once at the
     lowest tier before giving up. A phone that can't take 'mid' can almost
     always take 'low', and a working low-detail scene beats an error card. */
  let bootError = null;
  try {
    World.init(canvas);
  } catch (e) {
    bootError = e;
    console.warn('[boot] first attempt failed:', e);
  }

  if ((bootError || !World.ready) && window.TIER !== 'low') {
    clearInterval(tick);
    if (window.__bootlog) __bootlog('Retrying at the lowest quality…');
    try {
      World.reset();
      World.forceLowTier();
      World.init(canvas);
      bootError = null;
    } catch (e2) {
      bootError = e2;
    }
  }

  if (bootError || !World.ready) {
    clearInterval(tick);
    const m = bootError && bootError.message ? bootError.message : String(bootError || 'unknown');
    fail('The 3D scene could not start.', m);
    return;
  }

  /* If the fonts landed after the bounded wait above, repaint the zone
     labels in the real font now that they are available. */
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { if (World.ready) World.refreshLabels(); });
  }

  /* ------------------------------------------- pointing, dragging, lock
     The scene is fully usable with NO pointer lock and NO keys: click a
     floating label or a section name to fly there, drag to look, scroll
     to move. Pointer lock survives only as the optional walk mode — the
     lock button in the top bar or the L key — and a plain canvas click
     NEVER engages it. */
  let wantLock = null;
  if (!IS_MOBILE) {
    wantLock = () => {
      if (!World.locked && canvas.requestPointerLock) canvas.requestPointerLock();
    };

    /* A press or a scroll on the canvas is the mouse saying "I drive now":
       it cancels any cinematic flight before the click logic runs. */
    canvas.addEventListener('mousedown', () => {
      if (World.flight || World.introFlight) World.cancelFlight('input');
    });
    canvas.addEventListener('wheel', e => {
      if (World.flight || World.introFlight) { World.cancelFlight('input'); return; }
      if (!World.locked) World.dolly(-Math.sign(e.deltaY) * 1.5);
    }, { passive: true });

    /* Drag to look around; hover raycasts the floating labels for the
       pointer cursor + highlight. A drag that actually moved must not
       turn into a click pick on release. */
    let drag = null, dragMoved = false, lastHover = 0;
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || World.locked) return;
      drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
      dragMoved = false;
    });
    canvas.addEventListener('pointermove', e => {
      if (drag && !World.locked) {
        if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) dragMoved = true;
        World.look(e.clientX - drag.x, e.clientY - drag.y, 0.0038);
        drag.x = e.clientX; drag.y = e.clientY;
        return;
      }
      if (World.locked) return;
      const now = performance.now();
      if (now - lastHover < 70) return;
      lastHover = now;
      const id = World.pickLabel(e.clientX, e.clientY);
      World.hoverLabel = id;
      canvas.style.cursor = id ? 'pointer' : '';
    });
    addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('pointerleave', () => { World.hoverLabel = null; canvas.style.cursor = ''; });

    canvas.addEventListener('click', e => {
      if (Lightbox.isOpen()) return;
      if (World.locked) return;              // locked clicks are walk input
      if (dragMoved) { dragMoved = false; return; }
      const label = World.pickLabel(e.clientX, e.clientY);
      if (label) { UI.dismissHint(); World.flyTo(label); return; }
      const hit = World.pickCard(e.clientX, e.clientY);
      if (hit) {
        // a function, so the flight target is re-projected on close
        Lightbox.open(hit.kind, hit.key, null,
          () => World.cardScreenRect(hit.card));
      }
    });

    document.getElementById('lockBtn').addEventListener('click', () => {
      if (World.locked) document.exitPointerLock();
      else wantLock();
    });

    document.addEventListener('pointerlockchange', () => {
      World.locked = document.pointerLockElement === canvas;
      UI.setLocked(World.locked);
      if (!World.locked) World.keys = Object.create(null);
    });

    document.addEventListener('mousemove', e => {
      if (World.locked) World.look(e.movementX, e.movementY);
    });
  }

  /* --------------------------------------------------------------- keys */
  const NAV_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 };

  addEventListener('keydown', e => {
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;

    /* Esc must reach the lightbox first, and no movement key may leak through
       to the world while a card is zoomed. */
    if (Lightbox.isOpen()) {
      if (e.code === 'Escape') { Lightbox.close(); e.preventDefault(); }
      return;
    }

    World.keys[e.code] = true;

    /* Real movement input cancels a cinematic flight on the spot — the
       camera stays exactly where it is and the keys take over. Nav keys
       are not in this set: they retarget instead (handled below). */
    if ((World.flight || World.introFlight) &&
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
         'Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
      World.cancelFlight('input');
    }

    if (e.code in NAV_KEYS) {
      const node = DATA.nodes[NAV_KEYS[e.code]];
      if (node) World.flyTo(node.id);   // the flight opens the panel on approach
      e.preventDefault();
    }

    /* Esc is now two-stage. Before, one Esc released the mouse AND closed the
       panel, so you could never unlock in order to scroll the ABOUT text.
       First Esc: release the mouse, keep the panel open so you can read/scroll.
       Second Esc: close the panel. */
    if (e.code === 'Escape') {
      if (World.flight || World.introFlight) {
        World.cancelFlight('input');
        e.preventDefault();
        return;
      }
      const help = document.getElementById('help');
      if (help.classList.contains('open')) {
        help.classList.remove('open');
      } else if (document.pointerLockElement) {
        document.exitPointerLock();
      } else {
        UI.closePanel();
      }
      e.preventDefault();
    }

    if (e.code === 'KeyB') {
      const on = World.toggleBloom();
      if (window.UI && UI.syncFx) UI.syncFx(on);
    }

    if (e.code === 'KeyH' || e.code === 'Slash') {
      document.getElementById('help').classList.toggle('open');
    }

    if (e.code === 'KeyM') {
      Audio2.toggle();
    }

    if (e.code === 'KeyL' && wantLock) {
      if (World.locked) document.exitPointerLock();
      else wantLock();
    }

    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space',
         'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  });

  addEventListener('keyup', e => { World.keys[e.code] = false; });
  addEventListener('blur', () => { World.keys = Object.create(null); });

  /* --------------------------------------------------------- main loop */
  let firstFrame = true;

  function loop() {
    requestAnimationFrame(loop);
    if (!World.ready || World.contextLost) return;
    const { dt } = World.frame();
    UI.updateHud(dt);

    if (firstFrame) {
      firstFrame = false;
      // tells the boot watchdog the scene really drew
      window.__FIRST_FRAME = true;
      setTimeout(() => {
        UI.setProgress(100, 'Ready.');
        UI.hideLoader();
        setTimeout(() => { if (World.ready) World.intro(); }, 1200);
      }, 1200);
    }
  }
  loop();

  window.__portfolio = { World, UI, DATA, CFG, SIZES, IS_MOBILE };
})();
