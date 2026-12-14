/* =====================================================================
   Musical Mountain Climb — sound engine (Web Audio, no files needed)
   Every aural question is synthesised here, so the app works offline.
   ===================================================================== */
const Sound = (() => {
  let ctx = null, master = null;
  let live = [];      // oscillators currently scheduled (so Stop works)
  let timers = [];    // setTimeouts for visual cues
  let enabled = true;

  function ac() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.55;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -8; comp.ratio.value = 4;
      master.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function stop() {
    live.forEach(o => { try { o.stop(); } catch (e) {} });
    live = [];
    timers.forEach(clearTimeout);
    timers = [];
  }

  /* One "piano-ish" note. start/dur in seconds from now. */
  function tone(midi, start, dur, o = {}) {
    if (!enabled) return;
    const c = ac();
    const t0 = c.currentTime + 0.05 + start;
    const vol = o.vol == null ? 0.5 : o.vol;
    const g = c.createGain(); g.connect(master);
    const o1 = c.createOscillator(); o1.type = o.wave || 'triangle';
    const o2 = c.createOscillator(); o2.type = 'sine';
    const g2 = c.createGain(); g2.gain.value = 0.18;
    o1.frequency.setValueAtTime(mtof(midi), t0);
    o2.frequency.setValueAtTime(mtof(midi) * 2, t0);
    if (o.glideTo != null) {
      o1.frequency.linearRampToValueAtTime(mtof(o.glideTo), t0 + dur * 0.92);
      o2.frequency.linearRampToValueAtTime(mtof(o.glideTo) * 2, t0 + dur * 0.92);
    }
    o1.connect(g); o2.connect(g2); g2.connect(g);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.setTargetAtTime(vol * (o.sustain == null ? 0.45 : o.sustain), t0 + 0.02, Math.max(0.05, dur * 0.35));
    const end = t0 + Math.max(0.06, dur);
    g.gain.setTargetAtTime(0.0001, end - 0.03, 0.025);
    o1.start(t0); o2.start(t0); o1.stop(end + 0.25); o2.stop(end + 0.25);
    live.push(o1, o2);
  }

  /* Metronome tick / woodblock. */
  function tick(start, accent = false, vol = 0.35) {
    if (!enabled) return;
    const c = ac();
    const t0 = c.currentTime + 0.05 + start;
    const o = c.createOscillator(); o.type = 'square';
    o.frequency.value = accent ? 1650 : 1100;
    const g = c.createGain(); g.connect(master);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = accent ? 1650 : 1100;
    o.connect(f); f.connect(g);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(accent ? vol * 1.4 : vol, t0 + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
    o.start(t0); o.stop(t0 + 0.08);
    live.push(o);
  }

  function later(fn, secs) { timers.push(setTimeout(fn, Math.max(0, secs * 1000 + 50))); }

  /* Play a melody. notes: [{m: midi|null (rest), d: beats, vol, stacc, glide, chord:[midis]}] */
  function seq(notes, bpm = 90, opts = {}) {
    stop();
    const beat = 60 / bpm;
    let t = opts.delay || 0;
    notes.forEach(n => {
      const len = n.d * beat;
      const sounding = n.stacc ? Math.min(len * 0.35, 0.18) : len * (opts.legato ? 1.0 : 0.9);
      const v = n.vol == null ? (opts.vol == null ? 0.5 : opts.vol) : n.vol;
      if (n.m != null) tone(n.m, t, sounding, { vol: v, glideTo: n.glide, wave: opts.wave });
      if (n.chord) n.chord.forEach(m => tone(m, t, sounding, { vol: v * 0.7, wave: opts.wave }));
      if (n.cue) later(n.cue, t);
      t += len;
    });
    return t;
  }

  /* Several independent lines at once: lines = [[notes], [notes]] */
  function parts(lines, bpm = 90, opts = {}) {
    stop();
    const beat = 60 / bpm;
    let longest = 0;
    lines.forEach(line => {
      let t = opts.delay || 0;
      line.forEach(n => {
        const len = n.d * beat;
        const sounding = n.stacc ? Math.min(len * 0.35, 0.18) : len * 0.92;
        if (n.m != null) tone(n.m, t, sounding, { vol: n.vol == null ? 0.42 : n.vol, glideTo: n.glide });
        if (n.chord) n.chord.forEach(m => tone(m, t, sounding, { vol: (n.vol == null ? 0.42 : n.vol) * 0.7 }));
        t += len;
      });
      longest = Math.max(longest, t);
    });
    return longest;
  }

  /* Chords one after another: [{ms:[midis], d}] */
  function chords(list, bpm = 70) {
    stop();
    const beat = 60 / bpm;
    let t = 0;
    list.forEach(ch => {
      const len = ch.d * beat;
      ch.ms.forEach((m, i) => tone(m, t, len * 0.95, { vol: i === 0 ? 0.42 : 0.3 }));
      t += len;
    });
    return t;
  }

  /* A rhythm on one pitch, with a one-bar count-in and a quiet metronome. */
  function rhythm(durs, bpm = 80, o = {}) {
    stop();
    const beat = 60 / bpm;
    const perBar = o.beats || 4;
    let t = 0;
    if (o.countIn !== false) {
      for (let i = 0; i < perBar; i++) {
        tick(t, i === 0, 0.4);
        if (o.onCount) { const k = i + 1; later(() => o.onCount('count', k), t); }
        t += beat;
      }
    }
    const startRhythm = t;
    const total = durs.reduce((a, d) => a + Math.abs(d.d || d), 0);
    if (o.metro !== false) {
      for (let b = 0; b < total; b++) {
        tick(startRhythm + b * beat, b % perBar === 0, o.loudMetro ? 0.35 : 0.12);
        if (o.onCount) { const k = (b % perBar) + 1; later(() => o.onCount('beat', k), startRhythm + b * beat); }
      }
    }
    durs.forEach(x => {
      const d = x.d || x;
      const rest = x.rest;
      if (!rest) tone(o.pitch || 67, t, d * beat * 0.88, { vol: 0.55, sustain: 0.6 });
      t += d * beat;
    });
    return t;
  }

  /* ---------------- The band: music for the concert picture at the end of each level ---------------- */
  let noiseBuf = null;
  function noise() {
    const c = ac();
    if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(); s.buffer = noiseBuf; return s;
  }
  /* A band instrument note. kind: flute | reed | brass | lowbrass | mallet */
  function voice(midi, start, dur, kind, vol = 0.25) {
    if (!enabled) return;
    const c = ac(), t0 = c.currentTime + 0.05 + start, f = mtof(midi);
    const P = { flute: ['sine', 0.06, 5000, 0], reed: ['square', 0.03, f * 3.5, 1], brass: ['sawtooth', 0.05, f * 5, 2], lowbrass: ['sawtooth', 0.05, f * 4, 1], mallet: ['sine', 0.004, 8000, 0] }[kind] || ['triangle', 0.02, 6000, 0];
    const o = c.createOscillator(); o.type = P[0]; o.frequency.value = f;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = P[3];
    const g = c.createGain(); o.connect(lp); lp.connect(g); g.connect(master);
    const end = t0 + Math.max(0.08, dur);
    if (kind === 'brass' || kind === 'lowbrass') { lp.frequency.setValueAtTime(f * 1.2, t0); lp.frequency.linearRampToValueAtTime(Math.min(P[2], 9000), t0 + 0.07); }
    else lp.frequency.value = Math.min(P[2], 9000);
    if ((kind === 'flute' || kind === 'reed') && dur > 0.5) {
      const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.3; lg.gain.value = f * 0.005;
      l.connect(lg); lg.connect(o.frequency); l.start(t0 + 0.2); l.stop(end + 0.2); live.push(l);
    }
    g.gain.setValueAtTime(0.0001, t0);
    if (kind === 'mallet') {
      g.gain.linearRampToValueAtTime(vol * 1.3, t0 + P[1]);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(dur, 0.7) + 0.35);
      o.start(t0); o.stop(t0 + Math.min(dur, 0.7) + 0.4);
    } else {
      g.gain.linearRampToValueAtTime(vol, t0 + P[1]);
      g.gain.setTargetAtTime(vol * 0.8, t0 + P[1], 0.1);
      g.gain.setTargetAtTime(0.0001, end - 0.04, 0.03);
      o.start(t0); o.stop(end + 0.2);
    }
    live.push(o);
  }
  /* Percussion. kind: kick | snare | hat | cymbal | timp (timp needs a midi pitch) */
  function drum(kind, start, vol = 0.5, midi = 46) {
    if (!enabled) return;
    const c = ac(), t0 = c.currentTime + 0.05 + start;
    const g = c.createGain(); g.connect(master); g.gain.setValueAtTime(0.0001, t0);
    if (kind === 'kick' || kind === 'timp') {
      const o = c.createOscillator(); o.type = 'sine';
      const f = kind === 'kick' ? 110 : mtof(midi), dec = kind === 'kick' ? 0.25 : 1.1;
      o.frequency.setValueAtTime(f * (kind === 'kick' ? 1 : 1.03), t0);
      o.frequency.exponentialRampToValueAtTime(kind === 'kick' ? 45 : f, t0 + (kind === 'kick' ? 0.12 : 0.15));
      o.connect(g); g.gain.linearRampToValueAtTime(vol, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
      o.start(t0); o.stop(t0 + dec + 0.05); live.push(o);
      if (kind === 'kick') return;
    }
    const n = noise(), hp = c.createBiquadFilter();
    const spec = { snare: ['highpass', 1300, 0.14, 0.7], hat: ['highpass', 7000, 0.05, 0.3], cymbal: ['highpass', 5000, 1.6, 0.6], timp: ['lowpass', 500, 0.12, 0.25] }[kind];
    hp.type = spec[0]; hp.frequency.value = spec[1];
    const ng = c.createGain(); ng.connect(master); ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.linearRampToValueAtTime(vol * spec[3], t0 + 0.003); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + spec[2]);
    n.connect(hp); hp.connect(ng); n.start(t0); n.stop(t0 + spec[2] + 0.05); live.push(n);
  }

  /* An original march in B flat. Each level adds players; the climber's own
     instrument family plays the tune (fam: flute | reed | brass | mallet | drums | timp).
     Returns the length in seconds. */
  const MEL = [[70, 1], [74, 1], [77, 1.5], [74, .5], [75, 1], [79, 1], [77, 2], [74, 1], [70, 1], [72, 1], [74, 1], [72, 2], [69, 1], [65, 1],
    [70, 1], [74, 1], [77, 1.5], [82, .5], [81, 1], [79, 1], [77, 1], [75, 1], [74, 1], [77, 1], [72, 1], [69, 1], [70, 4]];
  const CH = { Bb: [46, [58, 62, 65]], Eb: [51, [58, 63, 67]], F: [41, [57, 60, 65]], F7: [41, [57, 63, 65]] };
  const HAR = [[0, 4, 'Bb'], [4, 2, 'Eb'], [6, 2, 'Bb'], [8, 2, 'Bb'], [10, 2, 'F'], [12, 2, 'F'], [14, 2, 'F7'], [16, 4, 'Bb'], [20, 4, 'F7'], [24, 2, 'Bb'], [26, 2, 'F7'], [28, 4, 'Bb']];
  function band(level, fam = 'brass') {
    stop();
    const bpm = [0, 96, 100, 108, 112][level] || 100, b = 60 / bpm;
    const mk = ['drums', 'timp'].includes(fam) ? 'brass' : fam;
    const pre = level >= 3 ? 4 : 0;                       // one bar of drums before the tune
    const last = level === 4 ? 6 : 4;                     // the summit holds the last chord longer
    const T = beats => (pre + beats) * b;
    const vM = level === 1 ? 0.32 : 0.28;
    // the tune (and doublings as the band grows)
    let t = 0;
    MEL.forEach(([m, d], i) => {
      const len = i === MEL.length - 1 ? last : d;
      voice(m, T(t), len * b * 0.9, mk, vM);
      if (level >= 3) voice(m - 12, T(t), len * b * 0.9, mk === 'reed' ? 'brass' : 'reed', 0.14);
      if (level === 4) voice(m + 12, T(t), len * b * 0.85, 'flute', 0.08);
      t += d;
    });
    // harmony and bass
    HAR.forEach(([s, d, name], i) => {
      const [root, tri] = CH[name], fin = i === HAR.length - 1, len = fin ? last : d;
      voice(tri[2], T(s), len * b * 0.95, mk === 'flute' ? 'brass' : 'flute', 0.16);           // trio: a held counter-line
      if (level >= 2) for (let k = 0; k < len; k += fin ? len : 2) tri.slice(0, 2).forEach(m => voice(m, T(s + k), (fin ? len : 2) * b * 0.9, 'reed', 0.09));
      if (level === 1) for (let k = 0; k < len; k += fin ? len : 2) voice(root, T(s + k), (fin ? len : 2) * b * 0.85, 'lowbrass', 0.22);
      else for (let k = 0; k < len; k++) { if (fin && k > 0) break; voice(k % 2 ? root + 7 : root, T(s + k), (fin ? len : 1) * b * (fin ? 0.95 : 0.6), 'lowbrass', 0.2); }
      if (level >= 3) voice(root - 12, T(s), (fin ? len : 1) * b * 0.7, 'lowbrass', 0.16);
      if (level === 4 || fam === 'timp') drum('timp', T(s), 0.45, root < 44 ? root + 12 : root);
    });
    // percussion
    const total = 32;
    const kit = fam === 'drums';
    if (level >= 3 || kit) {
      if (pre) for (let k = 0; k < 4; k++) { drum('snare', k * b, 0.25 + k * 0.08); if (k === 3) drum('snare', (k + 0.5) * b, 0.45); }
      for (let k = 0; k < total; k++) {
        if (k % 2 === 0) drum('kick', T(k), 0.6); else drum('snare', T(k), 0.45);
        if (kit) { drum('hat', T(k), 0.35); drum('hat', T(k + 0.5), 0.22); }
      }
    }
    if (level === 4) {
      for (let k = 0; k < 4 / 0.125; k++) drum('timp', k * 0.125 * b, 0.08 + k * 0.012, 46);   // timpani roll into the tune
      drum('cymbal', T(0), 0.7); drum('cymbal', T(16), 0.5); drum('cymbal', T(28), 0.7);
      for (let k = 0; k < last / 0.125; k++) drum('timp', T(28) + k * 0.125 * b, 0.12, 46);
    }
    if (kit) drum('cymbal', T(28), 0.6);
    return T(total - 4 + last) + 0.6;
  }

  return {
    stop, tone, tick, seq, parts, chords, rhythm, later, band,
    unlock: ac,
    setEnabled(v) { enabled = v; if (!v) stop(); },
    get enabled() { return enabled; }
  };
})();
