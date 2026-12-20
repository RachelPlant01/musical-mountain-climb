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
    if (!preloaded) { preloaded = true; setTimeout(() => { load('acoustic_grand_piano'); load('woodblock'); setTimeout(() => ['trumpet', 'tuba', 'flute', 'clarinet', 'glockenspiel', 'french_horn', 'timpani'].forEach(load), 2500); }, 0); }
    return ctx;
  }
  let preloaded = false;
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
    if (o.glideTo == null && !o.wave && Number.isInteger(midi) && dur < 8 && bufs.acoustic_grand_piano
      && sample('acoustic_grand_piano', midi, start, dur, (o.vol == null ? 0.5 : o.vol) * 2.7, { release: 0.12 })) return;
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
    if (bufs.woodblock && sample('woodblock', accent ? 79 : 72, start, 0.15, vol * 0.9, { release: 0.05 })) return;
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

  /* ---- Real instrument recordings (FluidR3 sound font, CC BY 3.0 – see audio/CREDITS.txt).
     A few notes per instrument; the notes in between are made by retuning the nearest recording.
     Loaded only when needed; if they can't load, the built-in synth sounds are used instead. ---- */
  const SAMPLE_NOTES = {"acoustic_grand_piano": [34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97], "alto_sax": [52, 55, 58, 61, 64, 67, 70, 73, 76, 79], "clarinet": [49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82], "flute": [61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97], "french_horn": [46, 49, 52, 55, 58, 61, 64, 67, 70], "glockenspiel": [61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91, 94, 97, 100], "tenor_sax": [46, 49, 52, 55, 58, 61, 64, 67, 70, 73], "timpani": [36, 39, 42, 45, 48, 51, 54, 57], "trombone": [40, 43, 46, 49, 52, 55, 58, 61, 64], "trumpet": [52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82, 85, 88], "tuba": [31, 34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 64], "woodblock": [72, 79]};
  const bufs = {}, loading = {};
  function load(inst) {
    if (!SAMPLE_NOTES[inst]) return Promise.resolve(false);
    if (loading[inst]) return loading[inst];
    const c = ac();
    loading[inst] = Promise.all(SAMPLE_NOTES[inst].map(m => fetch(`audio/${inst}/${m}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(a => new Promise((ok, no) => c.decodeAudioData(a, ok, no))).then(b => [m, b])))
      .then(list => { bufs[inst] = list; return true; })
      .catch(() => { delete loading[inst]; return false; });
    return loading[inst];
  }
  // wait (up to "wait" seconds) for some instruments to load; resolves true if they all did
  function ready(insts, wait = 6) {
    return Promise.race([Promise.all(insts.map(load)).then(r => r.every(Boolean)), new Promise(ok => setTimeout(() => ok(false), wait * 1000))]);
  }
  const hasSample = inst => !!bufs[inst];
  // play a recorded note; returns false if that instrument isn't loaded (so the caller can use a synth sound)
  function sample(inst, midi, start, dur, vol = 0.5, o = {}) {
    if (!enabled) return true;
    const list = bufs[inst]; if (!list) return false;
    const c = ac(), t0 = c.currentTime + 0.05 + start;
    let best = list[0]; list.forEach(x => { if (Math.abs(x[0] - midi) < Math.abs(best[0] - midi)) best = x; });
    const src = c.createBufferSource(); src.buffer = best[1]; src.playbackRate.value = Math.pow(2, (midi - best[0]) / 12);
    const g = c.createGain(); src.connect(g); g.connect(master);
    const rel = o.release == null ? 0.08 : o.release, end = t0 + Math.max(0.06, dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + (o.attack || 0.012));
    g.gain.setValueAtTime(vol, Math.max(t0 + 0.02, end - rel)); g.gain.linearRampToValueAtTime(0.0001, end + rel);
    src.start(t0); src.stop(end + rel + 0.05); live.push(src);
    return true;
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
        if (n.m != null && !(opts.inst && sample(opts.inst, n.m, t, sounding, (n.vol == null ? 0.42 : n.vol) * (opts.instVol || 1.6)))) tone(n.m, t, sounding, { vol: n.vol == null ? 0.42 : n.vol, glideTo: n.glide });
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
  const VOICE_SAMPLE = { flute: 'flute', reed: 'clarinet', brass: 'trumpet', lowbrass: 'tuba', mallet: 'glockenspiel' };
  const VOICE_GAIN = { flute: 1.9, reed: 1.9, brass: 1.9, lowbrass: 1.9, mallet: 2 };
  function voice(midi, start, dur, kind, vol = 0.25) {
    if (!enabled) return;
    if (VOICE_SAMPLE[kind] && sample(VOICE_SAMPLE[kind], midi, start, kind === 'mallet' ? Math.max(dur, 0.6) : dur, vol * VOICE_GAIN[kind], { release: kind === 'mallet' ? 0.5 : 0.07 })) return;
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
    if (kind === 'timp' && sample('timpani', midi, start, 1.2, vol * 1.6, { release: 0.4 })) return;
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

  /* An original Austrian-style oom-pah polka in B flat (2/4). Each level adds players:
     Trio = tune + tuba "oom" + horn "pah"; Junior Band = tune in thirds, fuller chords;
     Senior Band = drums (bass drum oom, snare/cymbal pah), tune doubled lower;
     Full Wind Band = high flute + glockenspiel, timpani, cymbals, big ending.
     The climber's instrument family plays the tune (fam: flute | reed | brass | mallet | drums | timp).
     Returns the length in seconds. */
  const MEL = [
    [77, .5], [74, .5], [77, .5], [82, .5], [81, .5], [79, .5], [77, 1], [75, .5], [72, .5], [75, .5], [79, .5], [77, .5], [75, .5], [74, 1],
    [72, .5], [74, .5], [75, .5], [77, .5], [79, .5], [77, .5], [75, .5], [72, .5], [74, .5], [72, .5], [70, .5], [69, .5], [70, 1], [null, 1],
    [82, .5], [81, .5], [82, .5], [77, .5], [79, .5], [81, .5], [82, 1], [81, .5], [79, .5], [81, .5], [77, .5], [75, .5], [77, .5], [79, 1],
    [77, .5], [74, .5], [77, .5], [82, .5], [81, .5], [79, .5], [77, .5], [75, .5], [74, .5], [77, .5], [72, .5], [69, .5], [70, .5], [65, .5], [70, 1]];
  const CH = { Bb: [46, [58, 62, 65]], Eb: [39, [58, 63, 67]], F: [41, [57, 60, 65]], F7: [41, [57, 63, 65]], Cm: [48, [55, 60, 63]] };
  const BARS = ['Bb', 'F7', 'Eb', 'Bb', 'F7', 'F7', 'F7', 'Bb', 'Bb', 'Eb', 'F', 'Cm', 'Bb', 'F7', 'F7', 'Bb'];
  const SCALE = []; for (let o = 3; o < 8; o++) [10, 0, 2, 3, 5, 7, 9].forEach(pc => SCALE.push(o * 12 + pc)); SCALE.sort((x, y) => x - y);
  const third = m => { const i = SCALE.indexOf(m); return i >= 2 ? SCALE[i - 2] : m - 4; };   // a third below, in B flat major
  const bandBpm = level => [0, 112, 116, 120, 126][level] || 116;
  function band(level, fam = 'brass') {
    stop();
    const bpm = bandBpm(level), b = 60 / bpm;
    const mk = ['drums', 'timp'].includes(fam) ? 'brass' : fam, kit = fam === 'drums';
    const pre = level >= 3 ? 2 : 0;                       // a one-bar lead-in for the big bands
    const hold = level === 4 ? 3 : level === 3 ? 1.5 : 1;  // the final chord rings on longer as the band grows
    const T = beats => (pre + beats) * b, END = 31;        // the last note lands on beat 31
    // the tune, plus a second voice in thirds and doublings as the band grows
    let t = 0;
    MEL.forEach(([m, d]) => {
      if (m != null) {
        const fin = t === END, len = (fin ? d + hold : d) * b * (fin ? 0.95 : d < 1 ? 0.7 : 0.8);
        voice(m, T(t), len, mk, level === 1 ? 0.3 : 0.26);
        if (level >= 2) voice(third(m), T(t), len, mk === 'reed' ? 'brass' : 'reed', 0.15);
        if (level >= 3) voice(m - 12, T(t), len, 'reed', 0.12);
        if (level === 4) { voice(m + 12, T(t), len, 'flute', 0.08); voice(m + 12, T(t), len, 'mallet', 0.07); }
      }
      t += d;
    });
    // oom (bass on the beat) and pah (short chords off the beat)
    BARS.forEach((name, bar) => {
      const [root, tri] = CH[name], s = bar * 2, last = bar === BARS.length - 1;
      const fifth = root - 5 >= 38 ? root - 5 : root + 7;
      [0, 1].forEach(k => {
        if (last && k === 1) return;
        const oom = k === 0 ? root : fifth;
        voice(oom, T(s + k), b * 0.4, 'lowbrass', 0.26);
        if (level >= 3) voice(oom - 12, T(s + k), b * 0.4, 'lowbrass', 0.14);
        if (level === 4 || fam === 'timp') { if (k === 0) drum('timp', T(s), 0.4, root < 44 ? root + 12 : root); }
        const pah = level === 1 ? [tri[1]] : level === 2 ? tri : tri.concat(tri[0] + 12);
        pah.forEach(m => voice(m, T(s + k + 0.5), b * 0.22, 'brass', level === 1 ? 0.16 : 0.09));
        if (level >= 3 || kit) { drum('kick', T(s + k), 0.55); drum('snare', T(s + k + 0.5), 0.3); drum('hat', T(s + k + 0.5), 0.35); }
      });
    });
    // the ending: "pa - pa - PAM!" chord from the whole band
    const [r0, t0] = CH.Bb, endLen = (1 + hold) * b;
    voice(r0, T(END), endLen, 'lowbrass', 0.28); if (level >= 2) t0.forEach(m => voice(m, T(END), endLen, 'brass', 0.1));
    if (level >= 3 || kit) { drum('kick', T(END), 0.7); drum('cymbal', T(END), 0.6); }
    // lead-in and cymbals for the bigger bands
    if (level === 3) { drum('snare', 0, 0.3); drum('snare', 0.5 * b, 0.35); drum('snare', 1 * b, 0.4); drum('snare', 1.5 * b, 0.5); }
    if (level === 4) {
      for (let k = 0; k < 2 / 0.125; k++) drum('timp', k * 0.125 * b, 0.08 + k * 0.02, 46);   // timpani roll into the tune
      drum('cymbal', T(0), 0.7); drum('cymbal', T(16), 0.55);
      for (let k = 0; k < (1 + hold) / 0.125; k++) drum('timp', T(END) + k * 0.125 * b, 0.12, 46);
    }
    return T(END + 1 + hold) + 0.6;
  }

  /* The first 8 bars of the polka with only some parts playing (for "What's my part?").
     parts: any of 'tune', 'oom' (bass on the beat), 'pah' (chords off the beat), 'beat' (drums).
     Returns the length in seconds. */
  function bandParts(parts, o = {}) {
    stop();
    const has = k => parts.includes(k), bpm = o.bpm || 112, b = 60 / bpm, beats = o.beats || 16;
    let t = 0;
    MEL.forEach(([m, d]) => { if (t < beats && m != null && has('tune')) voice(m, t * b, d * b * (d < 1 ? 0.7 : 0.8), o.tuneKind || 'brass', 0.3); t += d; });
    BARS.slice(0, beats / 2).forEach((name, bar) => {
      const [root, tri] = CH[name], s0 = bar * 2, fifth = root - 5 >= 38 ? root - 5 : root + 7;
      [0, 1].forEach(k => {
        if (has('oom')) voice(k ? fifth : root, (s0 + k) * b, b * 0.4, 'lowbrass', 0.3);
        if (has('pah')) tri.forEach(m => voice(m, (s0 + k + 0.5) * b, b * 0.22, 'brass', 0.13));
        if (has('beat')) { drum('kick', (s0 + k) * b, 0.6); drum('snare', (s0 + k + 0.5) * b, 0.35); drum('hat', (s0 + k + 0.5) * b, 0.35); }
      });
    });
    return beats * b + 0.5;
  }
  /* Two long notes together for tuning: a steady reference and a second note "cents" out of tune. */
  function tuning(midi, cents) {
    stop();
    const w = { vol: 0.32, sustain: 0.9, wave: 'sawtooth' };
    tone(midi, 0, 1.3, w);                       // first player alone
    tone(midi + cents / 100, 1.6, 1.3, w);       // second player alone
    tone(midi, 3.3, 3.4, w); tone(midi + cents / 100, 3.3, 3.4, w);   // both together: listen for the wobble
    return 6.9;
  }
  /* A rhythm in any metre: durs in crotchets; beatUnits = crotchets per beat (1.5 for 6/8). */
  function meterRhythm(durs, o = {}) {
    stop();
    const bu = o.beatUnits || 1, per = o.beatsPerBar || 4, unit = 60 / (o.bpm || 70) / bu;   // seconds per crotchet
    let t = 0;
    for (let i = 0; i < per; i++) { tick(t, i === 0, 0.4); t += unit * bu; }
    const start = t, total = durs.reduce((a, x) => a + (x.d || x), 0);
    for (let k = 0; k * bu < total - 1e-6; k++) tick(start + k * bu * unit, k % per === 0, o.loudMetro ? 0.35 : 0.12);
    durs.forEach(x => { const d = x.d || x; if (!x.rest) tone(o.pitch || 67, t, d * unit * 0.85, { vol: 0.55, sustain: 0.6 }); t += d * unit; });
    return t;
  }

  return {
    stop, tone, tick, seq, parts, chords, rhythm, later, band, bandBpm, bandParts, tuning, meterRhythm, voice, drum, load, ready, sample, hasSample,
    unlock: ac,
    setEnabled(v) { enabled = v; if (!v) stop(); },
    get enabled() { return enabled; }
  };
})();
