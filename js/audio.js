/* AUDIO — `assets/audio/ambient.mp3`, two decks, equal-power crossfade
   loop. OFF by default, persisted in localStorage. */
const Audio2 = {
  ctx: null, master: null, sfx: null,
  on: false, started: false, _failed: false,
  KEY: 'amirhossein.music',
  SRC: './assets/audio/ambient.mp3', TRACK_VERSION: 1,
  LEVEL: 0.32, XF: 8, FADE_IN_TC: 1.0, FADE_OUT_TC: 0.4,
  _btn: null,
  _decks: null, _active: 0, _xf: 8, _xfBusy: false, _xfFrom: 0, _xfT0: 0,
  _direct: false, _poll: null, _suspendTO: null, _xfTO: null, _volInt: null,
  _armed: false, _stateWired: false, _sfxN: 0, _noiseBuf: null,
  _fadingOut: false, _unlocking: false, _gestureStart: -1,
  _live() { return !!(this.on && this.ctx && this.ctx.state === 'running'); },
  _deck() { return this._decks ? this._decks[this._active] : null; },
  _unlocked() { const d = this._deck(); return !!(this.ctx && this.ctx.state === 'running' && d && d.playing); },
  _resume() { this._ctxGo('resume'); },
  _suspend() { this._ctxGo('suspend'); },
  _ctxGo(m) { if (!this.ctx) return; const r = this.ctx[m](); if (r && r.catch) r.catch(() => {}); },
  _pauseAll() { if (this._decks) this._decks.forEach(d => { try { d.el.pause(); } catch (e) {} }); },
  init() {
    this._btn = document.getElementById('musicBtn');
    try { this.on = localStorage.getItem(this.KEY) === 'on'; } catch (e) { this.on = false; }
    this._unlockEvents = ['touchend', 'pointerup', 'click', 'keydown'];
    this._unlockHandler = async () => {
      if (!this.on || this._failed || this._unlocking) return;
      this._unlocking = true;
      try {
        if (!this.started) { this._start(); this._gestureStart = Date.now(); }
        if (this._failed) return;
        this._resumePlayback(this.FADE_IN_TC);
        if (this.ctx && this.ctx.state !== 'running') {
          try { await this.ctx.resume(); } catch (e) {}
          if (this.on && !this._fadingOut && !this._xfBusy) this._fadeIn(this.FADE_IN_TC);
        }
        if (this._unlocked()) this._removeUnlock();
        this._paint();
      } finally { this._unlocking = false; }
    };
    if (this.on) this._armUnlock();
    if (this._btn) this._btn.addEventListener('click', e => {
      e.stopPropagation();
      if (this._gestureStart >= 0 && Date.now() - this._gestureStart < 1000) { this._gestureStart = -1; return; }
      this.toggle();
    });
    document.addEventListener('visibilitychange', () => this._vis());
    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      try {
        const ms = navigator.mediaSession;
        ms.metadata = new MediaMetadata({ title: 'Ambient', artist: 'Amirhossein Safaei' });
        const h = (a, want) => ms.setActionHandler(a, () => { if (this.on === want) this.toggle(); });
        h('play', false); h('pause', true);
      } catch (e) {}
    }
    this._paint();
  },
  _armUnlock() { if (this._armed || !this._unlockEvents) return; this._armed = true; this._unlockEvents.forEach(ev => addEventListener(ev, this._unlockHandler, { capture: true, passive: true })); },
  _removeUnlock() { if (!this._armed) return; this._armed = false; this._unlockEvents.forEach(ev => removeEventListener(ev, this._unlockHandler, { capture: true, passive: true })); },
  toggle() {
    if (this._failed) return false;
    this.on = !this.on;
    try { localStorage.setItem(this.KEY, this.on ? 'on' : 'off'); } catch (e) {}
    if (this.on) {
      if (!this.started && !this._start()) { this.on = false; this._paint(); return false; }
      if (this._suspendTO) { clearTimeout(this._suspendTO); this._suspendTO = null; }
      this._resumePlayback(this.FADE_IN_TC);
      if (!this._unlocked()) this._armUnlock();
    } else {
      this._fadeOut();
      if (this._suspendTO) clearTimeout(this._suspendTO);
      this._suspendTO = setTimeout(() => { this._suspendTO = null; if (this.on) return; this._pauseAll(); this._suspend(); this._clearPoll(); }, 1500);
    }
    this._paint();
    return this.on;
  },
  _paint() {
    if (!this._btn) return;
    this._btn.classList.toggle('on', this.on);
    this._btn.classList.toggle('waiting', this.on && !this._unlocked());
    this._btn.setAttribute('aria-pressed', this.on ? 'true' : 'false');
    this._btn.setAttribute('aria-label', this.on ? 'Sound on' : 'Sound off');
    if (this._failed) { this._btn.setAttribute('aria-disabled', 'true'); this._btn.title = 'Sound unavailable'; }
    if ('mediaSession' in navigator) { try { navigator.mediaSession.playbackState = this.on ? 'playing' : 'paused'; } catch (e) {} }
  },
  _start() {
    if (this.started) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this._fail(); return false; }
    try { if (!this.ctx) this.ctx = new AC({ latencyHint: 'playback' }); } catch (e) { this._fail(); return false; }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(ctx.destination);
    this.sfx = ctx.createGain(); this.sfx.connect(ctx.destination);
    this._direct = (typeof location !== 'undefined' && location.protocol === 'file:');
    const url = this.SRC + '?v=' + this.TRACK_VERSION;
    this._decks = [0, 1].map(i => {
      const el = document.createElement('audio');
      el.playsInline = true;
      el.preload = i === 0 ? 'auto' : 'none';
      const d = { el, gain: null, node: null, playing: false };
      el.onplaying = () => { d.playing = true; if (this._unlocked()) this._removeUnlock(); this._paint(); };
      el.onpause = () => { d.playing = false; this._paint(); };
      el.onerror = () => this._fail();
      el.onended = () => {
        if (this.on && !this._xfBusy && this._deck() === d) { el.currentTime = 0; this._play(d); }
      };
      el.onloadedmetadata = () => this._calcXf();
      el.src = url;
      return d;
    });
    if (!this._direct) {
      try {
        this._decks.forEach((d, i) => {
          d.node = ctx.createMediaElementSource(d.el);
          d.gain = ctx.createGain();
          d.gain.gain.value = i === 0 ? 1 : 0;
          d.node.connect(d.gain); d.gain.connect(this.master);
        });
      } catch (e) {
        this._direct = true;
        this._decks.forEach(d => { d.node = null; d.gain = null; });
      }
    }
    if (this._direct) this._decks.forEach(d => { d.el.volume = 0; });
    this.started = true;
    if (!this._stateWired) {
      this._stateWired = true;
      ctx.addEventListener('statechange', () => {
        if (this._unlocked()) this._removeUnlock(); else if (this.on) this._armUnlock();
        if (ctx.state === 'running' && this.on && !this._fadingOut && !this._xfBusy && this.started) this._fadeIn(this.FADE_IN_TC);
        this._paint();
      });
    }
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      const b = this._decks[1].el;
      try { const p = b.play(); if (p && p.catch) p.catch(() => {}); b.pause(); } catch (e) {}
    }
    return true;
  },
  _resumePlayback(tc) {
    this._resume();
    if (this._xfBusy) this._snapXf();
    const d = this._deck();
    if (d && d.el.paused) this._play(d);
    this._fadeIn(tc); this._startPoll();
  },
  _calcXf() { const d = this._deck(), dur = d && d.el.duration; if (dur && isFinite(dur)) this._xf = dur < 3 * this.XF ? dur / 4 : this.XF; },
  _play(d) { const p = d.el.play(); if (p && p.catch) p.catch(err => this._playError(err)); },
  _playError(err) {
    if (err && err.name === 'NotAllowedError') { this._armUnlock(); this._paint(); }
    else this._fail();
  },
  _fail() {
    if (this._failed) return;
    this._failed = true; this.on = false;
    console.warn('[audio]');
    this._clearPoll(); this._pauseAll(); this._paint();
  },
  _fadeIn(tc) { this._fadeTo(this.LEVEL, tc || this.FADE_IN_TC, true); },
  _fadeOut() { this._fadeTo(0.0001, this.FADE_OUT_TC, false); },
  _fadeTo(v, tc, isIn) {
    this._fadingOut = !isIn;
    if (!this.ctx) return;
    if (this._direct) { const tg = [0, 0]; if (isIn) tg[this._active] = this.LEVEL; this._volTo(tg[0], tg[1], tc); }
    else if (this.master) {
      const t = this.ctx.currentTime, p = this.master.gain;
      p.cancelScheduledValues(t);
      p.setValueAtTime(p.value, t);
      p.setTargetAtTime(v, t, tc);
    }
  },
  _volTo(t0, t1, tc) {
    this._clearVol();
    if (!this._decks) return;
    const decks = this._decks, k = 1 - Math.exp(-0.05 / (tc || this.FADE_IN_TC));
    this._volInt = setInterval(() => {
      let done = true;
      [t0, t1].forEach((target, i) => {
        const d = decks[i], v = d.el.volume + (target - d.el.volume) * k;
        if (Math.abs(target - v) > 0.004) done = false;
        d.el.volume = Math.max(0, Math.min(1, v));
      });
      if (done) { decks[0].el.volume = t0; decks[1].el.volume = t1; this._clearVol(); }
    }, 50);
  },
  _clearVol() { if (this._volInt) { clearInterval(this._volInt); this._volInt = null; } },
  _startPoll() {
    if (this._poll) return;
    this._poll = setInterval(() => {
      if (!this.on || this._failed || document.hidden || this._xfBusy) return;
      const d = this._deck();
      if (!d) return;
      const dur = d.el.duration;
      if (!dur || !isFinite(dur)) return;
      this._calcXf();
      if (dur - d.el.currentTime <= this._xf + 0.25) this._beginXf();
    }, 500);
  },
  _clearPoll() { if (this._poll) { clearInterval(this._poll); this._poll = null; } },
  _beginXf() {
    const from = this._deck(), to = this._decks[1 - this._active];
    this._xfBusy = true;
    this._xfFrom = this._active;
    to.el.currentTime = 0;
    const begin = () => {
      if (!this._xfBusy) return;
      this._xfT0 = this._direct ? Date.now() / 1000 : this.ctx.currentTime;
      if (this._direct) {
        this._clearVol();
        this._volInt = setInterval(() => {
          const u = Math.min(1, (Date.now() / 1000 - this._xfT0) / this._xf);
          from.el.volume = this.LEVEL * Math.cos(u * Math.PI / 2);
          to.el.volume = this.LEVEL * Math.sin(u * Math.PI / 2);
          if (u >= 1) this._clearVol();
        }, 50);
      } else {
        const n = 64, out = new Float32Array(n), inc = new Float32Array(n);
        for (let i = 0; i < n; i++) { const u = i / (n - 1); out[i] = Math.cos(u * Math.PI / 2); inc[i] = Math.sin(u * Math.PI / 2); }
        const t = this.ctx.currentTime;
        [from, to].forEach(d => d.gain.gain.cancelScheduledValues(t));
        from.gain.gain.setValueCurveAtTime(out, t, this._xf);
        to.gain.gain.setValueCurveAtTime(inc, t, this._xf);
      }
      if (this._xfTO) clearTimeout(this._xfTO);
      this._xfTO = setTimeout(() => this._finishXf(), this._xf * 1000);
    };
    const p = to.el.play();
    if (p && p.then) p.then(begin, () => { this._xfBusy = false; });
    else begin();
  },
  _settle(idx) {
    const keep = this._decks[idx], drop = this._decks[1 - idx];
    try { drop.el.pause(); drop.el.currentTime = 0; } catch (e) {}
    if (this._direct) { keep.el.volume = this.LEVEL; drop.el.volume = 0; }
    else if (this.ctx) {
      const t = this.ctx.currentTime;
      keep.gain.gain.cancelScheduledValues(t); keep.gain.gain.setValueAtTime(1, t);
      drop.gain.gain.cancelScheduledValues(t); drop.gain.gain.setValueAtTime(0, t);
    }
    this._active = idx;
  },
  _finishXf() {
    if (this._xfTO) { clearTimeout(this._xfTO); this._xfTO = null; }
    this._clearVol();
    if (!this._decks) { this._xfBusy = false; return; }
    this._settle(1 - this._xfFrom);
    this._xfBusy = false;
    this._paint();
  },
  _snapXf() {
    if (!this._xfBusy || !this._decks) return;
    const now = this._direct ? Date.now() / 1000 : (this.ctx ? this.ctx.currentTime : 0);
    const u = Math.min(1, Math.max(0, (now - this._xfT0) / (this._xf || 1)));
    if (u >= 0.5) { this._finishXf(); return; }
    if (this._xfTO) { clearTimeout(this._xfTO); this._xfTO = null; }
    this._clearVol();
    this._settle(this._xfFrom);
    this._xfBusy = false;
    this._paint();
  },
  _vis() {
    if (!this.ctx) return;
    if (document.hidden) {
      this._pauseAll();
      if (this.ctx.state === 'running') this._suspend();
      this._clearPoll();
    } else if (this.on && this.started && !this._failed) {
      this._resumePlayback(0.5);
    }
    this._paint();
  },
  stop() {
    this._clearPoll();
    this._clearVol();
    if (this._suspendTO) { clearTimeout(this._suspendTO); this._suspendTO = null; }
    if (this._xfTO) { clearTimeout(this._xfTO); this._xfTO = null; }
    if (this._decks) this._decks.forEach(d => {
      try {
        d.el.pause();
        d.el.onplaying = d.el.onpause = d.el.onerror = d.el.onended = d.el.onloadedmetadata = null;
        d.el.src = ''; d.el.load();
      } catch (e) {}
      [d.node, d.gain].forEach(n => { if (n) { try { n.disconnect(); } catch (e) {} } });
    });
    this._decks = null;
    [this.master, this.sfx].forEach(n => { if (n) { try { n.disconnect(); } catch (e) {} } });
    this.master = this.sfx = null;
    this._xfBusy = false;
    this.started = false;
    this.on = false;
    this._paint();
  },
  _voice(build) {
    if (!this._live() || this._sfxN >= 2 || !this.sfx) return;
    const ctx = this.ctx, t = ctx.currentTime, g = ctx.createGain();
    const src = build(ctx, t, g);
    if (!src) return;
    g.connect(this.sfx);
    this._sfxN++;
    src.onended = () => { this._sfxN--; try { g.disconnect(); } catch (e) {} };
  },
  blip(up) {
    this._voice((ctx, t, g) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(up ? 520 : 640, t);
      o.frequency.exponentialRampToValueAtTime(up ? 640 : 520, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.018, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(g);
      o.start(t); o.stop(t + 0.11);
      return o;
    });
  },
  whoosh(dur) {
    this._voice((ctx, t, g) => {
      if (!this._noiseBuf) {
        const n = ctx.sampleRate;
        this._noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
        const ch = this._noiseBuf.getChannelData(0);
        let s = 22222;
        for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; ch[i] = s / 0x40000000 - 1; }
      }
      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuf; src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 0.6;
      bp.frequency.setValueAtTime(280, t);
      bp.frequency.exponentialRampToValueAtTime(900, t + dur * 0.45);
      bp.frequency.exponentialRampToValueAtTime(320, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.008, t + dur * 0.4);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(g);
      src.start(t); src.stop(t + dur + 0.05);
      return src;
    });
  },
  setZone(id) { this.zone = id; }
};
window.Audio2 = Audio2;