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

  return {
    stop, tone, tick, seq, parts, chords, rhythm, later,
    unlock: ac,
    setEnabled(v) { enabled = v; if (!v) stop(); },
    get enabled() { return enabled; }
  };
})();
