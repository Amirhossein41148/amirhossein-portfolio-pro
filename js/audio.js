/* =========================================================================
   AUDIO — a generated ambient soundscape; there are no audio files.
   A slow D-based pad progression (18s chords, 72s cycle) over a D1 sub
   drone and filtered air noise, with sparse glass notes whose register
   follows the zone the visitor is in — all synthesized live with the
   Web Audio API. No beat, no pulse, nothing that asks for attention.

   Sound is OFF by default and never autoplays: it starts only from a
   user gesture — the speaker toggle, or, when a saved "on" choice is
   restored, the first valid activation (capture-phase listeners that
   stay armed until the context truly reports 'running'). The choice
   persists in localStorage under 'amirhossein.music'.
   ========================================================================= */

const Audio2 = {
  ctx: null,
  master: null,
  on: false,            // default OFF — only a saved 'on' restores it
  started: false,       // has the graph been built
  _failed: false,       // AudioContext could not be created at all
  _stateWired: false,
  _armed: false,        // unlock listeners currently registered
  _suspendTO: null,
  KEY: 'amirhossein.music',
  timer: null,
  noiseBuf: null,
  _btn: null,

  /* engine state */
  _voices: null,        // live musical voices (pad tones, glass, UI sounds)
  _infra: null,         // continuous sources (sub, air, LFOs)
  _chordIdx: 0,
  _nextChord: 0,
  _nextGlass: 0,
  zone: 'default',

  /* D2-based progression, 18s per chord. Midi note numbers. */
  CHORDS: [
    [38, 45, 52, 57],   // Dsus2    D2  A2  E3  A3
    [35, 42, 45, 52],   // Bm11     B1  F#2 A2  E3
    [31, 38, 42, 49],   // Gmaj7#11 G1  D2  F#2 C#3
    [33, 40, 50, 52]    // Asus4    A1  E2  D3  E3
  ],
  CHORD_LEN: 18,

  /* Glass-note registers per zone (D-major pentatonic, midi). */
  SCALES: {
    about:      [74, 81, 86],          // D5 A5 D6
    skills:     [76, 78, 83],          // E5 F#5 B5
    projects:   [81, 83, 86],          // A5 B5 D6
    experience: [74, 78, 81],          // D5 F#5 A5
    contact:    [74, 76, 81, 86],      // D5 E5 A5 D6
    default:    [74, 76, 78, 81, 83, 86]
  },

  hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); },
  _cap() { return (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 10 : 16; },
  _live() { return !!(this.on && this.ctx && this.ctx.state === 'running'); },

  /* ------------------------------------------------------------------ init */
  init() {
    this._btn = document.getElementById('musicBtn');
    this._voices = new Set();
    this._infra = new Set();

    /* Sound is OFF unless a previous visit explicitly turned it on. */
    try { this.on = localStorage.getItem(this.KEY) === 'on'; }
    catch (e) { this.on = false; }

    /* Unlock listeners exist ONLY for a restored "on": the first valid
       activation starts the engine, and the listeners STAY (capture phase,
       so stopPropagation elsewhere cannot starve them) until the context
       reports 'running' for real — a context born 'suspended' on Android
       must not spend them. */
    this._unlockEvents = ['touchend', 'pointerup', 'click', 'keydown'];
    this._unlockHandler = async () => {
      if (!this.on) return;
      if (!this.started) this._start();
      if (this.ctx && this.ctx.state !== 'running') {
        try { await this.ctx.resume(); } catch (e) { /* not an activation the browser accepts yet — keep listening */ }
      }
      if (this._unlocked()) this._removeUnlock();
      this._paint();
    };
    if (this.on) this._armUnlock();

    if (this._btn) {
      this._btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggle();
      });
    }

    /* Never keep playing into a pocket: suspend in a hidden tab, resume
       on return (also the way back from an iOS 'interrupted' state). */
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) { if (this.ctx.state === 'running') this.ctx.suspend(); }
      else if (this.on && this.ctx.state !== 'running') {
        try { const r = this.ctx.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* keep listening */ }
        this._paint();
      }
    });

    this._paint();
  },

  _armUnlock() {
    if (this._armed || !this._unlockEvents) return;
    this._armed = true;
    this._unlockEvents.forEach(ev => {
      addEventListener(ev, this._unlockHandler, { capture: true, passive: true });
    });
  },

  /* "Unlocked" is not a flag we set — it is the context's real state. */
  _unlocked() { return !!(this.ctx && this.ctx.state === 'running'); },

  _removeUnlock() {
    if (!this._armed) return;
    this._armed = false;
    this._unlockEvents.forEach(ev => {
      removeEventListener(ev, this._unlockHandler, { capture: true, passive: true });
    });
  },

  toggle() {
    if (this._failed) return false;
    this.on = !this.on;
    try { localStorage.setItem(this.KEY, this.on ? 'on' : 'off'); }
    catch (e) { /* storage unavailable — the toggle still works for this visit */ }

    if (this.on) {
      /* Synchronous inside the toggle click = a valid activation, so the
         engine may start right here; resume() follows immediately. */
      if (!this.started) this._start();
      if (this._failed) { this.on = false; this._paint(); return false; }
      if (this._suspendTO) { clearTimeout(this._suspendTO); this._suspendTO = null; }
      if (this.ctx) {
        try { const r = this.ctx.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* statechange will paint */ }
        if (this.master) {
          this.master.gain.cancelScheduledValues(this.ctx.currentTime);
          this.master.gain.setTargetAtTime(0.15, this.ctx.currentTime, 1.0);   // ~3s fade in
        }
      }
      if (!this._unlocked()) this._armUnlock();
    } else if (this.ctx && this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.4);      // ~1.2s fade out
      if (this._suspendTO) clearTimeout(this._suspendTO);
      this._suspendTO = setTimeout(() => {
        this._suspendTO = null;
        if (!this.on && this.ctx) this.ctx.suspend();   // silent context: stop burning battery
      }, 1500);
    }
    this._paint();
    return this.on;
  },

  _paint() {
    if (!this._btn) return;
    const running = this._unlocked();
    this._btn.classList.toggle('on', this.on);
    this._btn.classList.toggle('waiting', this.on && !running);
    this._btn.setAttribute('aria-pressed', this.on ? 'true' : 'false');
    this._btn.setAttribute('aria-label', this.on ? 'Sound on' : 'Sound off');
    if (this._failed) this._btn.setAttribute('aria-disabled', 'true');
  },

  _disable() {
    this._failed = true;
    if (this._btn) this._btn.setAttribute('aria-disabled', 'true');
  },

  /* ---------------------------------------------------------------- engine */
  _start() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this._disable(); return; }

    try {
      if (!this.ctx) this.ctx = new AC({ latencyHint: 'playback' });
    } catch (e) {
      this._disable();
      return;
    }
    if (this.started) return;
    const ctx = this.ctx;

    /* master chain: gain (0.15 working level) -> 9kHz lowpass -> gentle
       compressor -> out */
    this.master = ctx.createGain();
    this.master.gain.value = 0.0001;
    const masterLP = ctx.createBiquadFilter();
    masterLP.type = 'lowpass'; masterLP.frequency.value = 9000;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 2.5;
    comp.attack.value = 0.01;
    comp.release.value = 0.25;
    this.master.connect(masterLP);
    masterLP.connect(comp);
    comp.connect(ctx.destination);
    this._chain = [this.master, masterLP, comp];

    this.noiseBuf = this._noise(2);

    /* reverb: generated stereo impulse, 4.5s, darkened by a one-pole
       lowpass inside the fill loop; wet 0.40 */
    this.verbSend = ctx.createGain(); this.verbSend.gain.value = 1;
    try {
      const conv = ctx.createConvolver();
      conv.buffer = this._reverbIR(4.5);
      const wet = ctx.createGain(); wet.gain.value = 0.40;
      this.verbSend.connect(conv);
      conv.connect(wet);
      wet.connect(this.master);
      this._verbNodes = [conv, wet];
    } catch (e) {
      this.verbSend.connect(this.master);       // no convolver: run dry
      this._verbNodes = [];
    }

    /* ping-pong delay: L 0.43s / R 0.61s, feedback 0.33, darkened taps */
    this.delayIn = ctx.createGain(); this.delayIn.gain.value = 1;
    const dL = ctx.createDelay(1); dL.delayTime.value = 0.43;
    const dR = ctx.createDelay(1); dR.delayTime.value = 0.61;
    const fbL = ctx.createGain(); fbL.gain.value = 0.33;
    const fbR = ctx.createGain(); fbR.gain.value = 0.33;
    const dLP = ctx.createBiquadFilter();
    dLP.type = 'lowpass'; dLP.frequency.value = 2200;
    this.delayIn.connect(dL);
    dL.connect(fbL); fbL.connect(dR);
    dR.connect(fbR); fbR.connect(dL);
    dL.connect(dLP); dR.connect(dLP);
    dLP.connect(this.master);
    dLP.connect(this.verbSend);
    this._delayNodes = [dL, dR, fbL, fbR, dLP];

    /* pad bus through a slowly breathing lowpass (0.03Hz, 500–1400Hz) */
    this.padBus = ctx.createGain(); this.padBus.gain.value = 1;
    this.padLP = ctx.createBiquadFilter();
    this.padLP.type = 'lowpass'; this.padLP.frequency.value = 950; this.padLP.Q.value = 0.4;
    this.padBus.connect(this.padLP);
    this.padLP.connect(this.master);
    const padLfo = ctx.createOscillator();
    padLfo.frequency.value = 0.03;
    const padLfoGain = ctx.createGain(); padLfoGain.gain.value = 450;
    padLfo.connect(padLfoGain);
    padLfoGain.connect(this.padLP.frequency);
    padLfo.start();
    this._infra.add({ srcs: [padLfo], nodes: [padLfoGain] });

    /* sub drone: D1 sine, always under the progression */
    const sub = ctx.createOscillator();
    sub.type = 'sine'; sub.frequency.value = this.hz(26);
    const subGain = ctx.createGain(); subGain.gain.value = 0.05;
    sub.connect(subGain); subGain.connect(this.master);
    sub.start();
    this._infra.add({ srcs: [sub], nodes: [subGain] });

    /* air: looped noise through a 1.2kHz bandpass, breathing at 0.05Hz */
    const air = ctx.createBufferSource();
    air.buffer = this.noiseBuf; air.loop = true;
    const airBP = ctx.createBiquadFilter();
    airBP.type = 'bandpass'; airBP.frequency.value = 1200; airBP.Q.value = 0.4;
    const airGain = ctx.createGain(); airGain.gain.value = 0.004;
    air.connect(airBP); airBP.connect(airGain); airGain.connect(this.master);
    const airLfo = ctx.createOscillator();
    airLfo.frequency.value = 0.05;
    const airLfoGain = ctx.createGain(); airLfoGain.gain.value = 0.002;
    airLfo.connect(airLfoGain);
    airLfoGain.connect(airGain.gain);
    air.start(); airLfo.start();
    this._infra.add({ srcs: [air, airLfo], nodes: [airBP, airGain, airLfoGain] });

    /* scheduler: 250ms interval, 2s look-ahead on the audio clock */
    this._chordIdx = 0;
    this._nextChord = ctx.currentTime + 0.1;
    this._nextGlass = ctx.currentTime + 3 + Math.random() * 5;
    this.timer = setInterval(() => this._tick(), 250);
    this.started = true;

    if (!this._stateWired) {
      this._stateWired = true;
      ctx.addEventListener('statechange', () => {
        if (this._unlocked()) this._removeUnlock();
        this._paint();
      });
    }

    this.master.gain.setTargetAtTime(0.15, ctx.currentTime, 1.0);
    if (ctx.state === 'suspended') {
      try { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* gesture handler will retry */ }
    }
  },

  /* Full teardown: timer cleared, every source stopped and disconnected. */
  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this._suspendTO) { clearTimeout(this._suspendTO); this._suspendTO = null; }
    const kill = (set) => {
      if (!set) return;
      set.forEach(v => {
        v.srcs.forEach(s => { try { s.stop(); } catch (e) { /* already stopped */ } });
        v.nodes.forEach(n => { try { n.disconnect(); } catch (e) { /* already gone */ } });
      });
      set.clear();
    };
    kill(this._voices);
    kill(this._infra);
    [this.padBus, this.padLP, this.verbSend, this.delayIn,
     ...(this._chain || []), ...(this._verbNodes || []), ...(this._delayNodes || [])]
      .forEach(n => { if (n) { try { n.disconnect(); } catch (e) { /* already gone */ } } });
    this.started = false;
    this._paint();
  },

  _noise(sec) {
    const n = Math.floor(this.ctx.sampleRate * sec);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  },

  _reverbIR(sec) {
    const sr = this.ctx.sampleRate;
    const n = Math.floor(sr * sec);
    const buf = this.ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const white = Math.random() * 2 - 1;
        lp += 0.18 * (white - lp);                    // one-pole lowpass: dark tail
        d[i] = lp * Math.exp(-3.2 * (i / n)) * 1.4;   // exponential decay, gain-compensated
      }
    }
    return buf;
  },

  /* ------------------------------------------------------------- scheduler */
  _tick() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const ahead = now + 2;
    /* After a long suspend the audio clock froze while the timeline did
       not drift with it — resync instead of bursting catch-up chords. */
    if (this._nextChord < now - 1) this._nextChord = now + 0.05;
    if (this._nextGlass < now - 1) this._nextGlass = now + 0.5;
    while (this._nextChord < ahead) {
      this._chord(this.CHORDS[this._chordIdx], this._nextChord);
      this._chordIdx = (this._chordIdx + 1) % this.CHORDS.length;
      this._nextChord += this.CHORD_LEN;
    }
    while (this._nextGlass < ahead) {
      const t = Math.max(this._nextGlass, now + 0.03);
      this._glass(t);
      this._nextGlass = t + 6 + Math.random() * 8;
    }
  },

  _track(voice) {
    this._voices.add(voice);
    let ended = 0;
    voice.srcs.forEach(s => {
      s.onended = () => {
        if (++ended < voice.srcs.length) return;
        voice.nodes.forEach(n => { try { n.disconnect(); } catch (e) { /* already gone */ } });
        this._voices.delete(voice);
      };
    });
  },

  /* One pad tone: sine + triangle detuned ±4 cents, 5s attack, sustain to
     the chord boundary, 6s release — consecutive chords overlap into the
     crossfade. */
  _chord(tones, T) {
    tones.forEach((m, i) => {
      if (this._voices.size >= this._cap()) return;
      const ctx = this.ctx;
      const g = ctx.createGain();
      const pan = ctx.createStereoPanner();
      pan.pan.value = tones.length > 1 ? -0.4 + (i / (tones.length - 1)) * 0.8 : 0;
      const oS = ctx.createOscillator();
      oS.type = 'sine'; oS.frequency.value = this.hz(m); oS.detune.value = -4;
      const oT = ctx.createOscillator();
      oT.type = 'triangle'; oT.frequency.value = this.hz(m); oT.detune.value = 4;
      const gT = ctx.createGain(); gT.gain.value = 0.5;
      oS.connect(g);
      oT.connect(gT); gT.connect(g);
      g.connect(pan); pan.connect(this.padBus);
      const peak = 0.12;
      g.gain.setValueAtTime(0.0001, T);
      g.gain.linearRampToValueAtTime(peak, T + 5);
      g.gain.setValueAtTime(peak, T + this.CHORD_LEN);
      g.gain.linearRampToValueAtTime(0.0001, T + this.CHORD_LEN + 6);
      oS.start(T); oT.start(T);
      oS.stop(T + this.CHORD_LEN + 6.2); oT.stop(T + this.CHORD_LEN + 6.2);
      this._track({ srcs: [oS, oT], nodes: [g, pan, gT] });
    });
  },

  /* A single glass note: sine fundamental + a 2.01 partial, 3.5s decay,
     random pan, sent to the ping-pong delay and the reverb. */
  _glass(t) {
    if (this._voices.size >= this._cap()) return;
    const ctx = this.ctx;
    const scale = this.SCALES[this.zone] || this.SCALES.default;
    const f = this.hz(scale[Math.floor(Math.random() * scale.length)]);
    const vel = 0.015 + Math.random() * 0.025;
    const o = ctx.createOscillator();
    o.type = 'sine'; o.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = 'sine'; o2.frequency.value = f * 2.01;
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    const g = ctx.createGain();
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.4 - 0.7;
    o.connect(g);
    o2.connect(g2); g2.connect(g);
    g.connect(pan);
    pan.connect(this.master);
    if (this.delayIn) pan.connect(this.delayIn);
    if (this.verbSend) pan.connect(this.verbSend);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
    o.start(t); o2.start(t);
    o.stop(t + 3.6); o2.stop(t + 3.6);
    this._track({ srcs: [o, o2], nodes: [g, pan, g2] });
  },

  /* ------------------------------------------------------------ UI sounds */
  /* Soft sine blip for the lightbox: 660 -> 520Hz, reversed on close. */
  blip(up) {
    if (!this._live()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(up ? 660 : 520, t);
    o.frequency.exponentialRampToValueAtTime(up ? 520 : 660, t + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.03, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + 0.13);
    this._track({ srcs: [o], nodes: [g] });
  },

  /* Flight whoosh: bandpass noise sweeping 280 -> 1600 -> 350Hz across
     the flight's duration, barely-there peak. Called by World.flyTo. */
  whoosh(dur) {
    if (!this._live()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(280, t);
    bp.frequency.exponentialRampToValueAtTime(1600, t + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(350, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.018, t + dur * 0.4);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(this.master);
    if (this.verbSend) g.connect(this.verbSend);
    src.start(t); src.stop(t + dur + 0.05);
    this._track({ srcs: [src], nodes: [bp, g] });
  },

  /* World.flyTo reports the destination here; the glass register follows. */
  setZone(id) {
    this.zone = this.SCALES[id] ? id : 'default';
  }
};

window.Audio2 = Audio2;
