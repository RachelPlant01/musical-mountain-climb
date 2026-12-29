/* =====================================================================
   Musical Mountain Climb — side trails and logbook extras
   Everything here comes from the paper "Pupil Practice & Progress Logbook":
   • Composer's Camp (composition skills, every level) + manuscript printing
   • Draw a clef and the Listening corner (Level 1)
   • Performance diary, teacher "Level passed" stamps, printable logbook
   • Instrument care & band kit (tailored to the pupil's instrument) and the
     "Pack for the concert" game
   • The 5-5-10 practice timer (drone + metronome)
   Side trails never block a checkpoint: they open with their level.
   The app passes in what this file needs through Trails.init(api).
   ===================================================================== */
const Trails = (() => {
  let A = null;                      // the app's helpers (S, save, earn, modal, go …)
  const N = Notation;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = s => document.querySelector(s);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const niceDate = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${+d}/${+m}/${y}`; };
  let cleanup = [];                  // timers etc. to stop when the pupil leaves a screen
  function leave() { cleanup.forEach(f => { try { f(); } catch (e) {} }); cleanup = []; }

  /* ---------------- the side trails ---------------- */
  const TRAILS = [
    { id: 'l1-clef', level: 1, title: 'Draw clefs, notes and rests', kind: 'theory', gear: { e: '✏️', n: 'Pencil case' }, desc: 'Trace, then draw a clef, crotchets, minims and rests – and learn which way the stems go.', book: 'Theory: I can draw a treble or bass clef, and crotchets, minims and rests with stems the right way', href: '#trail/l1-clef' },
    { id: 'l1-call', level: 1, title: 'Call and response: 3 notes', kind: 'aural', gear: { e: '🐚', n: 'Echo shell' }, desc: 'Hear a call on your first three notes – then play it back. The app listens and checks your notes!', book: 'Aural: I can sing (or play) back a short pattern', href: '#trail/l1-call' },
    { id: 'l2-speed', level: 2, title: 'Name 30 notes in a minute', kind: 'theory', gear: { e: '⚡', n: 'Lightning badge' }, desc: 'How fast can you read? Name 30 notes in 60 seconds to earn the Lightning badge.', book: 'Theory: I can name the notes I play quickly and accurately', href: '#trail/l2-speed' },
    { id: 'l2-call', level: 2, title: 'Call and response: 5 notes', kind: 'aural', gear: { e: '🦜', n: 'Parrot pal' }, desc: 'Longer calls on your first five notes – play them back by ear.', book: 'Aural: play back a short pattern by ear', href: '#trail/l2-call' },
    { id: 'l3-speed', level: 3, title: 'Note names in a minute', kind: 'theory', gear: { e: '🏅', n: 'Speed-reading medal' }, desc: 'Name as many notes as you can in 60 seconds: 10 is okay, 20 is good, 30 is brilliant!', book: 'Theory: I can name the notes I play quickly and accurately', href: '#trail/l3-speed' },
    { id: 'l3-call', level: 3, title: 'Call and response: 6 notes', kind: 'aural', gear: { e: '📯', n: 'Alpine horn' }, desc: 'Calls on six notes – listen, then play them straight back.', book: 'Aural: play back a melodic pattern by ear', href: '#trail/l3-call' },
    { id: 'l4-call', level: 4, title: 'Call and response: the octave', kind: 'aural', gear: { e: '🔔', n: 'Summit bell' }, desc: 'Calls using the whole octave of your first scale – the ultimate echo challenge.', book: 'Aural: play back a melodic pattern by ear', href: '#trail/l4-call' },
    { id: 'l1-listen', level: 1, title: 'Listening corner', kind: 'aural', gear: { e: '🎧', n: 'Headphones' }, desc: 'Listen to an expert on your instrument and write what you noticed.', book: 'Aural: I have listened to a short piece played by an expert on my instrument', href: '#trail/l1-listen' },
    { id: 'l1-compose', level: 1, title: 'Composer’s Camp: three-note riff', kind: 'compose', gear: { e: '📒', n: 'Composer’s notebook' }, desc: 'Compose a 4-bar riff on your first three notes, then play it on your instrument.', book: 'Composition: I can compose a short rhythm riff using three notes', href: '#compose/l1' },
    { id: 'l2-compose', level: 2, title: 'Composer’s Camp: five-note tune', kind: 'compose', gear: { e: '📜', n: 'Song scroll' }, desc: 'Compose a 4-bar tune using your first five notes.', book: 'Composition: I can compose a short piece using five notes', href: '#compose/l2' },
    { id: 'l3-compose', level: 3, title: 'Composer’s Camp: 8-bar melody', kind: 'compose', gear: { e: '🖋️', n: 'Fountain pen' }, desc: 'An 8-bar melody on 6 notes in 3/4 or 4/4, with p, f and a repeat sign.', book: 'Composition: 8-bar melody using 6 notes in 3/4 or 4/4 with dynamics and a repeat sign', href: '#compose/l3' },
    { id: 'l4-compose', level: 4, title: 'Composer’s Camp: melody & bass line', kind: 'compose', gear: { e: '🎖️', n: 'Composer’s medal' }, desc: 'A 16-bar melody (major or minor) with a bass line to play with a partner.', book: 'Composition: 16-bar melody with expressive dynamics, plus a bass line for a partner', href: '#compose/l4' }
  ];
  const trailDone = id => !!(A.S.trails[id] && A.S.trails[id].done);
  function complete(id, coins, html) {
    const S = A.S;
    const first = !trailDone(id);
    S.trails[id] = Object.assign(S.trails[id] || {}, { done: true, date: S.trails[id] && S.trails[id].date || today() });
    if (first) A.earn(coins);
    A.save();
    const t = TRAILS.find(x => x.id === id);
    A.celebrate();
    A.modal(`${t ? `<div class="gear-pop">${t.gear.e}</div><h2>Side trail complete!</h2><p>You have earned the <b>${esc(t.gear.n)}</b>.</p>` : ''}${html || ''}${first ? `<p class="coin-win">+${coins} 🪙 coins</p>` : ''}`,
      [{ label: 'Back to the mountain', primary: true, run: () => A.go('#map') }, { label: 'Stay here' }]);
  }
  // For the map and kit bag: this level's side trails (custom ones here + listening ones from content.js)
  function list(n) {
    const L = A.LEVELS.find(x => x.n === n);
    const fromContent = (L.extras || []).map(s => ({ id: s.id, abrsm: s.abrsm, title: s.title, kind: s.kind, gear: s.gear, desc: s.desc, href: '#stage/' + s.id, done: A.mastered(s.id), date: A.S.stages[s.id] && A.S.stages[s.id].date }));
    const mine = TRAILS.filter(t => t.level === n).map(t => Object.assign({}, t, { done: trailDone(t.id), date: A.S.trails[t.id] && A.S.trails[t.id].date }));
    // composition first, then theory, then listening
    const order = { compose: 0, theory: 1, mixed: 1, aural: 2 };
    return mine.concat(fromContent).sort((a, b) => order[a.kind] - order[b.kind]);
  }

  /* =================================================================
     COMPOSER'S CAMP
     ================================================================= */
  const CSPEC = {
    l1: { n: 1, bars: 4, perLine: 4, pitches: 3, inst: true, times: [[4, 4]], durs: [4, 2, 1], rests: [2, 1], intro: 'Compose a <b>4-bar riff</b> in 4/4 using <b>your first three notes</b> and semibreves, minims and crotchets. Try to finish on your first note so it sounds finished!' },
    l2: { n: 2, bars: 4, perLine: 4, pitches: 5, inst: true, times: [[4, 4]], durs: [4, 2, 1, 1.5, 0.5], rests: [2, 1], intro: 'Compose a <b>4-bar tune</b> in 4/4 using your <b>first five notes</b>. Try to finish on your first note (the home note) so it sounds finished.' },
    l3: { n: 3, bars: 8, perLine: 4, pitches: 6, inst: true, times: [[4, 4], [3, 4]], durs: [3, 2, 1, 1.5, 0.5], rests: [2, 1], dyn: true, repeat: true, intro: 'Compose an <b>8-bar melody</b> using <b>your first 6 notes</b> in <b>3/4 or 4/4</b>. Add dynamics (<i>p</i> and <i>f</i>) and finish with a <b>repeat sign</b>.' },
    l4: { n: 4, bars: 16, perLine: 4, pitches: 8, times: [[4, 4], [3, 4]], durs: [4, 3, 2, 1, 1.5, 0.5], rests: [2, 1], dyn: true, modes: true, bass: true, intro: 'Compose a <b>16-bar melody</b> in a <b>major or minor</b> key using the whole octave, with expressive dynamics – then add a <b>bass line</b> for a partner to play with you.' }
  };
  // The pupil's first notes, as written for their instrument (the same notes as Call and response).
  // T = semitones the written note is above the sounding note, so playback sounds like their instrument.
  function instNotes() {
    const i = A.S.myInst;
    const C = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], G = ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'], Bb = ['Bb2', 'C3', 'D3', 'Eb3', 'F3', 'G3', 'A3', 'Bb3'];
    if (i === 'my-trumpet' || i === 'my-clarinet') return { notes: C, clef: 'treble', T: 2 };
    if (i === 'my-horn') return { notes: C, clef: 'treble', T: 7 };
    if (i === 'my-trombone' || i === 'my-tuba') return { notes: Bb, clef: 'bass', T: 0 };
    if (i === 'my-sax') return { notes: G, clef: 'treble', T: A.S.saxType === 'tenor' ? 14 : 9 };
    if (Avatar.BY[i]) return { notes: G, clef: 'treble', T: 0 };
    return clefNow() === 'bass' ? { notes: Bb, clef: 'bass', T: 0 } : { notes: C, clef: 'treble', T: 0 };
  }
  const instT = () => instNotes().T;
  const clefFor = sp => sp.inst ? instNotes().clef : clefNow();
  const pitchesFor = (sp, c) => sp.inst ? instNotes().notes.slice(0, sp.pitches) : scaleOf(c.mode).slice(0, sp.pitches);
  const nameOf = p => p.replace(/\d+$/, '').replace('b', '♭').replace('#', '♯');   // 'Bb3' → 'B♭'
  const accOf = p => (/^[A-G](#|b)/.exec(p) || [])[1] || '';
  const DNAME = { 4: 'semibreve', 3: 'dotted minim', 2: 'minim', 1.5: 'dotted crotchet', 1: 'crotchet', 0.5: 'quaver' };
  const clefNow = () => (A.S.settings.clef === 'bass' ? 'bass' : 'treble');
  function scaleOf(mode) {
    const bass = clefNow() === 'bass';
    if (mode === 'minor') return bass ? ['A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3'] : ['A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4'];
    return bass ? ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'] : ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
  }
  // chords for the bass line: label, root note (bass octave)
  const CHORDS = {
    major: [['C (I)', 'C'], ['F (IV)', 'F'], ['G (V)', 'G'], ['Am (vi)', 'A']],
    minor: [['Am (i)', 'A'], ['Dm (iv)', 'D'], ['E (V)', 'E'], ['F (VI)', 'F']]
  };
  const BASS = { C: 'C3', D: 'D3', E: 'E3', F: 'F2', G: 'G2', A: 'A2' };   // bass notes, kept low in the bass clef
  const bassNote = L => BASS[L];
  const BAR_W = 150;   // every bar the same width, so the tune and the bass line up
  function comp(lid) {
    const S = A.S, sp = CSPEC[lid];
    const c = S.comps[lid] || (S.comps[lid] = { title: '', time: sp.times[0], notes: [], mode: 'major', rep: false, bass: [] });
    c.bass = c.bass || []; c.notes = c.notes || [];
    return c;
  }
  const barLen = c => c.time[0] * 4 / c.time[1];
  // split the notes into bars: [{notes:[], beats}]
  function barsOf(c) {
    const bl = barLen(c), bars = [{ notes: [], beats: 0 }];
    c.notes.forEach(n => { let b = bars[bars.length - 1]; if (b.beats >= bl - 1e-6) { b = { notes: [], beats: 0 }; bars.push(b); } b.notes.push(n); b.beats += n.d; });
    return bars;
  }
  function stats(lid) {
    const c = comp(lid), sp = CSPEC[lid], bars = barsOf(c), bl = barLen(c);
    const full = bars.filter(b => b.beats >= bl - 1e-6).length;
    const done = full >= sp.bars;
    const sounding = c.notes.filter(n => !n.rest);
    const pitches = new Set(sounding.map(n => n.p));
    const last = [...c.notes].reverse().find(n => !n.rest);
    const home = sp.inst ? nameOf(pitchesFor(sp, c)[0]) : (c.mode === 'minor' ? 'A' : 'C');
    const dyn = new Set(c.notes.filter(n => n.dyn).map(n => n.dyn));
    const vals = new Set(sounding.map(n => n.d));
    const items = [];
    if (!sp.rhythm) items.push({ ok: true, t: `Clef at the start (${clefFor(sp)} clef)` });
    items.push({ ok: true, t: `Time signature (${c.time[0]}/${c.time[1]})` });
    items.push({ ok: done, t: `${sp.bars} full bars – every bar has ${bl} beats (${Math.min(full, sp.bars)}/${sp.bars} so far)` });
    if (sp.rhythm) items.push({ ok: [4, 2, 1].every(v => vals.has(v)), t: 'Use a semibreve, a minim and a crotchet' });
    if (lid === 'l1') { items.push({ ok: pitchesFor(sp, c).every(p => pitches.has(p)), t: `Use all three of your notes (${pitchesFor(sp, c).map(nameOf).join(', ')})` }); items.push({ ok: vals.size >= 2, t: 'Use at least two different note lengths' }); }
    if (lid === 'l2') items.push({ ok: pitches.size >= 3, t: 'Use at least 3 different notes' });
    if (lid === 'l4') items.push({ ok: pitches.size >= 6, t: `Use at least 6 different notes of the scale (${pitches.size} so far)` });
    if (!sp.rhythm) items.push({ ok: !!last && nameOf(last.p) === home, t: `Finish on the home note, ${home}` });
    if (sp.dyn) items.push({ ok: [...dyn].some(d => d.startsWith('p') || d === 'mp') && [...dyn].some(d => d.startsWith('f') || d === 'mf'), t: 'Mark dynamics: at least one quiet (p) and one loud (f)' });
    if (sp.repeat) items.push({ ok: !!c.rep, t: 'Add a repeat sign at the end' });
    if (sp.bass) items.push({ ok: c.bass.filter(Boolean).length >= sp.bars, t: `Bass line: choose a bass note for every bar (${c.bass.filter(Boolean).length}/${sp.bars})` });
    if (!sp.repeat) items.push({ ok: done, t: 'Double bar line at the end' });
    items.push({ ok: !!c.title.trim(), t: 'Give your piece a title' });
    return { items, done, bars, bl, full, all: items.every(i => i.ok) };
  }
  // stave(s) for the score
  function scoreSVG(lid, o = {}) {
    const c = comp(lid), sp = CSPEC[lid], { bars, bl } = stats(lid), clef = sp.rhythm ? 'perc' : clefFor(sp);
    const lines = [], per = !o.print && window.innerWidth < 640 ? Math.min(2, sp.perLine) : sp.perLine;   // 2 bars a line on phones
    for (let i = 0; i < Math.max(sp.bars, bars.length); i += per) lines.push([i, Math.min(i + per, sp.bars)]);
    return lines.map(([a, b], li) => {
      const items = [];
      for (let k = a; k < b; k++) {
        const bar = bars[k] || { notes: [], beats: 0 };
        const w = d => Math.max(22, (BAR_W - 14) * d / bl);
        bar.notes.forEach(n => items.push(n.rest ? { d: n.d, rest: true, p: 'B4', label: n.dyn, w: w(n.d) } : { p: sp.rhythm ? 'B4' : n.p, acc: sp.rhythm ? '' : accOf(n.p), d: n.d, label: n.dyn, w: w(n.d) }));
        if (bar.beats < bl - 1e-6) items.push({ gap: (BAR_W - 14) * (bl - bar.beats) / bl });
        const lastBar = k === sp.bars - 1;
        if (lastBar) items.push(c.rep && sp.repeat ? { repEnd: 1 } : { fin: 1 });
        else items.push({ bar: 1 });
      }
      let svg = N.staff({ clef, time: li === 0 ? c.time : null, notes: items, scale: o.scale || 1, aria: 'your composition' });
      if (sp.bass && !sp.rhythm) {
        const bn = [];
        for (let k = a; k < b; k++) { const r = c.bass[k]; bn.push(r ? { p: bassNote(r), d: bl, w: BAR_W - 14 } : { d: bl, rest: true, p: 'D3', w: BAR_W - 14 }); bn.push(k === sp.bars - 1 ? { fin: 1 } : { bar: 1 }); }
        svg += `<div class="bassline">${N.staff({ clef: 'bass', time: li === 0 ? c.time : null, notes: bn, scale: o.scale || 1, aria: 'bass line' })}</div>`;
      }
      return `<div class="comp-line"><span class="barno">${a + 1}</span>${svg}</div>`;
    }).join('');
  }
  let picked = { d: 1, dyn: '' };
  function composeView(lid) {
    const sp = CSPEC[lid], L = A.LEVELS.find(x => x.n === sp.n);
    if (!A.TEACHER && !A.levelOpen(sp.n)) return A.go('#map');
    const c = comp(lid), st = stats(lid), t = TRAILS.find(x => x.id === lid + '-compose');
    if (!sp.durs.includes(picked.d)) picked.d = sp.durs.includes(1) ? 1 : sp.durs[0];
    const cur = st.bars[st.bars.length - 1], left = st.done ? 0 : (cur.beats >= st.bl - 1e-6 ? st.bl : st.bl - cur.beats);
    const pitches = sp.rhythm ? [] : pitchesFor(sp, c);
    const mini = d => N.staff({ clef: 'perc', notes: [{ d }], minWidth: 40, scale: 0.5 });
    $('#view').innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-go="#map">← Mountain</button><div class="crumb" style="--lc:${L.colour}">Level ${L.n} · ${L.name} · Side trail</div></div>
      <div class="stage-head card compose-head"><div><h2>🎼 ${esc(t.title)} <span class="cr-tag compose">Composition</span></h2><p>${sp.intro}</p><p class="sqa">📓 Logbook – ${esc(t.book)}</p></div>
        <div class="reward ${trailDone(t.id) ? 'got' : ''}"><span class="gear-big">${t.gear.e}</span><small>${trailDone(t.id) ? 'You have the' : 'Finish your piece to earn the'}</small><b>${esc(t.gear.n)}</b></div></div>
      <div class="card comp">
        <label class="comp-title">Title <input id="c-title" maxlength="60" value="${esc(c.title)}" placeholder="Give your piece a name"></label>
        <div class="comp-opts">
          ${sp.times.length > 1 ? `<span>Time: ${sp.times.map(ts => `<button class="chip ${c.time[0] === ts[0] ? 'on' : ''}" data-time="${ts[0]}">${ts[0]}/${ts[1]}</button>`).join('')}</span>` : ''}
          ${sp.modes ? `<span>Key: <button class="chip ${c.mode === 'major' ? 'on' : ''}" data-mode="major">C major</button><button class="chip ${c.mode === 'minor' ? 'on' : ''}" data-mode="minor">A minor</button></span>` : ''}
          ${(sp.times.length > 1 || sp.modes) ? '<small class="muted">(changing these starts the notes again)</small>' : ''}
        </div>
        <div class="score">${scoreSVG(lid)}</div>
        ${st.done ? playItHTML(lid) : ''}<p class="comp-status">${st.done ? '✅ All the bars are full!' : `Bar <b>${Math.min(st.bars.length + (cur.beats >= st.bl - 1e-6 ? 1 : 0), sp.bars)}</b> of ${sp.bars} · <b>${left}</b> beat${left === 1 ? '' : 's'} left in this bar`}</p>
        <div class="palette">
          <div class="pal-row"><span class="pal-lbl">1. Choose a note length</span>${sp.durs.map(d => `<button class="dur ${picked.d === d ? 'on' : ''}" data-d="${d}" ${d > left + 1e-6 ? 'disabled' : ''} title="${DNAME[d]}">${mini(d)}<small>${DNAME[d]}</small></button>`).join('')}</div>
          ${sp.dyn ? `<div class="pal-row"><span class="pal-lbl">Dynamic for the next note</span>${['', 'p', 'mp', 'mf', 'f'].map(x => `<button class="chip dyn ${picked.dyn === x ? 'on' : ''}" data-dyn="${x}">${x ? `<i>${x}</i>` : 'none'}</button>`).join('')}</div>` : ''}
          <div class="pal-row"><span class="pal-lbl">2. ${sp.rhythm ? 'Add it' : 'Tap a note to add it'}</span>
            ${sp.rhythm ? `<button class="btn primary" data-add="B4" ${picked.d > left + 1e-6 || st.done ? 'disabled' : ''}>＋ Add ${DNAME[picked.d]}</button>`
              : pitches.map((p, i) => `<button class="pkey" style="--h:${i * 40}" data-add="${p}" ${picked.d > left + 1e-6 || st.done ? 'disabled' : ''}>${nameOf(p)}</button>`).join('')}
            ${sp.rests.map(r => `<button class="btn ghost" data-rest="${r}" ${r > left + 1e-6 || st.done ? 'disabled' : ''}>＋ ${DNAME[r]} rest</button>`).join('')}
          </div>
          <div class="pal-row">
            <button class="btn" id="c-play">▶ Play my ${sp.rhythm ? 'riff' : 'piece'}</button>
            <button class="btn ghost" id="c-undo" ${c.notes.length ? '' : 'disabled'}>↶ Undo</button>
            ${sp.repeat ? `<label class="chk inline"><input type="checkbox" id="c-rep" ${c.rep ? 'checked' : ''}> Repeat sign at the end</label>` : ''}
            <button class="btn ghost" id="c-clear" ${c.notes.length ? '' : 'disabled'}>🗑 Start again</button>
          </div>
        </div>
        ${sp.bass ? `<div class="bass-pick"><h3>Bass line for a partner</h3><p class="small muted">Choose a chord for each bar – your partner plays its bass note (one long note per bar). Chords I, IV and V work almost everywhere; finish on the home chord.</p>
          <div class="bass-grid">${Array.from({ length: sp.bars }, (_, k) => `<label>Bar ${k + 1}<select data-bass="${k}"><option value="">–</option>${CHORDS[c.mode].map(([lab, r]) => `<option value="${r}" ${c.bass[k] === r ? 'selected' : ''}>${lab}</option>`).join('')}</select></label>`).join('')}</div></div>` : ''}
      </div>
      ${wordHint(sp)}
      <div class="card"><h3>✅ Composition checklist (from your logbook)</h3><ul class="clist">${st.items.map(i => `<li class="${i.ok ? 'ok' : ''}">${i.ok ? '✅' : '⬜'} ${i.t}</li>`).join('')}</ul>
        <p class="small muted">Logbook hint: draw your clef at the start of each line, add your key &amp; time signatures, mark dynamics (p, f), and finish with a double bar line!</p>
        <div class="pal-row"><button class="btn primary" id="c-finish" ${st.all ? '' : 'disabled'}>🎉 ${trailDone(t.id) ? 'Save my finished piece' : 'Finish & earn the ' + esc(t.gear.n)}</button><button class="btn ghost" id="c-print" ${c.notes.length ? '' : 'disabled'}>🖨️ Print / copy into my logbook</button></div></div>`;
    A.bindGo();
    const rerender = () => { A.save(); composeView(lid); };
    $('#c-title').addEventListener('input', e => { c.title = e.target.value.slice(0, 60); A.save(); });
    $('#c-title').addEventListener('change', () => composeView(lid));
    document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { picked.d = +b.dataset.d; composeView(lid); });
    document.querySelectorAll('[data-dyn]').forEach(b => b.onclick = () => { picked.dyn = b.dataset.dyn; composeView(lid); });
    document.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
      const n = { p: b.dataset.add, d: picked.d }; if (picked.dyn) { n.dyn = picked.dyn; picked.dyn = ''; }
      c.notes.push(n);
      if (!sp.rhythm) { try { Sound.tone(N.midi(n.p) - (sp.inst ? instT() : 0), 0, 0.35, { vol: 0.45 }); } catch (e) {} }
      const nl = stats(lid), cb = nl.bars[nl.bars.length - 1];
      const room = nl.done ? 0 : (cb.beats >= nl.bl - 1e-6 ? nl.bl : nl.bl - cb.beats);
      if (picked.d > room) picked.d = [...sp.durs].filter(d => d <= room).sort((x, y) => y - x)[0] || picked.d;
      rerender();
    });
    document.querySelectorAll('[data-rest]').forEach(b => b.onclick = () => { const n = { rest: true, d: +b.dataset.rest }; if (picked.dyn) { n.dyn = picked.dyn; picked.dyn = ''; } c.notes.push(n); rerender(); });
    $('#c-undo').onclick = () => { c.notes.pop(); rerender(); };
    $('#c-clear').onclick = () => A.modal('<h2>Start again?</h2><p>This clears all the notes in this piece.</p>', [{ label: 'Yes, clear it', primary: true, run: () => { c.notes = []; c.rep = false; rerender(); } }, { label: 'No, keep it' }]);
    const rep = $('#c-rep'); if (rep) rep.onchange = () => { c.rep = rep.checked; rerender(); };
    document.querySelectorAll('[data-time]').forEach(b => b.onclick = () => { if (c.time[0] === +b.dataset.time) return; c.time = [+b.dataset.time, 4]; c.notes = []; c.bass = []; rerender(); });
    document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { if (c.mode === b.dataset.mode) return; c.mode = b.dataset.mode; c.notes = []; c.bass = []; rerender(); });
    document.querySelectorAll('[data-bass]').forEach(s => s.onchange = () => { c.bass[+s.dataset.bass] = s.value; rerender(); });
    $('#c-play').onclick = () => { Sound.unlock(); playComp(lid); };
    bindWordHint(sp);
    $('#c-print').onclick = () => printComp(lid);
    $('#c-finish').onclick = () => {
      c.saved = today(); A.save();
      complete(t.id, 75, `<p><b>${esc(c.title)}</b> is saved in your logbook.</p>${playItHTML(lid)}<p class="small">Print it to stick or copy into the manuscript pages of your paper logbook.</p>`);
    };
  }
  // When a piece is finished: encourage them to play it on their own instrument
  function playItHTML(lid) {
    const it = Avatar.BY[A.S.myInst], inst = it ? 'your ' + it.name.toLowerCase() : 'your instrument';
    const duet = CSPEC[lid] && CSPEC[lid].bass;
    return `<div class="play-it"><h3>🎺 Now play it on ${esc(inst)}!</h3>
      <ul><li>Press <b>▶ Play</b> to hear how it goes, then play along.</li>
      <li>Start slowly – speed it up when it feels easy.</li>
      <li>Does it sound the way you hoped? You can change any notes you don't like.</li>
      ${duet ? '<li>Find a partner to play the bass line with you!</li>' : ''}
      <li>Play it to your teacher, a friend or your family.</li></ul></div>`;
  }
  // "Use words!" – say a phrase, clap the syllables: that's a rhythm
  const WORDS = [
    { say: 'Climb the moun-tain, reach the top!', d: [1, 1, 1, 1, 1, 1, 2], w: ['Climb', 'the', 'moun-', 'tain,', 'reach', 'the', 'top!'] },
    { say: 'Pep-per-o-ni piz-za, fish and chips!', d: [0.5, 0.5, 0.5, 0.5, 1, 1, 1, 1, 2], w: ['Pep-', 'per-', 'o-', 'ni', 'piz-', 'za,', 'fish', 'and', 'chips!'], quavers: true }
  ];
  function wordStave(ex) {
    const W = { 0.5: 40, 1: 52, 2: 70 }, notes = [];
    let b = 0;
    ex.d.forEach((d, i) => { if (b > 0 && Math.abs(b % 4) < 1e-6) notes.push({ bar: 1 }); notes.push({ d, label: ex.w[i], w: W[d] || 52 }); b += d; });
    notes.push({ fin: 1 });
    return N.staff({ clef: 'perc', time: [4, 4], notes, scale: 0.9, aria: 'rhythm for the words ' + ex.say });
  }
  function wordHint(sp) {
    const exs = WORDS.filter(e => !e.quavers || sp.durs.includes(0.5));
    return `<details class="card word-hint"><summary><h3>💡 Stuck for a rhythm? Use words!</h3></summary>
      <p>Say a word or phrase out loud and <b>clap once for each syllable</b> – the claps are your rhythm. Short, quick syllables are short notes; long, stretched sounds are long notes.</p>
      ${exs.map((e, i) => `<div class="wh-ex"><div class="wh-say"><b>“${esc(e.say)}”</b> <button class="btn ghost small" data-wh="${i}">▶ Hear it</button></div>${wordStave(e)}</div>`).join('')}
      <p class="small muted">Now try your own: your name, your favourite food, your pet, your town…</p></details>`;
  }
  function bindWordHint(sp) {
    const exs = WORDS.filter(e => !e.quavers || sp.durs.includes(0.5));
    document.querySelectorAll('[data-wh]').forEach(b => b.onclick = () => { Sound.unlock(); Sound.rhythm(exs[+b.dataset.wh].d, 88, { beats: 4 }); });
  }
  function playComp(lid) {
    const c = comp(lid), sp = CSPEC[lid], bl = barLen(c);
    const times = sp.repeat && c.rep ? 2 : 1;
    if (sp.rhythm) { let d = []; for (let i = 0; i < times; i++) d = d.concat(c.notes.map(n => n.rest ? { d: n.d, rest: true } : n.d)); return Sound.rhythm(d, 92, { beats: c.time[0] }); }
    const VOL = { p: 0.2, mp: 0.32, mf: 0.45, f: 0.6 };
    let vol = 0.42, mel = [];
    for (let i = 0; i < times; i++) c.notes.forEach(n => { if (n.dyn) vol = VOL[n.dyn]; mel.push({ m: n.rest ? null : N.midi(n.p) - (sp.inst ? instT() : 0), d: n.d, vol }); });
    const lines = [mel];
    if (sp.bass) { const b = []; for (let i = 0; i < times; i++) for (let k = 0; k < sp.bars; k++) b.push({ m: c.bass[k] ? N.midi(bassNote(c.bass[k])) : null, d: bl, vol: 0.32 }); lines.push(b); }
    return Sound.parts(lines, c.time[0] === 3 ? 100 : 96);
  }
  function printWin(title, body) {
    const w = window.open('', '_blank');
    if (!w) { A.modal('<h2>Printing was blocked</h2><p>Your browser stopped the print window from opening. Allow pop-ups for this site, or use your browser’s own Print button.</p>', [{ label: 'OK', primary: true }]); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
      body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:18mm 14mm;--paper:#fff;--muted:#333}
      h1{font-size:22px;margin:0 0 2px}h2{font-size:17px;margin:18px 0 6px;padding:4px 8px;border-radius:6px;color:#fff;background:var(--c,#1c3d5a)}
      h3{font-size:14px;margin:10px 0 4px}.sub{color:#555;margin:0 0 10px}svg{display:block;max-width:100%;height:auto;color:#111}
      .lbl{font-family:Georgia,serif;font-style:italic;font-weight:800}.comp-line{margin:4px 0 10px;page-break-inside:avoid}.barno{font-size:11px;color:#666}
      table{border-collapse:collapse;width:100%;font-size:12px}td,th{border:1px solid #bbb;padding:3px 6px;text-align:left;vertical-align:top}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px}.tick{font-size:13px;margin:2px 0}.stamp{display:inline-block;border:3px double #c92a2a;color:#c92a2a;border-radius:8px;padding:4px 10px;font-weight:800;transform:rotate(-3deg)}
      .sec{page-break-inside:avoid}.foot{margin-top:24px;text-align:center;font-weight:800;color:#1c3d5a}
      @page{margin:12mm}
    </style></head><body>${body}<script>setTimeout(()=>print(),400)<\/script></body></html>`);
    w.document.close();
  }
  function printComp(lid) {
    const c = comp(lid), sp = CSPEC[lid];
    printWin(c.title || 'My composition', `<h1>${esc(c.title || 'My composition')}</h1><p class="sub">by ${esc(A.S.passport.name || '__________')} · ${niceDate(c.saved || today())} · Level ${sp.n} Composer’s Camp · ${c.time[0]}/${c.time[1]}${sp.modes ? ' · ' + (c.mode === 'minor' ? 'A minor' : 'C major') : ''}</p>${scoreSVG(lid, { print: true, scale: 1 })}<p class="foot">The Musical Mountain Climb – keep climbing!</p>`);
  }

  /* =================================================================
     DRAW A CLEF (Level 1)
     ================================================================= */
  let clefRound = 0, clefKind = null;
  function clefView() {
    const L = A.LEVELS[0], t = TRAILS[0];
    if (!clefKind) clefKind = A.S.settings.clef === 'bass' ? 'bass' : 'treble';
    const rounds = ['Trace over the clef', 'Trace the faint clef', 'Now draw it on your own!'];
    $('#view').innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-go="#map">← Mountain</button><div class="crumb" style="--lc:${L.colour}">Level 1 · Base Camp · Side trail</div></div>
      <div class="stage-head card"><div><h2>✏️ Draw clefs, notes and rests <span class="cr-tag theory">Theory</span></h2><p class="muted">${esc(t.desc)} Use your finger, a stylus or the mouse.</p><p class="sqa">📓 Logbook – ${esc(t.book)}</p></div>
        <div class="reward ${trailDone(t.id) ? 'got' : ''}"><span class="gear-big">${t.gear.e}</span><small>${trailDone(t.id) ? 'You have the' : `Draw all 8 (${8 - drawLeft()}/8) to earn the`}</small><b>${esc(t.gear.n)}</b></div></div>
      <div class="card clef-card">
        ${drawPicker()}
        <div class="pal-row"><button class="chip ${clefKind === 'treble' ? 'on' : ''}" data-clef="treble">𝄞 Treble clef</button><button class="chip ${clefKind === 'bass' ? 'on' : ''}" data-clef="bass">𝄢 Bass clef</button></div>
        <div class="clef-steps">${rounds.map((r, i) => `<span class="${i < clefRound ? 'done' : i === clefRound ? 'now' : ''}">${i < clefRound ? '✅' : i + 1 + '.'} ${r}</span>`).join('')}</div>
        <div class="clef-wrap"><canvas id="clef-c" width="300" height="360"></canvas></div>
        <p class="small">${clefKind === 'treble' ? '<b>Tip:</b> the treble clef is the <b>G clef</b> – start on the G line (2nd line up), curl round it, go up into the loop, then down through the middle with a little hook at the bottom.' : '<b>Tip:</b> the bass clef is the <b>F clef</b> – start with a dot on the F line (4th line up), curve up and round, then add <b>two dots</b> either side of the F line.'}</p>
        <div class="pal-row"><button class="btn primary" id="clef-check">✔ Check my clef</button><button class="btn ghost" id="clef-clear">🧽 Rub out</button></div>
        <div id="clef-fb"></div>
      </div>`;
    A.bindGo();
    const cv = $('#clef-c'), g = cv.getContext('2d');
    const glyph = clefKind === 'treble' ? '𝄞' : '𝄢';
    // size the clef to the stave (lines at y = 110 … 246): treble from above the top line to below the bottom line,
    // bass from the top line down to the 4th space – measured, so it fits whatever music font the device has
    const FONT = '"Noto Music","Segoe UI Symbol","Apple Symbols","Bravura",serif';
    const fit = (() => { const m = document.createElement('canvas').getContext('2d'); m.font = `200px ${FONT}`; const t = m.measureText(glyph);
      const asc = t.actualBoundingBoxAscent || 150, desc = t.actualBoundingBoxDescent || 50, top = clefKind === 'treble' ? 62 : 104, bottom = clefKind === 'treble' ? 312 : 216;
      const k = (bottom - top) / (asc + desc); return { px: 200 * k, base: top + asc * k }; })();
    // the guide, drawn in its own canvas so we can compare
    const guide = document.createElement('canvas'); guide.width = 300; guide.height = 360;
    const gg = guide.getContext('2d');
    const lines = (ctx) => { ctx.strokeStyle = '#adb5bd'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { const y = 110 + i * 34; ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(290, y); ctx.stroke(); } };
    const drawGlyph = (ctx, fill) => { ctx.fillStyle = fill; ctx.font = `${fit.px}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(glyph, 150, fit.base); };
    drawGlyph(gg, '#000');
    const ink = document.createElement('canvas'); ink.width = 300; ink.height = 360;
    const ig = ink.getContext('2d'); ig.lineCap = 'round'; ig.lineJoin = 'round'; ig.lineWidth = 13; ig.strokeStyle = '#1c3d5a';
    const paint = () => {
      g.clearRect(0, 0, 300, 360); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 360); lines(g);
      if (clefRound < 2) drawGlyph(g, clefRound === 0 ? 'rgba(28,126,214,.35)' : 'rgba(28,126,214,.12)');
      g.drawImage(ink, 0, 0);
    };
    paint();
    let down = false, last = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 300 / r.width, (e.clientY - r.top) * 360 / r.height]; };
    cv.addEventListener('pointerdown', e => { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); ig.beginPath(); ig.arc(last[0], last[1], 6, 0, 7); ig.fillStyle = '#1c3d5a'; ig.fill(); paint(); e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (!down) return; const p = pos(e); ig.beginPath(); ig.moveTo(last[0], last[1]); ig.lineTo(p[0], p[1]); ig.stroke(); last = p; paint(); e.preventDefault(); });
    const up = () => { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    $('#clef-clear').onclick = () => { ig.clearRect(0, 0, 300, 360); paint(); $('#clef-fb').innerHTML = ''; };
    document.querySelectorAll('[data-clef]').forEach(b => b.onclick = () => { clefKind = b.dataset.clef; clefRound = 0; clefView(); });
    bindPicker();
    $('#clef-check').onclick = () => {
      // compare the drawing with the guide: how much of the clef is covered, and how much ink is near it
      const gd = gg.getImageData(0, 0, 300, 360).data, id = ig.getImageData(0, 0, 300, 360).data;
      // widen the guide by stamping it around itself
      const wide = document.createElement('canvas'); wide.width = 300; wide.height = 360; const wg = wide.getContext('2d');
      for (let dx = -14; dx <= 14; dx += 7) for (let dy = -14; dy <= 14; dy += 7) wg.drawImage(guide, dx, dy);
      const wd = wg.getImageData(0, 0, 300, 360).data;
      let gCount = 0, gHit = 0, iCount = 0, iNear = 0;
      // the guide is covered if ink is within a few pixels: stamp the ink too
      const fat = document.createElement('canvas'); fat.width = 300; fat.height = 360; const fg = fat.getContext('2d');
      for (let dx = -8; dx <= 8; dx += 4) for (let dy = -8; dy <= 8; dy += 4) fg.drawImage(ink, dx, dy);
      const fd = fg.getImageData(0, 0, 300, 360).data;
      for (let i = 3; i < gd.length; i += 4 * 3) {
        if (gd[i] > 100) { gCount++; if (fd[i] > 40) gHit++; }
        if (id[i] > 40) { iCount++; if (wd[i] > 40) iNear++; }
      }
      const fb = $('#clef-fb');
      if (gCount < 50) { fb.innerHTML = '<p class="bad">This device can’t show the clef shape, so it can’t check your drawing – ask your teacher to check it instead.</p>'; return; }
      if (iCount < 30) { fb.innerHTML = '<p class="bad">Draw the clef first – use your finger or the mouse.</p>'; return; }
      const cover = gHit / gCount, tidy = iNear / iCount, need = clefRound === 2 ? [0.4, 0.5] : [0.55, 0.6];
      if (cover >= need[0] && tidy >= need[1]) {
        clefRound++;
        if (clefRound >= 3) { clefRound = 0; drawGot().clef = 1; drawNext($('#clef-fb'), clefKind + ' clef'); return; }
        A.celebrate(); fb.innerHTML = `<p class="good">Lovely ${clefKind} clef! ${clefRound === 1 ? 'Now trace the faint one.' : 'Now try it on your own – no outline this time!'}</p>`;
        setTimeout(() => clefView(), 1200);
      } else fb.innerHTML = `<p class="bad">${cover < need[0] ? 'Nearly – try to go over <b>more of the clef shape</b>.' : 'Nearly – try to keep your line <b>closer to the clef shape</b>.'} Rub out and have another go!</p>`;
    };
  }


  /* =================================================================
     DRAW NOTES AND RESTS (Level 1)
     Seven shapes, each traced and then drawn alone. Stems: below the middle line they go UP on the right;
     from the middle line (B treble, D bass) upwards they go DOWN on the left.
     Shapes are in the stave's own units (lines at y = 40 … 80, 10 apart) and drawn 3.4× bigger on the canvas.
     ================================================================= */
  const DRAW = [
    { id: 'cu', name: 'Crotchet – stem up', note: 1, y: 70, up: true, where: ['the 2nd line', 'G', 'B'] },
    { id: 'mu', name: 'Minim – stem up', note: 2, y: 65, up: true, where: ['the 2nd space', 'A', 'C'] },
    { id: 'cd', name: 'Crotchet – stem down', note: 1, y: 50, up: false, where: ['the 4th line', 'D', 'F'] },
    { id: 'md', name: 'Minim on the middle line', note: 2, y: 60, up: false, where: ['the middle line', 'B', 'D'] },
    { id: 'cr', name: 'Crotchet rest', rest: 1, tip: 'A zig-zag, then a little curl at the bottom – right in the middle of the stave.' },
    { id: 'mr', name: 'Minim rest', rest: 2, line: 60, tip: 'A little block <b>sitting on</b> the middle line – like a hat.' },
    { id: 'sr', name: 'Semibreve rest', rest: 4, line: 50, tip: 'A little block <b>hanging down from</b> the 4th line – it’s heavier, so it hangs.' }
  ];
  let drawSym = null, drawRound = 0;
  const drawGot = () => { const st = A.S.trails['l1-clef'] = A.S.trails['l1-clef'] || {}; st.got = st.got || {}; if (st.done && !st.got.clef) st.got.clef = 1; return st.got; };   // pupils who finished 'Draw a clef' before keep their clef
  const drawLeft = () => { const g = drawGot(); return (g.clef ? 0 : 1) + DRAW.filter(x => !g[x.id]).length; };
  function drawPicker() {
    const g = drawGot();
    return `<div class="pal-row draw-pick"><button class="chip ${drawSym === 'clef' ? 'on' : ''}" data-sym="clef">${g.clef ? '✅ ' : ''}Clef</button>${DRAW.map(x => `<button class="chip ${x.id === drawSym ? 'on' : ''}" data-sym="${x.id}">${g[x.id] ? '✅ ' : ''}${esc(x.name)}</button>`).join('')}</div>`;
  }
  function bindPicker() { document.querySelectorAll('[data-sym]').forEach(b => b.onclick = () => { drawSym = b.dataset.sym; drawRound = 0; clefRound = 0; drawRoute(); }); }
  function drawRoute() {
    const g = drawGot();
    if (!drawSym) drawSym = !g.clef ? 'clef' : (DRAW.find(x => !g[x.id]) || { id: 'clef' }).id;
    drawSym === 'clef' ? clefView() : drawView();
  }
  // after each one is drawn on its own: finished everything? otherwise on to the next
  function drawNext(fb, what) {
    const g = drawGot(); A.save();
    if (drawLeft() === 0 && !trailDone('l1-clef')) { drawSym = null; complete('l1-clef', 50, '<p>You can draw a clef, crotchets, minims and rests – and you know which way the stems go! Tick it off in your paper logbook too.</p>'); return; }
    const next = !g.clef ? 'clef' : (DRAW.find(x => !g[x.id]) || {}).id;
    A.celebrate();
    if (!next) { fb.innerHTML = `<p class="good">Brilliant ${esc(what)}! You’ve drawn them all – try any of them again whenever you like.</p>`; return; }
    fb.innerHTML = `<p class="good">Brilliant ${esc(what)}! Next: ${next === 'clef' ? 'the clef' : esc(DRAW.find(x => x.id === next).name.toLowerCase())}.</p>`;
    drawSym = next; setTimeout(drawRoute, 1300);
  }
  function drawView() {
    const L = A.LEVELS[0], t = TRAILS.find(x => x.id === 'l1-clef'), S = A.S;
    const st = { got: drawGot() };
    const clef = instNotes().clef === 'bass' ? 'bass' : 'treble', bass = clef === 'bass', mid = bass ? 'D' : 'B';
    const d = DRAW.find(x => x.id === drawSym);
    const nm = d.where ? d.where[bass ? 2 : 1] : '';
    const how = d.where
      ? `Draw a ${d.note === 1 ? '<b>crotchet</b> (coloured-in head)' : '<b>minim</b> (hollow head – leave the middle empty)'} on <b>${d.where[0]}</b> – that’s <b>${nm}</b> in the ${clef} clef. ${d.up ? `It’s <b>below the middle line</b>, so the stem goes <b>up on the right</b>.` : `It’s ${d.y === 60 ? '<b>on the middle line</b>' : '<b>above the middle line</b>'}, so the stem goes <b>down on the left</b>.`}`
      : d.tip;
    const done = 8 - drawLeft();
    $('#view').innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-go="#map">← Mountain</button><div class="crumb" style="--lc:${L.colour}">Level 1 · Base Camp · Side trail</div></div>
      <div class="stage-head card"><div><h2>✏️ Draw clefs, notes and rests <span class="cr-tag theory">Theory</span></h2><p class="muted">${esc(t.desc)} Use your finger, a stylus or the mouse.</p><p class="sqa">📓 Logbook – ${esc(t.book)}</p></div>
        <div class="reward ${trailDone(t.id) ? 'got' : ''}"><span class="gear-big">${t.gear.e}</span><small>${trailDone(t.id) ? 'You have the' : `Draw all 8 (${done}/8) to earn the`}</small><b>${esc(t.gear.n)}</b></div></div>
      <div class="card stem-rule"><b>⬆⬇ Which way does the stem go?</b>
        <p>Below the middle line → stem goes <b>UP</b> on the <b>right</b> of the head.<br>On or above the middle line (<b>${mid}</b> in the ${clef} clef) → stem goes <b>DOWN</b> on the <b>left</b>.</p></div>
      <div class="card clef-card">
        ${drawPicker()}
        <div class="clef-steps"><span class="${drawRound > 0 ? 'done' : 'now'}">${drawRound > 0 ? '✅' : '1.'} Trace over it</span><span class="${drawRound === 1 ? 'now' : ''}">2. Now draw it on your own!</span></div>
        <p class="draw-how">${how}</p>
        <div class="clef-wrap"><canvas id="draw-c" width="300" height="360"></canvas></div>
        <div class="pal-row"><button class="btn primary" id="draw-check">✔ Check my drawing</button><button class="btn ghost" id="draw-clear">🧽 Rub out</button></div>
        <div id="draw-fb"></div>
      </div>`;
    A.bindGo();
    const cv = $('#draw-c'), g = cv.getContext('2d');
    const K = 3.4, toC = (x, y) => [x * K, 110 + (y - 40) * K];          // stave units → canvas
    const shape = (ctx, fill) => {     // the shape, in stave units
      ctx.save(); ctx.setTransform(K, 0, 0, K, 0, 110 - 40 * K); ctx.fillStyle = fill; ctx.strokeStyle = fill;
      const x = 50;
      if (d.where) {
        const y = d.y;
        if (d.note === 1) { ctx.beginPath(); ctx.ellipse(x, y, 6.4, 4.5, -20 * Math.PI / 180, 0, 7); ctx.fill(); }
        else { const ring = (rx, ry, deg) => { const r = deg * Math.PI / 180; for (let i = 0; i <= 28; i++) { const a = i / 28 * 2 * Math.PI, ex = rx * Math.cos(a), ey = ry * Math.sin(a); const px = x + ex * Math.cos(r) - ey * Math.sin(r), py = y + ex * Math.sin(r) + ey * Math.cos(r); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } };
          ctx.beginPath(); ring(7.2, 5.4, -15); ring(6.0, 4.2, -15); ctx.fill('evenodd'); }
        const sx = d.up ? x + (d.note === 1 ? 6 : 6.8) : x - (d.note === 1 ? 6 : 6.8);
        ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(sx, d.up ? y - 1 : y + 1); ctx.lineTo(sx, d.up ? y - 35 : y + 35); ctx.stroke();
      } else if (d.rest === 1) ctx.fill(new Path2D(`M${x - 3} 44 l7 8 l-5.5 6.5 l6.5 7.5 c-5 -2 -8.5 0.5 -5 5.5 c-7 -4 -6 -11 0.5 -9.5 l-6.5 -7 l5.5 -6 z`));
      else ctx.fillRect(x - 7, d.rest === 2 ? 54.5 : 50, 14, 5.5);
      ctx.restore();
    };
    const guide = document.createElement('canvas'); guide.width = 300; guide.height = 360; const gg = guide.getContext('2d'); shape(gg, '#000');
    const ink = document.createElement('canvas'); ink.width = 300; ink.height = 360;
    const ig = ink.getContext('2d'); ig.lineCap = 'round'; ig.lineJoin = 'round'; ig.lineWidth = 10; ig.strokeStyle = '#1c3d5a';
    // the target line or space is highlighted when drawing on your own
    const target = d.where ? d.y : d.line;
    const FONT = '"Noto Music","Segoe UI Symbol","Apple Symbols","Bravura",serif';
    const paint = () => {
      g.clearRect(0, 0, 300, 360); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 360);
      if (drawRound === 1 && target) { const [, ty] = toC(0, target); g.fillStyle = 'rgba(250,176,5,.28)'; g.fillRect(70, ty - 9, 220, 18); }
      g.strokeStyle = '#adb5bd'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const y = 110 + i * 34; g.beginPath(); g.moveTo(10, y); g.lineTo(290, y); g.stroke(); }
      g.strokeStyle = '#74c0fc'; g.lineWidth = 3; g.beginPath(); g.moveTo(70, 178); g.lineTo(290, 178); g.stroke();     // the middle line, in blue
      g.fillStyle = '#868e96'; g.font = `${bass ? 92 : 150}px ${FONT}`; g.textAlign = 'center'; g.fillText(bass ? '𝄢' : '𝄞', 40, bass ? 205 : 250);
      g.font = 'bold 13px sans-serif'; g.fillStyle = '#1c7ed6'; g.textAlign = 'right'; g.fillText(`middle line (${mid})`, 290, 172);
      if (drawRound === 0) { const tmp = document.createElement('canvas'); tmp.width = 300; tmp.height = 360; shape(tmp.getContext('2d'), 'rgba(28,126,214,.35)'); g.drawImage(tmp, 0, 0); }
      g.drawImage(ink, 0, 0);
    };
    paint();
    let down = false, last = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 300 / r.width, (e.clientY - r.top) * 360 / r.height]; };
    cv.addEventListener('pointerdown', e => { down = true; last = pos(e); cv.setPointerCapture(e.pointerId); ig.beginPath(); ig.arc(last[0], last[1], 5, 0, 7); ig.fillStyle = '#1c3d5a'; ig.fill(); paint(); e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (!down) return; const p = pos(e); ig.beginPath(); ig.moveTo(last[0], last[1]); ig.lineTo(p[0], p[1]); ig.stroke(); last = p; paint(); e.preventDefault(); });
    const up = () => { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    $('#draw-clear').onclick = () => { ig.clearRect(0, 0, 300, 360); paint(); $('#draw-fb').innerHTML = ''; };
    bindPicker();
    $('#draw-check').onclick = () => {
      const fb = $('#draw-fb');
      const gd = gg.getImageData(0, 0, 300, 360).data, id = ig.getImageData(0, 0, 300, 360).data;
      const wide = document.createElement('canvas'); wide.width = 300; wide.height = 360; const wg = wide.getContext('2d');
      for (let dx = -12; dx <= 12; dx += 6) for (let dy = -12; dy <= 12; dy += 6) wg.drawImage(guide, dx, dy);
      const wd = wg.getImageData(0, 0, 300, 360).data;
      const fat = document.createElement('canvas'); fat.width = 300; fat.height = 360; const fg = fat.getContext('2d');
      for (let dx = -8; dx <= 8; dx += 4) for (let dy = -8; dy <= 8; dy += 4) fg.drawImage(ink, dx, dy);
      const fd = fg.getImageData(0, 0, 300, 360).data;
      let gCount = 0, gHit = 0, iCount = 0, iNear = 0, sy = 0, above = 0, below = 0, left = 0, right = 0;
      const [hx, hy] = d.where ? toC(50, d.y) : [0, 0];
      for (let i = 3, p = 0; i < gd.length; i += 4, p++) {
        if (p % 2) continue;
        const x = p % 300, y = (p - x) / 300;
        if (gd[i] > 100) { gCount++; if (fd[i] > 40) gHit++; }
        if (id[i] > 40) { iCount++; sy += y; if (wd[i] > 40) iNear++;
          if (d.where && Math.abs(x - hx) > 14) { if (y < hy - 30) above++; if (y > hy + 30) below++; if (x > hx) right++; else left++; } }
      }
      if (iCount < 15) { fb.innerHTML = '<p class="bad">Draw it first – use your finger or the mouse.</p>'; return; }
      // the most useful advice first
      if (d.where && above + below > 20) {
        if (d.up && below > above) { fb.innerHTML = `<p class="bad">Check the stem! This note is <b>below the middle line</b>, so its stem goes <b>UP on the right</b>.</p>`; return; }
        if (!d.up && above > below) { fb.innerHTML = `<p class="bad">Check the stem! This note is ${d.y === 60 ? '<b>on the middle line</b>' : '<b>above the middle line</b>'}, so its stem goes <b>DOWN on the left</b>.</p>`; return; }
        if (d.up && left > right * 1.5) { fb.innerHTML = '<p class="bad">Nearly – an up stem goes on the <b>right</b> side of the head.</p>'; return; }
        if (!d.up && right > left * 1.5) { fb.innerHTML = '<p class="bad">Nearly – a down stem goes on the <b>left</b> side of the head.</p>'; return; }
      }
      if (d.where) {   // filled or hollow head?
        let c = 0, inked = 0; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { if (x * x + y * y > 36) continue; c++; if (id[((hy + y | 0) * 300 + (hx + x | 0)) * 4 + 3] > 40) inked++; }
        const full = inked / c;
        if (d.note === 1 && full < 0.5 && drawRound === 1) { fb.innerHTML = '<p class="bad">A crotchet’s head is <b>coloured in</b> – fill it in!</p>'; return; }
        if (d.note === 2 && full > 0.8) { fb.innerHTML = '<p class="bad">A minim’s head is <b>hollow</b> – draw an oval and leave the middle empty.</p>'; return; }
      }
      if (d.rest >= 2) {   // sitting on the middle line, or hanging from the 4th line?
        const cy = sy / iCount, want = toC(0, d.rest === 2 ? 57.25 : 52.75)[1];
        if (Math.abs(cy - want) > 9) { fb.innerHTML = `<p class="bad">${d.rest === 2 ? 'A minim rest <b>sits on</b> the middle line.' : 'A semibreve rest <b>hangs down from</b> the 4th line.'} Rub out and try again!</p>`; return; }
      }
      const cover = gHit / Math.max(1, gCount), tidy = iNear / iCount, need = drawRound === 1 ? [0.45, 0.5] : [0.55, 0.6];
      if (cover >= need[0] && tidy >= need[1]) {
        if (drawRound === 0) { drawRound = 1; A.celebrate(); fb.innerHTML = '<p class="good">Lovely! Now draw it on your own – no outline this time.</p>'; setTimeout(drawView, 1100); return; }
        st.got[d.id] = 1; drawRound = 0; drawNext(fb, d.name.toLowerCase());
      } else fb.innerHTML = `<p class="bad">${cover < need[0] ? 'Nearly – try to go over <b>more of the shape</b>.' : 'Nearly – keep your drawing <b>closer to the shape</b>' + (drawRound === 1 && target ? ', on the <b>highlighted</b> line' : '') + '.'} Rub out and have another go!</p>`;
    };
  }

  /* =================================================================
     CALL AND RESPONSE (Level 1 aural)
     The app plays a call on concert B♭, C and D; the pupil plays it back and the
     app listens through the microphone. Any octave counts, so every instrument can
     answer. Drum kit and timpani (or anyone) can do the rhythm version instead.
     Nothing is recorded or sent anywhere: the sound is only analysed on the device.
     ================================================================= */
  // Each pupil gets the notes their instrument learns first (any octave counts when they answer):
  //   B♭ instruments (trumpet, clarinet) and horn: written C D E | F G | A | B C   (trumpet/clarinet concert B♭ C D …; horn concert F G A …)
  //   trombone and tuba (concert pitch): B♭ C D | E♭ F | G | A B♭
  //   other C instruments (flute, tuned percussion, timpani) and saxophone: G A B | C D | E | F♯ G
  //     (alto sax sounds concert D C B♭ …, tenor sax concert A G F …)
  // Level 1 = first 3 notes, Level 2 = 5, Level 3 = 6, Level 4 = the octave (8).
  // T = how many semitones the written note is above the sounding note.
  const CC_COUNT = { 1: 3, 2: 5, 3: 6, 4: 8 };
  // How far out of tune a note can be and still count (in cents: 100 cents = 1 semitone ≈ 6% in pitch).
  // The heard note is matched to the nearest of the pupil's notes for the level, so wobbly tuning is forgiven
  // but a wrong note is still wrong. Default: 'gentle'. Teachers change it in Settings (or ccLeeway in config.js).
  const LEEWAY = { gentle: { c: 75, name: 'Gentle', pct: '±4.5%' }, standard: { c: 50, name: 'Standard', pct: '±3%' }, strict: { c: 30, name: 'Strict', pct: '±1.75%' } };
  const leeway = () => LEEWAY[A.S.settings.ccLeeway] || LEEWAY[(window.MMC_CONFIG && window.MMC_CONFIG.ccLeeway) || 'gentle'] || LEEWAY.gentle;
  // which note did they play? { pc, off } – off = not close enough to any of their notes
  function snapPc(midi, setNotes, cents) {
    let best = null, bestD = 99;
    setNotes.forEach(n => { const d = Math.abs((((midi - n) % 12) + 18) % 12 - 6); if (d < bestD) { bestD = d; best = n; } });
    if (best != null && bestD * 100 <= cents) return { pc: best % 12, off: false };
    return { pc: ((Math.round(midi) % 12) + 12) % 12, off: true };
  }
  function ccSet(level) {
    const i = A.S.myInst, n = CC_COUNT[level || 1];
    const fromC = [60, 62, 64, 65, 67, 69, 71, 72], fromG = [67, 69, 71, 72, 74, 76, 78, 79], fromBb = [58, 60, 62, 63, 65, 67, 69, 70];   // written
    let T = 0, written = fromG, who = Avatar.BY[i] ? Avatar.BY[i].name.toLowerCase() : '';
    if (i === 'my-trumpet' || i === 'my-clarinet') { T = 2; written = fromC; }
    else if (i === 'my-horn') { T = 7; written = fromC; }
    else if (i === 'my-trombone' || i === 'my-tuba') { T = 0; written = fromBb; }
    else if (i === 'my-sax') { T = A.S.saxType === 'tenor' ? 14 : 9; who = (A.S.saxType === 'tenor' ? 'tenor' : 'alto') + ' sax'; }
    else if (!Avatar.BY[i]) { T = 2; written = fromC; }
    // sounding pitches, moved into a comfortable middle octave to play the call
    const base = written[0] - T, shift = 12 * Math.round((62 - base) / 12);
    return { notes: written.slice(0, n).map(w => w - T + shift), T: T % 12, who };
  }
  const wName = pc => PC_NAME[(pc + ccSet(cc.level).T + 12) % 12];   // the pupil's written name for a sounding note
  const CC_WIN = 6;                     // correct responses to earn the gear
  const PC_NAME = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  // written pitch for transposing instruments (semitones above concert)
  const TRANS = { 'my-trumpet': [2, 'trumpet'], 'my-clarinet': [2, 'clarinet'], 'my-horn': [7, 'horn'] };
  const cc = {
    stream: null, ctx: null, an: null, mode: null, call: null, phase: 'idle', heard: [], live: '', result: null, streak: 0,
    // tests can replace this to feed in sound without a microphone
    getStream: () => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
  };
  const ccId = () => 'l' + (cc.level || 1) + '-call';
  const wins = () => (A.S.trails[ccId()] && A.S.trails[ccId()].wins) || 0;
  function newCall() {
    const w = wins(), lv = cc.level || 1, step = w < 2 ? 0 : w < 4 ? 1 : 2;
    const len = cc.mode === 'rhythm' ? 0 : ({ 1: 3, 2: 4, 3: 5, 4: 6 })[lv] + step;
    if (cc.mode === 'rhythm') {
      const lv = cc.level || 1, U = lv === 1 ? [[1], [1], [0.5, 0.5], [2]] : lv === 2 ? [[1], [0.5, 0.5], [2], [1.5, 0.5]] : [[1], [0.5, 0.5], [1.5, 0.5], [0.5, 1, 0.5], [0.25, 0.25, 0.5]];
      const beats = lv >= 3 ? 8 : 4;
      let r = []; for (let b = 0; b < beats;) { const u = U[Math.floor(Math.random() * U.length)]; const sz = u.reduce((a, x) => a + x, 0); if (b + sz > beats) continue; r = r.concat(u); b += sz; }
      if (r.length < 3) return newCall();
      cc.call = { rhythm: r };
    } else {
      const set = ccSet(cc.level).notes, n = []; for (let i = 0; i < len; i++) { let m; do { m = set[Math.floor(Math.random() * set.length)]; } while (i && m % 12 === n[i - 1] % 12); n.push(m); }
      if (len === 3 && set.length === 3 && new Set(n).size < 3) return newCall();   // the first calls use all three notes
      cc.call = { notes: n };
    }
    cc.heard = []; cc.result = null; cc.phase = 'ready';
  }
  // pitch of one frame by autocorrelation; returns Hz or -1
  function pitchOf(buf, sr, minRms = 0.006) {
    const n = buf.length; let rms = 0;
    for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / n); if (rms < minRms) return -1;
    const minLag = Math.floor(sr / 1400), maxLag = Math.min(Math.floor(sr / 50), n >> 1);
    let best = -1, bestV = 0;
    const r = new Float32Array(maxLag + 2);
    for (let lag = minLag; lag <= maxLag + 1; lag++) { let v = 0; for (let i = 0; i < n - lag; i++) v += buf[i] * buf[i + lag]; r[lag] = v / (n - lag); }
    let r0 = 0; for (let i = 0; i < n; i++) r0 += buf[i] * buf[i]; r0 /= n;
    // first strong peak (avoids picking an octave too low)
    let maxV = 0; for (let lag = minLag + 1; lag <= maxLag; lag++) if (r[lag] > maxV) maxV = r[lag];
    for (let lag = minLag + 1; lag <= maxLag; lag++) if (r[lag] > r[lag - 1] && r[lag] >= r[lag + 1] && r[lag] > 0.88 * maxV) { best = lag; bestV = r[lag]; break; }
    if (best < 0 || bestV < 0.3 * r0) return -1;
    const a = r[best - 1], b = r[best], c = r[best + 1], d = (a - c) / (2 * (a - 2 * b + c) || 1);
    return sr / (best + (isFinite(d) ? d : 0));
  }
  async function ccMic() {
    if (cc.an) return true;
    try {
      cc.stream = await cc.getStream();
      cc.ctx = cc.ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (cc.ctx.state === 'suspended') await cc.ctx.resume();
      const src = cc.ctx.createMediaStreamSource(cc.stream);
      cc.an = cc.ctx.createAnalyser(); cc.an.fftSize = 2048; src.connect(cc.an);
      return true;
    } catch (e) {
      cc.err = e && e.name === 'NotAllowedError' ? 'The microphone was blocked. Allow it in your browser’s settings for this site, then try again.' : 'No microphone could be found on this device.';
      return false;
    }
  }
  function ccStop() {
    if (cc.iv) clearInterval(cc.iv); cc.iv = null;
    if (cc.stream) cc.stream.getTracks().forEach(t => t.stop && t.stop());
    cc.stream = null; cc.an = null; if (cc.ctx) { try { cc.ctx.close(); } catch (e) {} } cc.ctx = null;
    if (cc.phase === 'listening' || cc.phase === 'playing') cc.phase = 'ready';
  }
  function playCall() {
    Sound.unlock();
    const c = cc.call; let secs;
    if (c.rhythm) secs = Sound.rhythm(c.rhythm, 80, { beats: 4 });
    else {   // the starting note as a soft bell (just listen), a gap, then the call
      Sound.stop();
      Sound.tone(c.notes[0], 0, 1.4, { vol: 0.4, wave: 'sine', sustain: 0.3 });
      Sound.tone(c.notes[0] + 12, 0, 1.0, { vol: 0.12, wave: 'sine', sustain: 0.2 });
      const beat = 60 / 76, startAt = 2.0;
      cc.timers = [setTimeout(() => { cc.sub = 'call'; drawPlaying(); Sound.seq(c.notes.map(m => ({ m, d: 1 })), 76); }, startAt * 1000)]
        .concat(c.notes.map((_, i) => setTimeout(() => { cc.lit = i + 1; drawPlaying(); }, (startAt + 0.05 + i * beat) * 1000)));
      cc.sub = 'start'; cc.lit = 0;
      secs = startAt + c.notes.length * beat + 0.3;
    }
    return secs;
  }
  // listen to the response
  function listen() {
    const an = cc.an, sr = cc.ctx.sampleRate, buf = new Float32Array(an.fftSize);
    const frames = [], t0 = performance.now(), call = cc.call, rhythm = !!call.rhythm;
    const need = rhythm ? call.rhythm.length : call.notes.length;
    let lastSound = 0, noise = 0.004, prevE = 0, onsets = [], ambient = 0;
    const setNotes = rhythm ? [] : ccSet(cc.level).notes, tol = leeway().c;
    cc.phase = 'listening'; cc.live = ''; cc.forceStop = false; cc.got = 0; draw();
    const meter = () => document.getElementById('cc-meter');
    cc.iv = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      const t = (performance.now() - t0) / 1000;
      let e = 0; for (let i = 0; i < buf.length; i++) e += buf[i] * buf[i]; e = Math.sqrt(e / buf.length);
      const m = meter(); if (m) m.style.width = Math.min(100, e * 600) + '%';
      if (rhythm) {
        if (t < 0.25) { noise = Math.max(noise, e); prevE = e; return; }
        const th = Math.max(0.03, noise * 4);
        if (e > th && prevE <= th * 0.7 && (!onsets.length || t - onsets[onsets.length - 1] > 0.09)) { onsets.push(t); lastSound = t; cc.live = '🥁'.repeat(onsets.length); const L = document.getElementById('cc-live'); if (L) L.textContent = cc.live; }
        if (e > th) lastSound = t;
        prevE = e;
      } else {
        if (t < 0.2) { ambient = Math.max(ambient, e); frames.push({ t, pc: -1 }); return; }   // listen to the room first
        const f = pitchOf(buf, sr, Math.max(0.005, ambient * 2.5));
        if (f > 0) {
          const midi = 69 + 12 * Math.log2(f / 440), sn = snapPc(midi, setNotes, tol); frames.push({ t, pc: sn.pc, off: sn.off }); lastSound = t;
          const L = document.getElementById('cc-live'); if (L) L.textContent = wName(frames[frames.length - 1].pc);
        } else frames.push({ t, pc: -1 });
      }
      const got = rhythm ? onsets.length : notesFrom(frames).length;
      if (got !== cc.got) { cc.got = got; const D = document.getElementById('cc-count'); if (D) D.innerHTML = dots(need, got, 'heard'); }
      const done = cc.forceStop || (got >= need && lastSound && t - lastSound > (rhythm ? 1.2 : 0.7)) || t > (rhythm ? 9 : need * 1.6 + 5) || (lastSound && t - lastSound > 3);
      if (done) { clearInterval(cc.iv); cc.iv = null; judge(rhythm ? onsets : notesFrom(frames)); }
    }, rhythm ? 12 : 30);
  }
  // turn pitch frames into notes: runs of the same note at least 0.12 s long
  function notesFrom(frames) {
    const sm = frames.map((f, i) => {   // smooth out single-frame blips
      const a = frames[i - 1], b = frames[i + 1];
      return a && b && a.pc === b.pc && f.pc !== a.pc ? a.pc : f.pc;
    });
    const runs = [];
    sm.forEach((pc, i) => {
      const t = frames[i].t, last = runs[runs.length - 1];
      if (pc < 0) { if (last) last.gap = (last.gap || 0) + 1; return; }
      if (last && last.pc === pc && (last.gap || 0) <= 2) { last.end = t; last.gap = 0; }
      else runs.push({ pc, start: t, end: t, gap: 0 });
    });
    return runs.filter(r => r.end - r.start >= 0.14).map(r => r.pc)
      .filter((pc, i, a) => i === 0 || pc !== a[i - 1]);
  }
  function judge(heard) {
    const call = cc.call; let ok, detail;
    if (call.rhythm) {
      const exp = []; let t = 0; call.rhythm.forEach(d => { exp.push(t); t += d; });
      const E = exp.slice(1).map((x, i) => x - exp[i]), D = heard.slice(1).map((x, i) => x - heard[i]);
      ok = heard.length === exp.length;
      if (ok) { const k = D.reduce((a, x) => a + x, 0) / E.reduce((a, x) => a + x, 0); ok = D.every((d, i) => Math.abs(d / k - E[i]) <= 0.28); }
      detail = { count: heard.length, need: exp.length };
    } else {
      const want = call.notes.map(m => m % 12);
      ok = heard.length === want.length && heard.every((pc, i) => pc === want[i]);
      detail = { heard, want };
    }
    cc.result = { ok, detail };
    cc.phase = 'done';
    const S = A.S, rec = S.trails[ccId()] || (S.trails[ccId()] = { wins: 0 });
    if (ok) {
      rec.wins = (rec.wins || 0) + 1; cc.streak++; rec.best = Math.max(rec.best || 0, cc.streak);
      A.earn(6);
      if (rec.wins >= CC_WIN && !rec.done) { A.save(); draw(); setTimeout(() => complete(ccId(), 50, `<p>${CC_WIN} perfect responses – you have great ears!</p>`), 900); return; }
      A.celebrate();
    } else cc.streak = 0;
    A.save(); draw();
  }
  const dots = (n, lit, cls) => `<div class="cc-dots">${Array.from({ length: n }, (_, i) => `<span class="${i < lit ? cls : ''}"></span>`).join('')}</div>`;
  function drawPlaying() {
    const el = document.getElementById('cc-playing'); if (!el || !cc.call || !cc.call.notes) return;
    const first = wName(cc.call.notes[0] % 12), n = cc.call.notes.length;
    el.innerHTML = cc.sub === 'start'
      ? `<div class="cc-mic">🔔</div><b>Starting note: <span class="big-note">${first}</span></b><small>Just listen – don’t play yet</small>`
      : `<div class="cc-mic">📣</div><b>Listen to the call: ${n} notes</b>${dots(n, cc.lit, 'on')}<small>Don’t play yet – your turn is next</small>`;
  }
  function callView(level) {
    if (!A.TEACHER && !A.levelOpen(level)) return A.go('#map');
    if (cc.level !== level) { cc.level = level; cc.call = null; cc.streak = 0; }
    if (!cc.mode) cc.mode = ['my-drumkit', 'my-timpani'].includes(A.S.myInst) ? 'rhythm' : 'notes';
    const key = A.S.myInst + '|' + (A.S.saxType || '') + '|' + level;
    if (!cc.call || cc.key !== key) { cc.key = key; newCall(); }
    draw();
  }
  function draw() {
    const v = document.getElementById('view'); if (!v) return;
    const t = TRAILS.find(x => x.id === ccId()), L = A.LEVELS[(cc.level || 1) - 1], call = cc.call, r = cc.result;
    const set = ccSet(cc.level), names = call.notes ? call.notes.map(m => wName(m % 12)) : [];
    const setNames = set.notes.map(m => wName(m % 12)).join(' '), concert = set.notes.map(m => PC_NAME[m % 12]).join(' ');
    const needSax = A.S.myInst === 'my-sax' && !A.S.saxType;
    const res = !r ? '' : call.rhythm
      ? `<div class="cc-res ${r.ok ? 'good' : 'bad'}"><b>${r.ok ? '✅ Perfect echo!' : '❌ Not quite'}</b> – the call had <b>${r.detail.need}</b> notes${r.ok ? '' : `, I heard <b>${r.detail.count}</b>${r.detail.count === r.detail.need ? ' but the rhythm was different' : ''}`}.
         <div class="cc-stave">${N.staff({ clef: 'perc', time: [4, 4], notes: call.rhythm.map(d => ({ d })).concat([{ fin: 1 }]), scale: 0.8 })}</div></div>`
      : `<div class="cc-res ${r.ok ? 'good' : 'bad'}"><b>${r.ok ? '✅ Perfect echo!' : '❌ Not quite – listen again and have another go'}</b>
         <div class="cc-row"><span class="cc-lbl">Call</span>${names.map(n => `<span class="note-chip">${n}</span>`).join('')}</div>
         <div class="cc-row"><span class="cc-lbl">You played</span>${r.detail.heard.length ? r.detail.heard.map((pc, i) => `<span class="note-chip ${pc === r.detail.want[i] ? 'ok' : 'no'}">${wName(pc)}</span>`).join('') : '<small class="muted">I didn’t hear any notes – play a bit louder, closer to the device</small>'}</div></div>`;
    const busy = cc.phase === 'playing' || cc.phase === 'listening';
    v.innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-go="#map">← Mountain</button><div class="crumb" style="--lc:${L.colour}">Level ${L.n} · ${esc(L.name)} · Side trail</div></div>
      <div class="stage-head card"><div><h2>${t.gear.e} ${esc(t.title)} <span class="cr-tag aural">Listening</span></h2><p class="muted">${esc(t.desc)}</p><p class="sqa">📓 Logbook – ${esc(t.book)}</p></div>
        <div class="reward ${trailDone(t.id) ? 'got' : ''}"><span class="gear-big">${t.gear.e}</span><small>${trailDone(t.id) ? 'You have the' : `${Math.min(wins(), CC_WIN)}/${CC_WIN} perfect echoes to earn the`}</small><b>${esc(t.gear.n)}</b></div></div>
      ${needSax ? `<div class="card"><h3>🎷 Which saxophone do you play?</h3><p>So the calls sound right for your first three notes (written B, A, G).</p><div class="pal-row"><button class="btn primary" data-sax="alto">Alto sax</button><button class="btn primary" data-sax="tenor">Tenor sax</button></div></div>` : ''}
      <div class="card cc" ${needSax ? 'hidden' : ''}>
        <div class="pal-row"><button class="chip ${cc.mode === 'notes' ? 'on' : ''}" data-ccmode="notes" ${busy ? 'disabled' : ''}>🎵 Notes: ${setNames}</button><button class="chip ${cc.mode === 'rhythm' ? 'on' : ''}" data-ccmode="rhythm" ${busy ? 'disabled' : ''}>🥁 Rhythm</button>
          <span class="small muted">${cc.mode === 'notes' ? `Call ${call.notes.length} notes long` : `Play or clap it back${call.rhythm && call.rhythm.reduce((a, x) => a + x, 0) > 4 ? ' – 2 bars' : ''}`} · streak ${cc.streak} 🔥</span></div>
        <ol class="cc-steps">${cc.mode === 'notes' ? `<li class="${cc.phase === 'playing' && cc.sub === 'start' ? 'now' : ''}">🔔 <b>Starting note</b> – just listen</li>` : ''}<li class="${cc.phase === 'ready' || (cc.phase === 'playing' && cc.sub !== 'start') ? 'now' : ''}">📣 <b>Listen</b> to the call</li><li class="${cc.phase === 'listening' ? 'now' : ''}">🎤 <b>Play the whole call back</b>${cc.mode === 'rhythm' ? ' (or clap)' : ''}</li><li class="${cc.phase === 'done' ? 'now' : ''}"><b>See</b> how you did</li></ol>
        ${call.notes ? `<div class="cc-start">Starting note: <span class="note-chip ok">${names[0]}</span> <button class="btn ghost small" data-hear="${call.notes[0]}">▶ Hear it</button></div>` : ''}
        <div class="cc-stage">
          ${cc.phase === 'listening' ? `<div class="cc-listen"><div class="cc-mic">🎤</div><b>Your turn! ${call.notes ? `Play all <span class="big-note">${call.notes.length}</span> notes, starting on <span class="big-note">${names[0]}</span>` : `Play the rhythm back – ${call.rhythm.length} notes`}</b><div id="cc-count">${dots(call.notes ? call.notes.length : call.rhythm.length, 0, 'heard')}</div><div class="cc-live" id="cc-live">${cc.live || '…'}</div><div class="cc-meterbox"><div id="cc-meter"></div></div><button class="btn ghost small" id="cc-done">I’ve finished</button></div>`
            : cc.phase === 'playing' ? (call.notes ? '<div class="cc-listen" id="cc-playing"></div>' : '<div class="cc-listen"><div class="cc-mic">👂</div><b>Listen to the rhythm…</b><small>Don’t play yet – your turn is next</small></div>')
            : `<button class="btn primary big" id="cc-go">${cc.phase === 'done' ? (r && r.ok ? '▶ Next call' : '🔁 Try the same call again') : '▶ Hear the call'}</button>${cc.phase === 'done' ? `<button class="btn ghost" id="cc-new">${r && r.ok ? '↻ Hear this call again' : '⏭ A new call'}</button>` : ''}`}
        </div>
        ${res}
        ${cc.err ? `<p class="bad">${esc(cc.err)}</p>` : ''}
        <details class="small"><summary>💡 Help</summary>
          ${cc.mode === 'notes' ? `<p>First you hear the <b>starting note</b> on its own (a soft bell) – find it on your instrument, but <b>don’t play yet</b>. Then the call plays. When it says <b>“Your turn”</b>, play the <b>whole call</b> back, beginning on that starting note. You don’t need to play the starting note separately (if you do, that’s fine).</p><p>The calls use the first ${({ 1: 'three', 2: 'five', 3: 'six', 4: 'eight' })[cc.level || 1]} notes${(cc.level || 1) === 4 ? ' (the octave)' : ''} you learned${set.who ? ` on the <b>${esc(set.who)}</b>` : ''}: <b>${setNames}</b>${set.T ? ` (concert ${concert})` : ''}. Play them in any octave.</p>
            ${A.S.myInst === 'my-sax' ? `<p>Your saxophone: <button class="chip ${A.S.saxType !== 'tenor' ? 'on' : ''}" data-sax="alto">Alto</button> <button class="chip ${A.S.saxType === 'tenor' ? 'on' : ''}" data-sax="tenor">Tenor</button></p>` : ''}
            ${Avatar.BY[A.S.myInst] ? '' : '<p><a href="#instrument">Choose your instrument</a> so the calls use your first three notes.</p>'}
            <div class="pal-row">${set.notes.map(m => `<button class="btn ghost small" data-hear="${m}">▶ ${wName(m % 12)}</button>`).join('')}</div>
            <p>Play each note clearly with a little gap (tongue each note). Hold each note for about a beat.</p>
            <p>Tuning leeway: <b>${leeway().name}</b> (${leeway().pct}) – a note counts if it’s close to the right one. Your teacher can change this in ⚙️ Settings.</p>` : '<p>Listen to the rhythm, then play or clap it back at the same speed. Make each note short and clear.</p>'}
          <p>🔒 The app listens through the microphone only while it says “Your turn”. Nothing is recorded or sent anywhere.</p></details>
      </div>`;
    A.bindGo();
    const go = $('#cc-go'); if (go) go.onclick = async () => {
      cc.err = '';
      if (cc.phase === 'done' && cc.result && cc.result.ok) newCall();
      if (!(await ccMic())) { draw(); return; }
      cc.phase = 'playing'; cc.result = null; cc.sub = 'start'; cc.lit = 0; draw();
      const secs = playCall(); drawPlaying();
      cc.wait = setTimeout(() => listen(), (secs + 0.25) * 1000);
    };
    const nw = $('#cc-new'); if (nw) nw.onclick = async () => {
      if (cc.result && cc.result.ok) { cc.phase = 'ready'; cc.result = null; } else newCall();
      draw();
    };
    const dn = $('#cc-done'); if (dn) dn.onclick = () => { cc.forceStop = true; };
    document.querySelectorAll('[data-ccmode]').forEach(b => b.onclick = () => { cc.mode = b.dataset.ccmode; newCall(); draw(); });
    document.querySelectorAll('[data-sax]').forEach(b => b.onclick = () => { A.S.saxType = b.dataset.sax; A.save(); newCall(); draw(); });
    document.querySelectorAll('[data-hear]').forEach(b => b.onclick = () => { Sound.unlock(); Sound.tone(+b.dataset.hear, 0, 0.9, { vol: 0.5 }); });
  }

  /* =================================================================
     LISTENING CORNER (Level 1)
     Teachers: change or add the suggested players here. Each link opens a
     YouTube search, so it never goes out of date.
     ================================================================= */
  const LISTEN = {
    'my-flute': ['Emmanuel Pahud flute', 'James Galway flute'],
    'my-clarinet': ['Martin Fröst clarinet', 'Julian Bliss clarinet'],
    'my-sax': ['Jess Gillam saxophone', 'Amy Dickson saxophone'],
    'my-trumpet': ['Alison Balsom trumpet', 'Wynton Marsalis trumpet'],
    'my-horn': ['Felix Klieser horn', 'Sarah Willis horn'],
    'my-trombone': ['Christian Lindberg trombone', 'Peter Moore trombone'],
    'my-tuba': ['Øystein Baadsvik tuba', 'Carol Jantsch tuba'],
    'my-drumkit': ['Steve Gadd drum solo', 'Sheila E drums'],
    'my-tuned': ['Evelyn Glennie marimba', 'Colin Currie marimba'],
    'my-timpani': ['Evelyn Glennie timpani', 'timpani solo concert']
  };
  function listenView() {
    const S = A.S, t = TRAILS[1], L = A.LEVELS[0];
    const inst = Avatar.BY[S.myInst] ? S.myInst : '';
    const rec = S.trails['l1-listen'] || {};
    const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
    let feel = rec.feel || '';
    $('#view').innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-go="#map">← Mountain</button><div class="crumb" style="--lc:${L.colour}">Level 1 · Base Camp · Side trail</div></div>
      <div class="stage-head card"><div><h2>🎧 Listening corner <span class="cr-tag aural">Listening</span></h2><p class="muted">${esc(t.desc)}</p><p class="sqa">📓 Logbook – ${esc(t.book)}</p></div>
        <div class="reward ${trailDone(t.id) ? 'got' : ''}"><span class="gear-big">${t.gear.e}</span><small>${trailDone(t.id) ? 'You have the' : 'Listen and write to earn the'}</small><b>${esc(t.gear.n)}</b></div></div>
      <div class="card">
        <h3>1. Pick an expert to listen to</h3>
        <p class="small muted">These open YouTube in a new tab. <b>Ask your teacher or a grown-up first</b>, or listen together in your lesson.</p>
        ${inst ? `<p>Experts on <b>your instrument, the ${esc(Avatar.BY[inst].name.toLowerCase())}</b>:</p>` : '<p><a href="#instrument">Choose your instrument</a> to see experts on it – or try any of these:</p>'}
        <div class="listen-list">${(inst ? [inst] : Object.keys(LISTEN)).map(k => LISTEN[k].map(q => `<a class="btn ghost" href="${yt(q)}" target="_blank" rel="noopener">▶ ${esc(q)}</a>`).join('')).join('')}</div>
        ${inst ? `<details class="small"><summary>Other instruments</summary><div class="listen-list">${Object.keys(LISTEN).filter(k => k !== inst).map(k => LISTEN[k].map(q => `<a class="btn ghost" href="${yt(q)}" target="_blank" rel="noopener">▶ ${esc(q)}</a>`).join('')).join('')}</div></details>` : ''}
        <h3>2. Write about it</h3>
        <label>Who or what did you listen to? <input id="ls-what" maxlength="80" value="${esc(rec.what || '')}" placeholder="e.g. Alison Balsom playing Haydn"></label>
        <label>One thing you noticed (the tone, how fast, loud or quiet, a tricky bit…) <textarea id="ls-note" maxlength="300" rows="3" placeholder="e.g. Her sound was really smooth and she played very high notes quietly">${esc(rec.note || '')}</textarea></label>
        <p>How did it make you feel?</p><div class="feel">${['🤩', '😊', '😌', '😮', '🤔'].map(f => `<button class="chip ${feel === f ? 'on' : ''}" data-feel="${f}">${f}</button>`).join('')}</div>
        <div class="pal-row"><button class="btn primary" id="ls-save">✔ ${trailDone(t.id) ? 'Save' : 'I have listened – earn the ' + esc(t.gear.n)}</button></div>
        <div id="ls-fb"></div>
      </div>`;
    A.bindGo();
    document.querySelectorAll('[data-feel]').forEach(b => b.onclick = () => { feel = b.dataset.feel; document.querySelectorAll('[data-feel]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#ls-save').onclick = () => {
      const what = $('#ls-what').value.trim(), note = $('#ls-note').value.trim();
      if (!what || note.length < 8) { $('#ls-fb').innerHTML = '<p class="bad">Write who you listened to and at least one thing you noticed.</p>'; return; }
      S.trails['l1-listen'] = Object.assign(S.trails['l1-listen'] || {}, { what, note, feel });
      if (trailDone('l1-listen')) { A.save(); $('#ls-fb').innerHTML = '<p class="good">Saved!</p>'; return; }
      complete('l1-listen', 50, '<p>Great listening! Tell your teacher what you noticed.</p>');
    };
  }

  /* =================================================================
     INSTRUMENT CARE & BAND KIT (logbook page 12), tailored to the instrument
     ================================================================= */
  const FAMILY = { 'my-flute': 'flute', 'my-clarinet': 'reed', 'my-sax': 'reed', 'my-trumpet': 'valve', 'my-horn': 'valve', 'my-tuba': 'valve', 'my-trombone': 'slide', 'my-drumkit': 'kit', 'my-tuned': 'tuned', 'my-timpani': 'timp' };
  const CARE = {
    general: ['Clean hands & no sugary drinks right before playing', 'Swab moisture out of woodwind joints after every session', 'Empty brass water keys and wipe valves/slides gently', 'Oil brass valves or grease woodwind corks regularly', 'Store your instrument safely in its closed case after practice'],
    flute: ['Clean hands & no sugary drinks right before playing', 'Twist the joints gently – hold the ends, never the keys', 'Pull the cleaning rod & cloth through every joint after playing', 'Wipe finger marks off the keys with a soft cloth', 'Store your flute safely in its closed case'],
    reed: ['Clean hands & no sugary drinks right before playing', 'Swab the moisture out of every joint after playing', 'Dry your reed and keep it in a reed guard', 'Grease the corks when the joints feel stiff', 'Store your instrument safely in its closed case'],
    valve: ['Clean hands & no sugary drinks right before playing', 'Empty the water key(s) as you play and when you finish', 'Oil the valves when they feel slow or sticky', 'Wipe the instrument gently with a soft cloth', 'Store it safely in its closed case (never balanced on its bell!)'],
    slide: ['Clean hands & no sugary drinks right before playing', 'Empty the water key as you play and when you finish', 'Keep the slide smooth with slide cream or a water spray', 'Lock the slide before you put the trombone down', 'Store it safely in its closed case'],
    kit: ['Clean hands before playing', 'Set the stool height and pedal positions before you start', 'Keep your sticks in a stick bag – swap chipped sticks', 'Wipe the cymbals with a dry cloth (no fingerprints!)', 'Cover the kit when you finish'],
    tuned: ['Clean hands before playing', 'Use the right mallets (softer for marimba, harder for glockenspiel)', 'Never lean on or put things on the bars', 'Wipe the bars gently with a dry cloth', 'Put the cover back on after playing'],
    timp: ['Clean hands before playing', 'Never lean on or put things on the drum heads', 'Use proper timpani sticks only', 'Move the tuning pedals gently', 'Put the covers back on after playing']
  };
  const KIT = {
    general: ['Instrument, mouthpiece & spare reeds (at least 2 good ones!)', 'Valve oil / slide grease & cleaning cloth/swab', 'Band music folder & The Musical Mountain Climb logbook', 'Sharp pencil and eraser for marking conductor cues', 'Music stand (for home practice and community events)'],
    flute: ['Flute (all three joints)', 'Cleaning rod & soft cloth'], reed: ['Instrument, mouthpiece & spare reeds (at least 2 good ones!)', 'Cork grease & swab'],
    valve: ['Instrument & mouthpiece', 'Valve oil & cleaning cloth'], slide: ['Trombone & mouthpiece', 'Slide cream or water spray'],
    kit: ['Sticks (and a spare pair!) & brushes', 'Drum key'], tuned: ['Mallets – soft and hard', 'Mallet bag'], timp: ['Timpani sticks – soft and hard', 'Tuning fork or tuner']
  };
  const KIT_COMMON = ['Band music folder & The Musical Mountain Climb logbook', 'Sharp pencil and eraser for marking conductor cues', 'Music stand (for home practice and community events)'];
  const fam = () => FAMILY[A.S.myInst] || 'general';
  const kitList = () => fam() === 'general' ? KIT.general : KIT[fam()].concat(KIT_COMMON);
  function careCard() {
    const S = A.S, f = fam(), day = today(), ticks = S.care[day] || {};
    const n = CARE[f].filter((_, i) => ticks[i]).length;
    return `<div class="card care"><h2>🧽 Instrument care &amp; band kit</h2>
      <p class="muted small">${f === 'general' ? 'From page 12 of your logbook. <a href="#instrument">Choose your instrument</a> to see care steps just for it.' : `Care steps for your <b>${esc(Avatar.BY[S.myInst].name.toLowerCase())}</b> (logbook page 12).`}</p>
      <h3>Today’s instrument care <small class="muted">(${n}/${CARE[f].length})</small></h3>
      <div class="checklist">${CARE[f].map((t, i) => `<label class="chk"><input type="checkbox" data-care="${i}" ${ticks[i] ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div>
      <h3>Rehearsal &amp; concert kit</h3><ul class="kitlist">${kitList().map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="pal-row"><button class="btn primary" data-go="#trail/pack">🎒 Play: pack for the concert${trailDone('pack') ? ' ✓' : ''}</button></div></div>`;
  }
  function bindCare() {
    const S = A.S, day = today();
    document.querySelectorAll('[data-care]').forEach(c => c.onchange = () => {
      const t = S.care[day] || (S.care[day] = {}); t[c.dataset.care] = c.checked ? 1 : 0;
      Object.keys(S.care).sort().slice(0, -14).forEach(k => delete S.care[k]);   // keep two weeks
      if (CARE[fam()].every((_, i) => t[i]) && !t.coin) { t.coin = 1; A.earn(5); A.toast && A.toast('🧽 All care done today: +5 coins'); }
      A.save();
    });
  }
  // the packing game
  const ITEM_E = s => /reed/i.test(s) ? '🎋' : /grease|oil|cream|spray/i.test(s) ? '🧴' : /swab|cloth|rod/i.test(s) ? '🧽' : /folder|logbook/i.test(s) ? '📁' : /pencil/i.test(s) ? '✏️' : /stand/i.test(s) ? '🎼' : /stick|mallet|brush/i.test(s) ? '🥢' : /key/i.test(s) ? '🔑' : /tuner|fork/i.test(s) ? '🎚️' : '🎵';
  const JUNK = [['🥤', 'Fizzy drink'], ['🎮', 'Games console'], ['⚽', 'Football'], ['🍬', 'Bag of sweets'], ['🧸', 'Teddy bear'], ['🛹', 'Skateboard']];
  let packState = null;
  function packView() {
    const S = A.S, inst = Avatar.BY[S.myInst];
    if (!packState) {
      const good = (inst ? [{ e: Avatar.icon(inst, 34), n: 'My ' + inst.name.toLowerCase(), ok: 1 }] : []).concat(kitList().map(t => ({ e: ITEM_E(t), n: t.replace(/ \(.*\)$/, ''), ok: 1 })));
      const items = good.concat(JUNK.map(([e, n]) => ({ e, n, ok: 0 })));
      packState = { items: items.sort(() => Math.random() - 0.5).map((x, i) => Object.assign(x, { i })), packed: {}, wrong: 0 };
    }
    const P = packState, need = P.items.filter(x => x.ok).length, have = P.items.filter(x => x.ok && P.packed[x.i]).length;
    $('#view').innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-go="#log">← Logbook</button></div>
      <div class="card pack"><h2>🎒 Pack for the concert</h2><p>The band concert is tonight! Tap everything you need to pack into your bag – but leave behind anything that doesn’t belong in a band bag.</p>
        <div class="bag"><span class="bag-e">🎒</span><div>${P.items.filter(x => P.packed[x.i]).map(x => `<span class="packed">${x.e}</span>`).join('') || '<small class="muted">Your bag is empty</small>'}</div><b>${have}/${need}</b></div>
        <div class="pack-grid">${P.items.map(x => `<button class="pack-item ${P.packed[x.i] ? 'in' : ''}" data-pk="${x.i}" ${P.packed[x.i] ? 'disabled' : ''}><span>${x.e}</span><small>${esc(x.n)}</small></button>`).join('')}</div>
        <div id="pk-fb"></div></div>`;
    A.bindGo();
    document.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => {
      const x = P.items[+b.dataset.pk];
      if (!x.ok) { P.wrong++; b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 500); $('#pk-fb').innerHTML = `<p class="bad">${x.e} ${esc(x.n)}? That doesn’t belong in a band bag!</p>`; try { Sound.tone(52, 0, 0.25, { vol: 0.3 }); } catch (e) {} return; }
      P.packed[x.i] = 1; try { Sound.tone(76, 0, 0.15, { vol: 0.35 }); } catch (e) {}
      if (P.items.filter(y => y.ok).every(y => P.packed[y.i])) {
        const wrong = P.wrong; packState = null;
        complete('pack', 20, `<div class="gear-pop">🧳</div><h2>Packed and ready!</h2><p>Everything you need for the concert${wrong ? '' : ' – and nothing silly in the bag'}! You’ve earned the <b>Packed &amp; ready</b> badge in your kit bag.</p>`);
        return;
      }
      packView();
    });
  }

  /* =================================================================
     PERFORMANCE DIARY (the performance milestones of each level)
     ================================================================= */
  const PERF = {
    l1: ['Perform as part of a unison group for an early years class'],
    l2: ['Perform in unison at a school event'],
    l3: ['Sit my first music exam', 'School solo performance', 'Performance at Western Isles Young Musician of the Year'],
    l4: ['Sit a Nat 5 level exam or ABRSM Grade 3 exam', 'Public performance', 'Performance at Western Isles Young Musician of the Year', 'Chamber music (trio/quartet) or a community event']
  };
  const FEEL = { '🤩': 'Amazing', '😊': 'Good', '😬': 'Nervous but did it' };
  function perfCard() {
    const S = A.S, entry = (lid, i) => S.perf.filter(p => p.lid === lid && p.i === i);
    const row = p => `<div class="perf-entry"><span class="ticket">🎟️</span><div><b>${esc(p.what || 'Performance')}</b><small>${niceDate(p.date)} · ${p.feel || ''} ${esc(FEEL[p.feel] || '')}${p.next ? ' · Next: ' + esc(p.next) : ''}</small></div><button class="btn ghost small" data-delperf="${p.id}" title="Remove">✕</button></div>`;
    return `<div class="card perf"><h2>🎤 Performance diary</h2><p class="muted small">The real performances from each level of your logbook. Add one after you perform – each earns a ticket stamp and 25 coins.</p>
      ${A.LEVELS.map(L => `<h3 style="color:${L.colour}">Level ${L.n}: ${L.name}</h3>${PERF[L.id].map((t, i) => { const es = entry(L.id, i); return `<div class="perf-item ${es.length ? 'got' : ''}"><span>${es.length ? '✅' : '⬜'} ${esc(t)}</span><button class="btn ghost small" data-addperf="${L.id}|${i}">＋ Add</button></div>${es.map(row).join('')}`; }).join('')}`).join('')}
      <h3>Other performances</h3>${S.perf.filter(p => p.i === -1).map(row).join('') || '<p class="small muted">Concerts, band nights, festivals, playing for family…</p>'}
      <button class="btn ghost" data-addperf="other|-1">＋ Add another performance</button></div>`;
  }
  function bindPerf(refresh) {
    const S = A.S;
    document.querySelectorAll('[data-delperf]').forEach(b => b.onclick = () => A.modal('<h2>Remove this performance?</h2>', [{ label: 'Remove', primary: true, run: () => { S.perf = S.perf.filter(p => p.id !== b.dataset.delperf); A.save(); refresh(); } }, { label: 'Keep it' }]));
    document.querySelectorAll('[data-addperf]').forEach(b => b.onclick = () => {
      const [lid, i] = b.dataset.addperf.split('|'), title = +i >= 0 ? PERF[lid][+i] : 'Another performance';
      const v = { date: today(), what: '', feel: '😊', next: '' };
      A.modal(`<h2>🎤 ${esc(title)}</h2>
        <label>Date <input type="date" id="pf-date" value="${v.date}"></label>
        <label>What did you play or perform? <input id="pf-what" maxlength="100" placeholder="e.g. Ode to Joy with the P4 class"></label>
        <p>How did it go?</p><div class="feel">${Object.keys(FEEL).map(f => `<button class="chip ${f === v.feel ? 'on' : ''}" data-pf="${f}">${f} ${FEEL[f]}</button>`).join('')}</div>
        <label>What will you work on next time? <input id="pf-next" maxlength="100" placeholder="e.g. counting the rests"></label>`,
        [{ label: '🎟️ Save', primary: true, run: () => {
          if (!v.what.trim()) v.what = title;
          S.perf.push({ id: Date.now().toString(36), lid, i: +i, date: v.date, what: v.what.trim().slice(0, 100), feel: v.feel, next: v.next.trim().slice(0, 100) });
          A.earn(25); A.save(); A.celebrate(); refresh();
        } }, { label: 'Cancel' }]);
      $('#pf-date').oninput = e => v.date = e.target.value || today();
      $('#pf-what').oninput = e => v.what = e.target.value;
      $('#pf-next').oninput = e => v.next = e.target.value;
      document.querySelectorAll('[data-pf]').forEach(x => x.onclick = () => { v.feel = x.dataset.pf; document.querySelectorAll('[data-pf]').forEach(y => y.classList.toggle('on', y === x)); });
      $('#pf-what').focus();
    });
  }

  /* =================================================================
     TEACHER "LEVEL PASSED" STAMP
     The code is in js/config.js (teacherCode). It keeps pupils from stamping
     their own logbook – it isn't a password for anything else.
     ================================================================= */
  const teacherCode = () => String((window.MMC_CONFIG && window.MMC_CONFIG.teacherCode) || 'SUMMIT').toUpperCase();
  // The teacher signs off two things for each level: the practical unit test and the performance.
  // With the app checkpoint, these complete the level (and open the next one).
  function stampHTML(lid) {
    const L = A.LEVELS.find(x => x.id === lid), so = A.signOff(L.n), cp = A.checkPassed(L.n);
    const stamp = (title, st, extra) => st ? `<div class="tstamp"><span>${title}</span><b>${niceDate(st.date)}</b><small>Teacher: ${esc(st.by)}${extra ? ' · ' + esc(extra) : ''}</small></div>` : '';
    const parts = `<div class="so-parts"><span>${cp ? '✅' : '⬜'} App checkpoint (theory &amp; aural)</span><span>${so.practical ? '✅' : '⬜'} Practical Unit ${L.n} test – signed by teacher</span><span>${so.perf ? '✅' : '⬜'} Performance – confirmed by teacher</span></div>`;
    return `<div class="signoff-box" id="stamp-${lid}"><h4>👩‍🏫 Level ${L.n} sign-off</h4>${parts}
      <div class="stamps">${stamp(`PRACTICAL LEVEL ${L.n} TEST PASSED`, so.practical)}${stamp('PERFORMANCE COMPLETED', so.perf, so.perf && so.perf.what)}</div>
      ${A.levelPassed(L.n) ? `<p class="good"><b>Level ${L.n} complete!</b></p>` : so.practical && so.perf ? '' : `<button class="btn ghost small" data-stamp="${lid}">👩‍🏫 Teacher: sign off</button>`}</div>`;
  }
  function bindStamps(refresh) {
    const S = A.S;
    document.querySelectorAll('[data-stamp]').forEach(b => b.onclick = () => {
      const lid = b.dataset.stamp, L = A.LEVELS.find(x => x.id === lid), so = A.signOff(L.n);
      const v = { by: '', code: '', practical: !!so.practical, perf: !!so.perf, what: PERF[lid][0] };
      A.modal(`<h2>👩‍🏫 Level ${L.n} sign-off</h2>
        <p>For your <b>teacher</b> to fill in. Level ${L.n} (${esc(L.name)}) is complete when the app checkpoint, the practical test and the performance are all done.</p>
        <label class="chk"><input type="checkbox" id="ts-prac" ${so.practical ? 'checked disabled' : ''}> Practical Level ${L.n} test passed${so.practical ? ` <small>(signed ${niceDate(so.practical.date)})</small>` : ''}</label>
        <label class="chk"><input type="checkbox" id="ts-perf" ${so.perf ? 'checked disabled' : ''}> Performance completed${so.perf ? ` <small>(signed ${niceDate(so.perf.date)})</small>` : ''}</label>
        ${so.perf ? '' : `<label>Which performance? <select id="ts-what">${PERF[lid].map(t => `<option>${esc(t)}</option>`).join('')}<option>Another performance</option></select></label>`}
        <label>Teacher’s name or initials <input id="ts-by" maxlength="30" placeholder="e.g. Mr M"></label>
        ${A.TEACHER ? '' : '<label>Teacher code <input id="ts-code" maxlength="20" autocomplete="off" autocapitalize="characters"></label>'}`,
        [{ label: '✔ Sign off', primary: true, run: () => {
          const newPrac = v.practical && !so.practical, newPerf = v.perf && !so.perf;
          if (!newPrac && !newPerf) { A.modal('<h2>Nothing signed</h2><p>Tick the practical test and/or the performance to sign them off.</p>', [{ label: 'OK', primary: true }]); return; }
          if (!v.by.trim() || (!A.TEACHER && v.code.trim().toUpperCase() !== teacherCode())) {
            A.modal('<h2>Not signed</h2><p>The teacher’s name and the right teacher code are needed. Ask your teacher to sign it off in your lesson.</p>', [{ label: 'OK', primary: true }]); return;
          }
          const was = A.levelPassed(L.n), st = S.stamps[lid] && ('practical' in S.stamps[lid] || 'perf' in S.stamps[lid]) ? S.stamps[lid] : {};
          const mark = { date: today(), by: v.by.trim() };
          if (newPrac) st.practical = mark;
          if (newPerf) st.perf = Object.assign({ what: v.what }, mark);
          S.stamps[lid] = st;
          A.earn((newPrac ? 20 : 0) + (newPerf ? 20 : 0)); A.save();
          if (!was && A.levelPassed(L.n)) A.levelComplete(L.n);
          else { A.celebrate(); refresh(); }
        } }, { label: 'Cancel' }]);
      $('#ts-by').oninput = e => v.by = e.target.value;
      const cc = $('#ts-code'); if (cc) cc.oninput = e => v.code = e.target.value;
      const pr = $('#ts-prac'); if (!so.practical) pr.onchange = () => v.practical = pr.checked;
      const pf = $('#ts-perf'); if (!so.perf) pf.onchange = () => v.perf = pf.checked;
      const wh = $('#ts-what'); if (wh) wh.onchange = () => v.what = wh.value;
      $('#ts-by').focus();
    });
  }

  /* =================================================================
     5-5-10 PRACTICE TIMER
     ================================================================= */
  const STAGES = [
    { n: 'Warm-up', mins: 5, e: '🌬️', tips: ['Long tones – hold each note steady for 4 slow beats', 'Breathing: in for 4, out for 8', 'Lip slurs (brass) or finger patterns (woodwind)', 'Percussion: slow, even strokes – right, left, right, left'], drone: true },
    { n: 'Skill builder', mins: 5, e: '🧗', tips: ['Scales and arpeggios', 'The tricky bars from your piece – slowly, then faster', 'Tonguing challenges: “tu tu tu tu”', 'Use the metronome and speed it up a little each time'], metro: true },
    { n: 'Music & fun', mins: 10, e: '🎶', tips: ['Your unit pieces', 'Your Junior or Senior Band part', 'Tunes by ear – or the piece you composed in Composer’s Camp!'] }
  ];
  const DRONES = [['Concert B♭', 58], ['Concert F', 53], ['Concert E♭', 51], ['C', 60], ['A', 57]];
  let PT = null;
  function practiceView() {
    if (!PT) PT = { stage: 0, left: STAGES[0].mins * 60, running: false, last: 0, speed: 1, drone: false, droneM: 58, metro: false, bpm: 72, practised: 0 };
    const st = STAGES[PT.stage];
    const mm = Math.floor(PT.left / 60), ss = Math.floor(PT.left % 60);
    $('#view').innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-go="#log">← Logbook</button></div>
      <div class="card timer"><h2>⏱️ My 20-minute practice – the “5-5-10 rule”</h2>
        <div class="t-stages">${STAGES.map((s, i) => `<span class="${i < PT.stage ? 'done' : i === PT.stage ? 'now' : ''}">${i < PT.stage ? '✅' : s.e} ${i + 1}. ${s.n} <small>${s.mins} min</small></span>`).join('')}</div>
        <div class="t-clock" id="t-clock">${mm}:${String(ss).padStart(2, '0')}</div>
        <h3>${st.e} ${st.n}</h3><ul class="t-tips">${st.tips.map(t => `<li>${t}</li>`).join('')}</ul>
        ${st.drone ? `<div class="t-tool"><b>🎵 Drone</b> – play long tones in tune with it <select id="t-dnote">${DRONES.map(([l, m]) => `<option value="${m}" ${PT.droneM === m ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="btn ${PT.drone ? 'primary' : 'ghost'}" id="t-drone">${PT.drone ? '■ Stop drone' : '▶ Start drone'}</button></div>` : ''}
        ${st.metro ? `<div class="t-tool"><b>🥁 Metronome</b> <input type="range" id="t-bpm" min="40" max="160" value="${PT.bpm}"> <span id="t-bpmv">${PT.bpm}</span> bpm <button class="btn ${PT.metro ? 'primary' : 'ghost'}" id="t-metro">${PT.metro ? '■ Stop' : '▶ Start'}</button></div>` : ''}
        <div class="pal-row"><button class="btn primary big" id="t-go">${PT.running ? '⏸ Pause' : PT.left < st.mins * 60 ? '▶ Carry on' : '▶ Start'}</button><button class="btn ghost" id="t-next">⏭ Next part</button><button class="btn ghost" id="t-reset">↺ Start again</button>
        ${A.TEACHER ? `<button class="btn ghost" id="t-fast">⏩ Demo speed${PT.speed > 1 ? ' (on)' : ''}</button>` : ''}</div>
        <p class="small muted">When all three parts are done, today is ticked off in your practice tracker automatically.</p></div>`;
    A.bindGo();
    const tickClock = () => {
      if (!PT.running) return;
      const now = Date.now(), dt = (now - PT.last) / 1000 * PT.speed; PT.left -= dt; PT.practised += dt; PT.last = now;
      if (PT.left <= 0) return nextStage();
      const c = $('#t-clock'); if (c) c.textContent = `${Math.floor(PT.left / 60)}:${String(Math.floor(PT.left % 60)).padStart(2, '0')}`;
    };
    if (ptIv) clearInterval(ptIv);
    ptIv = setInterval(tickClock, 250);
    cleanup.push(() => { clearInterval(ptIv); ptIv = null; stopDrone(); stopMetro(); if (PT) PT.running = false; });
    $('#t-go').onclick = () => { Sound.unlock(); PT.running = !PT.running; PT.last = Date.now(); if (PT.running) chime(1); leaveKeep(); };
    $('#t-next').onclick = () => nextStage();
    $('#t-reset').onclick = () => { stopDrone(); stopMetro(); PT = null; leaveKeep(); };
    const f = $('#t-fast'); if (f) f.onclick = () => { PT.speed = PT.speed > 1 ? 1 : 30; leaveKeep(); };
    const dn = $('#t-dnote'); if (dn) dn.onchange = () => { PT.droneM = +dn.value; if (PT.drone) startDrone(); };
    const db = $('#t-drone'); if (db) db.onclick = () => { Sound.unlock(); PT.drone ? stopDrone() : startDrone(); leaveKeep(); };
    const br = $('#t-bpm'); if (br) br.oninput = () => { PT.bpm = +br.value; $('#t-bpmv').textContent = PT.bpm; if (PT.metro) startMetro(); };
    const mb = $('#t-metro'); if (mb) mb.onclick = () => { Sound.unlock(); PT.metro ? stopMetro() : startMetro(); leaveKeep(); };
  }
  // re-draw the timer screen without stopping the drone/metronome
  function leaveKeep() { practiceView(); }
  let droneOn = false, metroIv = null, ptIv = null;
  function startDrone() { Sound.stop(); Sound.tone(PT.droneM, 0, 900, { vol: 0.2, sustain: 0.95, wave: 'sine' }); Sound.tone(PT.droneM - 12, 0, 900, { vol: 0.12, sustain: 0.95, wave: 'sine' }); PT.drone = droneOn = true; }
  function stopDrone() { if (droneOn) Sound.stop(); droneOn = false; if (PT) PT.drone = false; }
  function startMetro() { stopMetro(); let k = 0; PT.metro = true; const beat = () => { Sound.tick(0, k % 4 === 0, 0.4); k++; }; beat(); metroIv = setInterval(beat, 60000 / PT.bpm); }
  function stopMetro() { if (metroIv) clearInterval(metroIv); metroIv = null; if (PT) PT.metro = false; }
  function chime(n) { try { for (let i = 0; i < n; i++) Sound.tone(84, i * 0.25, 0.2, { vol: 0.3 }); } catch (e) {} }
  function nextStage() {
    stopDrone(); stopMetro();
    if (PT.stage >= STAGES.length - 1) return finishPractice();
    PT.stage++; PT.left = STAGES[PT.stage].mins * 60; PT.last = Date.now(); chime(2);
    practiceView();
  }
  function finishPractice() {
    const S = A.S, wk = A.weekKey(new Date()), di = (new Date().getDay() + 6) % 7, real = PT.practised >= 15 * 60;
    if (!real) {
      PT.running = false; stopDrone(); stopMetro();
      A.modal(`<h2>Finish early?</h2><p>You’ve practised for <b>${Math.max(1, Math.round(PT.practised / 60))} minute${PT.practised < 90 ? '' : 's'}</b> with the timer. Practise for at least 15 of the 20 minutes and the timer ticks today off for you.</p>`, [{ label: 'Keep going', primary: true, run: () => practiceView() }, { label: 'Stop for today', run: () => { PT = null; A.go('#log'); } }]);
      return;
    }
    const P = S.practice[wk] || (S.practice[wk] = { days: [0, 0, 0, 0, 0, 0, 0], focus: '' });
    const already = !!P.days[di];
    P.days[di] = 1; S.sessions = (S.sessions || 0) + 1; if (!already) A.earn(15);
    A.save(); PT = null; stopDrone(); stopMetro(); chime(3); A.celebrate();
    A.modal(`<div class="gear-pop">🏅</div><h2>20 minutes done!</h2><p>Warm-up, skill builder and music &amp; fun – brilliant training. Today is ticked off in your practice tracker.</p>${already ? '' : '<p class="coin-win">+15 🪙 coins</p>'}<p class="small">Practice sessions with the timer: <b>${S.sessions}</b></p>`, [{ label: 'Back to my logbook', primary: true, run: () => A.go('#log') }]);
  }

  /* =================================================================
     PRINTABLE LOGBOOK
     ================================================================= */
  function printLogbook() {
    const S = A.S, LEVELS = A.LEVELS;
    const tick = b => b ? '☑' : '☐';
    const weeks = Object.keys(S.practice).sort();
    const body = `<h1>The Musical Mountain Climb – my logbook</h1><p class="sub">Pupil Practice &amp; Progress Logbook · printed ${niceDate(today())}</p>
      <div class="sec"><h2>Climber’s passport</h2><p><b>Climber’s name:</b> ${esc(S.passport.name || '')} &nbsp; <b>Instrument:</b> ${esc(S.passport.instrument || (Avatar.BY[S.myInst] ? Avatar.BY[S.myInst].name : ''))} &nbsp; <b>School / band:</b> ${esc(S.passport.school || '')}</p></div>
      ${LEVELS.map(L => {
        const camps = L.stages.map(s => `<div class="tick">${tick(A.mastered(s.id))} ${esc(s.title)} <small>(${s.kind === 'aural' ? 'aural' : s.kind === 'mixed' ? 'theory & aural' : 'theory'})</small></div>`).join('');
        const side = list(L.n).map(t => `<div class="tick">${tick(t.done)} ${esc(t.title)}</div>`).join('');
        const prac = Content.CHECKLIST[L.id].map((t, i) => `<div class="tick">${tick(S.checklist[L.id + '-' + i])} ${esc(t)}</div>`).join('');
        const perfs = PERF[L.id].map((t, i) => { const es = S.perf.filter(p => p.lid === L.id && p.i === i); return `<div class="tick">${tick(es.length)} ${esc(t)}${es.map(p => ` – ${niceDate(p.date)}: ${esc(p.what)}`).join('')}</div>`; }).join('');
        const cp = S.checkpoints[L.id];
        const c = S.comps[L.id];
        return `<div class="sec" style="--c:${L.colour}"><h2>Level ${L.n}: ${L.name} <small>${A.TEACHER ? '(' + L.when + ') · ' : ''}Gear: ${L.gear.n}</small></h2>
          <div class="grid"><div><h3>On my instrument</h3>${prac}</div><div><h3>Theory &amp; aural camps</h3>${camps}</div>
          <div><h3>Side trails</h3>${side}</div><div><h3>Performance</h3>${perfs}</div></div>
          <p class="tick">${tick(cp && cp.passed)} <b>Level ${L.n} test</b>${cp ? ` – best ${cp.best}/10` : ''}${L.badge ? ` &nbsp; ${tick(cp && cp.passed)} <b>${esc(L.badgeText)}</b>` : ''}</p>
          ${c && c.notes && c.notes.length ? `<h3>My composition: ${esc(c.title || 'Untitled')}</h3>${scoreSVG(L.id, { print: true })}` : ''}
          <p>${(() => { const so = A.signOff(L.n); return (so.practical ? `<span class="stamp">PRACTICAL LEVEL ${L.n} TEST PASSED – ${niceDate(so.practical.date)} – Teacher: ${esc(so.practical.by)}</span>` : `PRACTICAL LEVEL ${L.n} TEST PASSED — Date: ____/____/______ &nbsp; Teacher: ________________`) + '<br><br>' +
            (so.perf ? `<span class="stamp">PERFORMANCE COMPLETED – ${niceDate(so.perf.date)} – Teacher: ${esc(so.perf.by)}</span>` : `PERFORMANCE COMPLETED — Date: ____/____/______ &nbsp; Teacher: ________________`); })()}</p>
          <p class="tick">${tick(A.levelPassed(L.n))} <b>LEVEL ${L.n} COMPLETE</b> (checkpoint + practical test + performance)</p></div>`;
      }).join('')}
      <div class="sec"><h2>Weekly practice tracker &amp; teacher notes</h2>${weeks.length ? `<table><tr><th>Week of</th><th>Days (Mon–Sun)</th><th>Focus piece / skill</th><th>Teacher’s top tip</th><th>Initials</th></tr>${weeks.map(k => { const w = S.practice[k]; return `<tr><td>${niceDate(k)}</td><td>${(w.days || []).map(d => d ? '✔' : '·').join(' ')}</td><td>${esc(w.focus || '')}</td><td>${esc(w.tip || '')}</td><td>${esc(w.tipBy || '')}</td></tr>`; }).join('')}</table>` : '<p>No weeks ticked yet.</p>'}</div>
      ${S.perf.filter(p => p.i === -1).length ? `<div class="sec"><h2>Other performances</h2>${S.perf.filter(p => p.i === -1).map(p => `<div class="tick">🎟️ ${niceDate(p.date)} – ${esc(p.what)} ${p.feel || ''}</div>`).join('')}</div>` : ''}
      <p class="foot">EVERY GREAT MUSICIAN STARTS AT BASE CAMP — KEEP CLIMBING!</p>`;
    printWin('My Musical Mountain Climb logbook', body);
  }

  /* ================= LEVEL 1 BOOKS (the practical exercises, from Rachel's & the teacher's Unit 1 sheets) =================
     Notes are written pitch. "B4w" = B4 semibreve, "h" minim, "q" crotchet; "-w" etc. = rest; "|" = barline. */
  const BOOK_WW = {
    title: 'Woodwind', notes: [
      { id: 'ex1', name: 'Ex. 1', cap: 'The note B', m: 'B4w|-w|B4w|-w|B4w|-w|B4w|-w' },
      { id: 'ex2', name: 'Ex. 2', cap: 'The note A', m: 'A4w|-w|A4w|-w|A4w|-w|A4w' },
      { id: 'ex3', name: 'Ex. 3', cap: 'The note G', m: 'G4w|-w|G4w|-w|G4w|-w|G4w' },
      { id: 'ex4', name: 'Ex. 4', m: 'G4w|-w|B4w|-w|A4w|-w|G4w' },
      { id: 'ex5', name: 'Ex. 5', m: 'B4w|-w|A4w|-w|G4w|-w|G4w' },
      { id: 'ex6', name: 'Ex. 6', m: 'G4h G4h|-w|A4h A4h|-w|B4h B4h|-w|G4h G4h' },
      { id: 'ex7', name: 'Ex. 7', m: 'G4h A4h|B4h A4h|G4w|G4h A4h|B4h A4h|G4w' },
      { id: 'ex8', name: 'Ex. 8', m: 'G4q G4q G4q G4q|-w|A4q A4q A4q A4q|-w|B4q B4q B4q B4q|G4w' },
      { id: 'ex9', name: 'Ex. 9', title: 'Hot Cross Buns', m: 'B4h A4h|G4w|B4h A4h|G4w|G4q G4q G4q G4q|A4q A4q A4q A4q|B4h A4h|G4w' },
      { id: 'ex10', name: 'Ex. 10', m: 'G4q G4q G4q A4q|B4h A4h|G4q B4q A4q A4q|G4w|G4q G4q G4q A4q|B4h A4h|G4q B4q A4q A4q|G4w' },
      { id: 'ex11', name: 'Ex. 11', cap: 'The note C', m: 'C5w' },
      { id: 'ex12', name: 'Ex. 12', title: 'CBB’s', m: 'C5h B4h|C5q B4q C5h|C5q B4q A4q B4q|C5w|C5h B4h|C5q B4q A4h|G4q G4q A4q B4q|C5h C5h' },
      { id: 'ex13', name: 'Ex. 13', cap: 'The note D', m: 'D5w', labels: ['D'] },
      { id: 'ex14', name: 'Ex. 14', m: 'B4q A4q G4q A4q|B4q B4q B4h|A4q A4q A4h|B4q D5q D5h|B4q A4q G4q A4q|B4q B4q B4h|A4q A4q B4q A4q|G4w' },
      { id: 'ex15', name: 'Ex. 15', m: 'B4q D5q D5q D5q|B4q C5q C5q C5q|A4q B4q B4q B4q|A4q G4h G4q|C5q C5q C5q G4q|A4q A4q G4h' },
      { id: 'ex16', name: 'Ex. 16', m: 'G4h D5h|G4h D5h|G4h D5h|G4w' },
      { id: 'ex17', name: 'Ex. 17', title: 'Mountain Waltz', cap: 'New: the dotted minim lasts 3 beats – count 1 2 3', time: [3, 4], m: 'G4q B4q D5q|D5h.|C5q B4q A4q|B4h.|B4q C5q D5q|C5h B4q|A4q B4q A4q|G4h.' }
    ], key: 'F4', tonic: 'G4'
  };
  const BOOK_BR = {
    title: 'Brass', notes: [
      { id: 'ex1', name: 'Ex. 1', cap: 'The note C', v: 'valves (0)', m: 'C4w|-w|C4w|-w|C4w|-w|C4w|-w' },
      { id: 'ex2', name: 'Ex. 2', cap: 'The note D', v: 'valves (1 & 3)', m: 'D4w|-w|D4w|-w|D4w|-w|D4w' },
      { id: 'ex3', name: 'Ex. 3', cap: 'The note E', v: 'valves (1 & 2)', m: 'E4w|-w|E4w|-w|E4w|-w|E4w' },
      { id: 'ex4', name: 'Ex. 4', m: 'C4w|-w|E4w|-w|D4w|-w|C4w' },
      { id: 'ex5', name: 'Ex. 5', m: 'E4w|-w|D4w|-w|C4w|-w|C4w' },
      { id: 'ex6', name: 'Ex. 6', m: 'C4h C4h|-w|D4h D4h|-w|E4h E4h|-w|C4h C4h' },
      { id: 'ex7', name: 'Ex. 7', m: 'C4h D4h|E4h D4h|C4w|C4h D4h|E4h D4h|C4w' },
      { id: 'ex8', name: 'Ex. 8', m: 'C4q C4q C4q C4q|-w|D4q D4q D4q D4q|-w|E4q E4q E4q E4q|C4w' },
      { id: 'ex9', name: 'Ex. 9', title: 'Hot Cross Buns', m: 'E4h D4h|C4w|E4h D4h|C4w|C4q C4q C4q C4q|D4q D4q D4q D4q|E4h D4h|C4w' },
      { id: 'ex10', name: 'Ex. 10', m: 'C4q C4q C4q D4q|E4h D4h|C4q E4q D4q D4q|C4w|C4q C4q C4q D4q|E4h D4h|C4q E4q D4q D4q|C4w' },
      { id: 'ex11', name: 'Ex. 11', cap: 'The note F', v: '1st valve', m: 'F4w' },
      { id: 'ex12', name: 'Ex. 12', m: 'F4h E4h|F4q E4q F4h|F4q E4q D4q E4q|F4w|F4h E4h|F4q E4q D4h|C4q C4q D4q E4q|F4h F4h' },
      { id: 'ex13', name: 'Ex. 13', cap: 'The note G', v: 'no valves', m: 'G4w' },
      { id: 'ex14', name: 'Ex. 14', m: 'E4q D4q C4q D4q|E4q E4q E4h|D4q D4q D4h|E4q G4q G4h|E4q D4q C4q D4q|E4q E4q E4h|D4q D4q E4q D4q|C4w' },
      { id: 'ex15', name: 'Ex. 15', m: 'C4q G4q G4q G4q|E4q F4q F4q F4q|D4q E4q E4q E4q|D4q C4h C4q|F4q F4q F4q C4q|D4q D4q C4h' },
      { id: 'ex16', name: 'Ex. 16', m: 'C4h G4h|C4h G4h|C4h G4h|C4w' },
      { id: 'ex17', name: 'Ex. 17', title: 'Mountain Waltz', cap: 'New: the dotted minim lasts 3 beats – count 1 2 3', time: [3, 4], m: 'C4q E4q G4q|G4h.|F4q E4q D4q|E4h.|E4q F4q G4q|F4h E4q|D4q E4q D4q|C4h.' }
    ], key: 'C4', tonic: 'C4'
  };
  /* ---- POPULAR TUNES YOU SHOULD KNOW (side trail on every level). Written once, for Brass (trumpet) in C;
     Woodwind is a fifth higher, Trombone & Tuba in bass clef. Add tunes to a level's list to make them appear.
     Notes: "C4q" crotchet, "h" minim, "w" semibreve, "e" quaver; add "." for dotted ("B3q." dotted crotchet); "-q" a rest. ---- */
  const TUNES = {
    1: [
      { id: 'ode', title: 'Ode to Joy', by: 'Beethoven (simple version)', key: 'C4', m: 'E4q E4q F4q G4q|G4q F4q E4q D4q|C4q C4q D4q E4q|E4q D4q D4h|E4q E4q F4q G4q|G4q F4q E4q D4q|C4q C4q D4q E4q|D4q C4q C4h' },
      { id: 'lightly', title: 'Lightly Row', by: 'Traditional', key: 'C4', m: 'G4q E4q E4h|F4q D4q D4h|C4q D4q E4q F4q|G4q G4q G4h|G4q E4q E4h|F4q D4q D4h|C4q E4q G4q G4q|C4w|D4q D4q D4q D4q|D4q E4q F4h|E4q E4q E4q E4q|E4q F4q G4h|G4q E4q E4h|F4q D4q D4h|C4q E4q G4q G4q|C4w' },
      { id: 'largo', title: 'Largo (“Goin’ Home”)', by: 'Dvořák – from the New World Symphony (simple version)', key: 'C4', m: 'E4q G4q G4h|E4q D4q C4h|D4q E4q G4q E4q|D4w|E4q G4q G4h|E4q D4q C4h|D4q E4q D4q C4q|C4w' }
    ],
    2: [
      { id: 'anthem', title: 'God Save the King', by: 'British national anthem', key: 'C4', time: [3, 4], m: 'C4q C4q D4q|B3q. C4e D4q|E4q E4q F4q|E4q. D4e C4q|D4q C4q B3q|C4h.|G4q G4q G4q|G4q. F4e E4q|F4q F4q F4q|F4q. E4e D4q|E4q F4e E4e D4e C4e|E4q. F4e G4q|A4e F4e E4q D4q|C4h.' },
      { id: 'macdonald', title: 'Old MacDonald Had a Farm', by: 'Traditional', key: 'F4', m: 'F4q F4q F4q C4q|D4q D4q C4h|A4q A4q G4q G4q|F4h. C4q|F4q F4q F4q C4q|D4q D4q C4h|A4q A4q G4q G4q|F4w' },
      { id: 'saints', title: 'When the Saints Go Marching In', by: 'Traditional (starts on the 2nd beat)', key: 'C4', m: '-q C4q E4q F4q|G4w|-q C4q E4q F4q|G4w|-q C4q E4q F4q|G4h E4h|C4h E4h|D4w|-q E4q E4q D4q|C4h. C4q|E4h G4q G4q|F4w|-h E4q F4q|G4h E4h|C4h D4h|C4w' }
    ],
    3: [   // brass range A3–D5
      { id: 'frere', title: 'Frère Jacques', by: 'Traditional French round', key: 'F4', m: 'F4q G4q A4q F4q|F4q G4q A4q F4q|A4q Bb4q C5h|A4q Bb4q C5h|C5e D5e C5e Bb4e A4q F4q|C5e D5e C5e Bb4e A4q F4q|F4q C4q F4h|F4q C4q F4h' },
      { id: 'yankee', title: 'Yankee Doodle', by: 'Traditional', key: 'F4', m: 'F4q F4q G4q A4q|F4q A4q G4q C4q|F4q F4q G4q A4q|F4h E4h|F4q F4q G4q A4q|Bb4q A4q G4q F4q|E4q C4q D4q E4q|F4h F4h' },
      { id: 'birthday', title: 'Happy Birthday', by: 'Traditional (starts on the 3rd beat)', key: 'F4', time: [3, 4], m: '-h C4e C4e|D4q C4q F4q|E4h C4e C4e|D4q C4q G4q|F4h C4e C4e|C5q A4q F4q|E4q D4q Bb4e Bb4e|A4q F4q G4q|F4h.' },
      { id: 'skye', title: 'Skye Boat Song', by: 'Traditional Scottish', key: 'G4', time: [3, 4], m: 'D4q. E4e D4q|G4h G4q|A4q. B4e A4q|D5h.|B4q. A4e B4q|E4h E4q|D4h._|D4h.|D4q. E4e D4q|G4h G4q|A4q. B4e A4q|D5h.|B4q. A4e B4q|E4h E4q|G4h._|G4h.|B4q. G4e B4q|B4h.|A4q. E4e A4q|A4h.|G4q. E4e G4q|G4h F#4q|E4h._|E4h.|B4q. G4e B4q|B4h.|A4q. E4e A4q|A4h.|G4q. E4e G4q|G4h F#4q|E4h.|D4h.|D4q. E4e D4q|G4h G4q|A4q. B4e A4q|D5h.|B4q. A4e B4q|E4h E4q|D4h._|D4h.|D4q. E4e D4q|G4h G4q|A4q. B4e A4q|D5h.|B4q. A4e B4q|E4h E4q|G4h._|G4h.' }
    ],
    4: [   // brass range G3–E5
      { id: 'minuet', title: 'Minuet', by: 'Christian Petzold (once thought to be by Bach)', key: 'C4', time: [3, 4], m: 'G4q C4e D4e E4e F4e|G4q C4q C4q|A4q F4e G4e A4e B4e|C5q C4q C4q|F4q G4e F4e E4e D4e|E4q F4e E4e D4e C4e|B3q C4e D4e E4e C4e|D4h.|G4q C4e D4e E4e F4e|G4q C4q C4q|A4q F4e G4e A4e B4e|C5q C4q C4q|F4q G4e F4e E4e D4e|E4q F4e E4e D4e C4e|D4q E4e D4e C4e B3e|C4h.' },
      { id: 'auld', title: 'Auld Lang Syne', by: 'Traditional Scottish (starts on the 4th beat)', key: 'F4', m: '-h. C4q|F4q. F4e F4q A4q|G4q. F4e G4q A4q|F4q. F4e A4q C5q|D5h. D5q|C5q. A4e A4q F4q|G4q. F4e G4q A4q|F4q. D4e D4q C4q|F4h. -q' },
      { id: 'spring', title: 'Spring', by: 'Vivaldi – from The Four Seasons (theme, simplified; starts on the 4th beat)', key: 'C4', m: '-h. C4q|E4q E4q E4q D4e C4e|G4h. G4e F4e|E4q E4q E4q D4e C4e|G4h. G4e F4e|E4q F4e G4e F4q E4q|D4h. C4q|E4q E4q E4q D4e C4e|G4h. G4e F4e|E4q E4q E4q D4e C4e|G4h. G4e F4e|E4q F4e G4e F4q E4q|D4h C4h' },
      { id: 'wenceslas', title: 'Good King Wenceslas', by: 'Traditional carol', key: 'F4', m: 'F4q F4q F4q G4q|F4q F4q C4h|D4q C4q D4q E4q|F4h F4h|F4q F4q F4q G4q|F4q F4q C4h|D4q C4q D4q E4q|F4h F4h|C5q Bb4q A4q G4q|A4q G4q F4h|D4q C4q D4q E4q|F4h F4h|C4q C4q D4q E4q|F4q F4q G4h|C5q Bb4q A4q G4q|F4h Bb4h|F4w' }
    ]
  };
  // How each instrument's copy of a tune is made from the Brass copy
  const TUNE_FAM = {
    woodwind: { title: 'Woodwind', who: 'Flute and saxophone', clef: 'treble', T: 0, shift: 7 },
    brass: { title: 'Brass', who: 'Trumpet', clef: 'treble', T: 2, shift: 0 },
    clarinet: { title: 'Clarinet', who: 'Clarinet', clef: 'treble', T: 2, shift: 0 },
    horn: { title: 'Horn', who: 'Horn in F', clef: 'treble', T: 7, shift: 0 },
    low: { title: 'Trombone & Tuba', who: 'Trombone and tuba (bass clef, concert pitch)', clef: 'bass', T: 0, shift: -14 },
    tuned: { title: 'Tuned Percussion', who: 'Glockenspiel and xylophone', clef: 'treble', T: 0, shift: 7 }
  };
  const DUR = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
  function parseBars(m, conv, fill = x => x) {
    return m.split('|').map(bar => {
      let toks = bar.trim().split(/\s+/), rs = false, re = false;
      if (toks[0] === '{:') { rs = true; toks.shift(); }
      if (toks[toks.length - 1] === ':}') { re = true; toks.pop(); }
      const notes = toks.map(t => {
        let [nt, lab] = t.split('~'), dyn; [nt, dyn] = nt.split('!'); const slurE = nt.endsWith(')'); if (slurE) nt = nt.slice(0, -1); const slurS = nt.endsWith('('); if (slurS) nt = nt.slice(0, -1);
        const tie = nt.endsWith('_'); if (tie) nt = nt.slice(0, -1);
        const x = /^(-|[A-G](?:#|b)?-?\d)([whqes])(\.?)$/.exec(nt); if (!x) throw new Error('Bad note ' + t);
        const d = DUR[x[2]] * (x[3] ? 1.5 : 1);
        const o = x[1] === '-' ? { rest: true, d } : { p: conv(x[1]), d };
        if (lab) o.label = fill(lab);
        if (tie) o.tie = true;
        if (slurS) o.slurS = true; if (slurE) o.slurE = true;
        if (dyn) o.dyn = dyn;
        return o;
      });
      if (rs) notes.repStart = true; if (re) notes.repEnd = true;
      return notes;
    });
  }
  // the bars in the order they are played (repeats written out)
  function playOrder(bars) {
    const out = []; let from = 0;
    bars.forEach((b, i) => { if (b.repStart) from = i; out.push(b); if (b.repEnd) { out.push(...bars.slice(from, i + 1)); from = i + 1; } });
    return out;
  }
  /* LEVEL 2 BOOK – from the teacher's "Unit 2 Brass" sheet, written for Brass in C.
     {A4} in a title/caption/label becomes that note's name for each instrument (e.g. B♭ for trumpet, F for flute). */
  const BOOK2 = [
    { id: 'a', name: 'New note', cap: 'The note {A4}', key: 'F4', m: 'A4w~{A4}' },
    { id: 'ex1', name: 'Ex. 1', title: 'Reaching the higher notes', key: 'C4', m: 'C4h D4h|E4h F4h|G4h G4h|G4h A4h|G4h F4h|E4h D4h|C4w' },
    { id: 'ex2', name: 'Ex. 2', title: 'Au Clair de la Lune', key: 'F4', m: 'F4q F4q F4q G4q|A4h G4h|F4q A4q G4q G4q|F4w|F4q F4q F4q G4q|A4h G4h|F4q A4q G4q G4q|F4w' },
    { id: 'ex3', name: 'Ex. 3', title: 'London Bridge Is Falling Down', key: 'C4', m: 'G4q A4q G4q F4q|E4q F4q G4h|D4q E4q F4h|E4q F4q G4h|G4q A4q G4q F4q|E4q F4q G4h|D4h G4h|E4q C4h.' },
    { id: 'ex4', name: 'Ex. 4', title: 'Twinkle Twinkle (Mozart)', key: 'C4', m: 'C4q C4q G4q G4q|A4q A4q G4h|F4q F4q E4q E4q|D4q D4q C4h|G4q G4q F4q F4q|E4q E4q D4h|G4q G4q F4q F4q|E4q E4q D4h|C4q C4q G4q G4q|A4q A4q G4h|F4q F4q E4q E4q|D4q D4q C4h' },
    { id: 'ex5', name: 'Ex. 5', title: 'Jingle Bells', key: 'C4', m: 'E4q E4q E4h|E4q E4q E4h|E4q G4q C4q D4q|E4w|F4q F4q F4q F4q|F4q E4q E4q E4q|E4q D4q D4q E4q|D4h G4h|E4q E4q E4h|E4q E4q E4h|E4q G4q C4q D4q|E4w|F4q F4q F4q F4q|F4q E4q E4q E4q|G4q G4q F4q D4q|C4w' },
    { id: 'ex6', name: 'Ex. 6', title: 'Clap the rhythm, count and tap your foot', cap: 'Clap it first, then play it', key: 'C4', m: 'E4e~1 E4e~& E4e~2 E4e~& E4q~3 E4q~4|E4e~1 E4e~& E4e~2 E4e~& E4q~3 -q~4|E4e~1 E4e~& E4q~2 E4e~3 E4e~& E4q~4|E4e~1 E4e~& E4e~2 E4e~& E4q~3 -q~4' },
    { id: 'ex7', name: 'Ex. 7', title: 'Clap the rhythm, count and tap your foot', cap: 'Clap it first, then play it', key: 'C4', m: 'C4e~1 C4e~& C4e~2 C4e~& C4q~3 C4q~4|C4e~1 C4e~& C4e~2 C4e~& C4q~3 -q~4|C4e~1 C4e~& C4q~2 C4e~3 C4e~& C4q~4|C4e~1 C4e~& C4e~2 C4e~& C4q~3 -q~4' },
    { id: 'ex8', name: 'Ex. 8', title: 'Skip to My Lou', key: 'C4', m: 'E4q E4e E4e C4q C4q|E4q E4e E4e G4h|D4q D4e D4e B3q B3q|D4q D4e D4e F4q -q|E4q E4e E4e C4q C4q|E4q E4e E4e G4q -q|D4q E4e F4e E4q D4q|C4h C4q -q' },
    { id: 'ex9', name: 'Ex. 9', title: 'New rhythm: the dotted crotchet', cap: 'Clap the rhythm, count and tap your foot', key: 'F4', m: 'F4q.~1 F4e~& F4q.~2 F4e~&|F4q~1 F4q~2 F4q~3 F4q~4|F4q.~1 F4e~& F4q.~2 F4e~&|F4q~1 F4q~2 F4q~3 F4q~4|F4q.~1 F4e~& F4q.~2 F4e~&|F4q~1 F4q~2 F4q~3 F4q~4' },
    { id: 'ex10', name: 'Ex. 10', cap: 'Now play the dotted crotchet', key: 'F4', m: 'F4q. G4e A4q. G4e|F4q G4q A4q G4q|F4q. G4e A4q. G4e|F4w' },
    { id: 'ex11', name: 'Ex. 11', title: 'Shepherd’s Hey', cap: 'Play each part twice – look for the repeat signs', key: 'C4', m: 'E4e F4e G4e E4e F4q F4q|E4e F4e G4e E4e D4q D4q|E4e F4e G4e E4e F4q E4e F4e|G4q G4q C4h :}|{: E4q C4q F4q. D4e|E4q C4q D4h|E4e F4e G4e E4e F4q E4e F4e|G4q G4q C4h :}' },
    { id: 'ex12', name: 'Ex. 12', key: 'C4', m: 'C4e C4e C4e C4e D4e D4e D4e D4e|E4e E4e E4e E4e F4h|G4e G4e G4e G4e A4e A4e A4e A4e|G4e G4e G4e F4e E4h|C4e D4e E4e F4e C4h' },
    { id: 'bb', name: 'New note', cap: 'The note {Bb4}', key: 'Bb4', m: 'Bb4w~{Bb4}' },
    { id: 'ex13', name: 'Ex. 13', title: '{Bb4} Ready', key: 'F4', m: 'F4q F4q F4q. G4e|A4q A4q Bb4q Bb4q|A4q F4q F4q F4q|G4q C4q C4q C4q|F4q F4q F4q. G4e|A4q Bb4q Bb4q Bb4q|A4q F4q G4q. A4e|F4h F4h' },
    { id: 'ex14', name: 'Ex. 14', title: 'Exercise on {Bb4}', key: 'Bb4', m: 'Bb4q A4q Bb4q A4q|A4q G4q A4q G4q|G4q F4q G4q F4q|Bb4q. Bb4e Bb4h' }
  ];
  /* LEVEL 3 BOOK – written like Level 2 (Brass in C) and converted for each family.
     only: […] limits an item to some families. ( and ) after a note mark the start and end of a slur. */
  const BOOK3 = [
    { id: 'wu1', name: 'Warm up 1', title: 'Long notes', cap: 'Big breath in the rest – keep each note steady for all 4 beats', key: 'C4',
      m: 'C4w|-w|B3w|-w|Bb3w|-w|A3w|-w' },
    { id: 'wu2', name: 'Warm up 2', title: 'Lip slurs', cap: 'Change note without tonguing', key: 'C4', only: ['brass', 'horn', 'low'],
      m: 'C4h( G4h)|C4h( G4h)|C4h( G4h)|C4h( G4h|C5w)' },
    { id: 'wu2', name: 'Warm up 2', title: 'Octaves', cap: 'Slur up to the high note: G, then F♯, F and E', key: 'C4', only: ['woodwind'],
      m: 'C4h( C5h)|C4h( C5h)|C4h( C5h)|B3h( B4h)|Bb3h( Bb4h)|A3h( A4h)|C4w' },
    { id: 'ex1', name: 'Ex. 1', title: 'Reaching even higher', cap: 'New notes: {B4} and {C5}', key: 'C4', only: ['brass', 'horn', 'woodwind', 'low'],
      m: 'G4h A4h|B4h A4h|B4h C5h|B4w|C5h B4h|A4h G4h|A4h B4h|C5w' },
    { id: 'branle', name: 'Ex. 2', title: 'Branle des Sabots', cap: 'Traditional French, 1589 – the “clog dance”: the three short notes near the end are the dancers stamping their clogs!', key: 'F4',
      m: '{: F4h!f F4h|G4e F4e E4e D4e E4q C4q|D4q D4q C4q F4q|F4q E4q F4q -q :}|G4e F4e E4e D4e E4q C4q|G4e F4e E4e D4e E4q C4q|C4q -q C4q -q|C4q -q -h|F4h F4h|G4e F4e E4e D4e E4q C4q|D4q D4q C4q F4q|F4q E4q F4h' },
    { id: 'aura', name: 'Ex. 2', title: 'Aura Lee (Love Me Tender)', cap: 'George R. Poulton, 1861 – smooth and singing', key: 'F4',
      m: 'C4q F4q E4q F4q|G4q D4q G4h|F4q E4q D4q E4q|F4w|C4q F4q E4q F4q|G4q D4q G4h|F4q E4q D4q E4q|F4w|A4q A4q A4q A4q|A4q A4q A4h|A4q G4q F4q G4q|A4w|A4q A4q Bb4q A4q|G4q D4q G4h|F4q E4q A4q. G4e|F4w' },
    { id: 'itsme', name: 'Ex. 3', title: 'It’s Me, O Lord', cap: 'Spiritual – starts on an upbeat (count 1 2 3, play on 4). Bounce the dotted rhythms: long-short, long-short. D.C. = go back to the start and play it again', key: 'C4', dc: true,
      m: 'E4q!mf|E4e. E4s E4q E4e. E4s C4q|E4e. D4s C4q C4h|C4e. C4s D4q C4q D4e. E4s|E4q E4h.|E4e. E4s E4q E4e. E4s C4q|E4e. D4s C4q C4h|C4e. C4s D4q C4q D4e. D4s|C4q C4h C4e. D4s|E4e. D4s E4e. D4s E4e. D4s E4e. D4s|E4e. D4s E4e. D4s C4h|C4e. C4s D4q C4q D4e. E4s|E4q E4h C4e. D4s|E4e. D4s E4e. D4s E4e. D4s E4e. D4s|E4e. D4s E4e. D4s C4h|C4e. C4s D4q C4q D4e. D4s|C4q C4h' },
    { id: 'wishyou', name: 'Ex. 5', title: 'We Wish You a Merry Christmas', cap: 'Traditional English carol – start on the upbeat: count 1 2 then play on 3', key: 'F4', time: [3, 4],
      m: 'C4q!mf|F4q F4e G4e F4e E4e|D4q D4q D4q|G4q G4e A4e G4e F4e|E4q C4q C4q|A4q A4e Bb4e A4e G4e|F4q D4q C4e C4e|D4q G4q E4q|F4h C4q|F4q!f F4q F4q|E4h E4q|F4q E4q D4q|C4h G4q|A4q G4q F4q|C5q C4q C4e C4e|D4q G4q E4q|F4h.' },
    { id: 'housetop', name: 'Ex. 6', title: 'Up on the Housetop', cap: 'Benjamin Hanby, 1864 – loud and jolly for the “Ho, ho, ho!”', key: 'C4',
      m: 'G4q!mf G4q A4q G4q|E4q C4q E4q G4q|A4q A4q G4q E4q|D4q E4q D4h|G4q G4q A4q G4q|E4q C4q E4q G4q|A4q A4q G4q E4q|D4q E4q C4h|F4q!f F4q A4h|E4q E4q G4h|D4q D4q G4h|E4q E4q C4h|G4q!mf G4q A4q G4q|E4q C4q E4q G4q|A4q A4q G4q E4q|D4q E4q C4h' }
  ];
  function book2For(key, lv = 2) {
    const f = TUNE_FAM[key]; if (!f) return null;
    const conv = p => f.shift ? shiftP(p, f.shift) : p;
    const fill = str => str && str.replace(/\{([A-G](?:#|b)?-?\d)\}/g, (_, p) => nice(conv(p).replace(/-?\d+$/, '')));
    let exNo = 0;   // in Level 3 some exercises are only for some instruments, so number the ones each instrument has
    const ex = (lv === 3 ? BOOK3 : BOOK2).filter(t => !t.only || t.only.includes(key)).map(t => (lv === 3 && /^Ex\. /.test(t.name) ? Object.assign({}, t, { name: 'Ex. ' + (++exNo) }) : t)).map(t => { const bars = parseBars(t.m, conv, fill); return { id: t.id, name: t.name, title: fill(t.title), cap: fill(t.cap), time: t.time || [4, 4], bars, play: t.dc ? playOrder(bars).concat(playOrder(bars)) : playOrder(bars), dc: t.dc, tonic: conv(t.key) }; });   // dc: D.C. – back to the start and play it all again
    return Object.assign({}, f, { key, ex, set: 'book', store: `book-l${lv}/${key}`, title: `Level ${lv} ${f.title}`, tonic: 'C4' });
  }
  const bookOf = (lid, key) => lid === 'l3' ? book2For(key, 3) : lid === 'l2' ? book2For(key) : bookFor(key);
  /* RHYTHM MASTER – short workouts on each level's new rhythms, all on one note the pupil knows.
     The count (1 & 2 & …) is worked out and printed under every note and rest. */
  const RHYTHMS = {
    1: [
      { id: 'r1', title: 'Crotchets and minims', m: 'C4q C4q C4h|C4h C4q C4q|C4q C4q C4q C4q|C4w' },
      { id: 'r2', title: 'Counting the rests', m: 'C4q -q C4q -q|C4h -h|-q C4q C4q C4q|C4w' },
      { id: 'r3', title: 'Long notes', m: 'C4w|C4h C4h|-h C4h|C4q C4q C4h|C4w' },
      { id: 'r4', title: 'Rhythm mix', m: 'C4q C4h C4q|C4q -q C4h|C4h C4q -q|C4w' }
    ],
    2: [
      { id: 'r1', title: 'Quaver pairs', m: 'C4e C4e C4q C4e C4e C4q|C4e C4e C4e C4e C4h|C4q C4e C4e C4q C4q|C4w' },
      { id: 'r2', title: 'Quavers and rests', m: 'C4e C4e C4e C4e C4q -q|-q C4e C4e C4e C4e C4q|C4e C4e C4q C4e C4e C4q|C4h -h' },
      { id: 'r3', title: 'The dotted crotchet', m: 'C4q. C4e C4h|C4q. C4e C4q C4q|C4q. C4e C4q. C4e|C4w' },
      { id: 'r4', title: 'Rhythm Master challenge', m: 'C4q. C4e C4e C4e C4q|C4e C4e C4q. C4e C4q|-q C4q. C4e C4q|C4q C4q C4h' }
    ],
    3: [   // Level 3's new rhythms (from the Level 3 book and pieces), mixed with Levels 1 and 2
      { id: 'r1', title: 'Dotted quaver and semiquaver', tip: 'Long-short, like a bouncing ball: count 1 (e &) a.',
        m: 'C4e. C4s C4e. C4s C4q C4q|C4e. C4s C4q C4h|C4q C4e. C4s C4q C4e. C4s|C4w' },
      { id: 'r2', title: 'Starting on an upbeat', tip: 'The first note comes on beat 4: count 1 2 3, then play.', dc: false,
        m: 'C4q|C4q C4q C4h|C4q. C4e C4q C4q|C4e. C4s C4q C4h|C4h.' },
      { id: 'r3', title: 'Three beats in a bar', tip: '3/4 time – count 1 2 3, like a waltz.', time: [3, 4],
        m: 'C4q C4e C4e C4q|C4h.|C4q. C4e C4q|C4e. C4s C4q C4q|C4h C4q|C4h.' },
      { id: 'r4', title: 'Two beats and quaver rests', tip: '2/4 time – count 1 & 2 &. Keep counting through the quaver rests.', time: [2, 4],
        m: 'C4e -e C4e C4e|C4e -e C4e C4e|C4e C4e C4e C4e|C4q -q|C4e. C4s C4e. C4s|C4q C4q|C4h' },
      { id: 'r5', title: 'Ties and off-beats', tip: 'A tie joins two notes into one long note – don\'t play the second one.', time: [2, 4],
        m: 'C4q C4q|C4e C4q.|C4h_|C4h|C4e C4e C4e C4e|C4e C4q.|C4q C4q|C4h' },
      { id: 'r6', title: 'Rhythm Master challenge', tip: 'Everything together!',
        m: 'C4e. C4s C4e C4e C4q. C4e|C4q -q C4e. C4s C4q|C4q C4h C4q_|C4e C4e C4e. C4s C4h|C4w' }
    ]
  };
  /* ABRSM GRADE 1 PIECES – written for Brass in C like the books and converted for every family. only: […] limits a piece to some families.
     The Cuckoo and All Night, All Day are our own versions of the traditional tunes. !mf / !f after a note = a dynamic under it. */
  const GRADE1 = {
    3: [
      { id: 'joke', title: 'Theme from A Musical Joke', by: 'Mozart · Allegro – p = quiet, f = loud', key: 'C4', time: [2, 4], only: ['brass', 'horn', 'low'],
        m: 'G4e!p G4e|G4e -e E4e E4e|E4e -e A4e A4e|A4e G4e F4e E4e|D4e -e E4e E4e|E4e -e C4e C4e|C4e -e F4e F4e|F4e E4e D4e C4e|A3e -e A4e!f A4e|G4e F4e E4e D4e|C4e -e G4e!p G4e|G4e -e E4e E4e|E4e -e A4e A4e|A4e G4e F4e E4e|D4e -e E4e E4e|E4e -e C4e C4e|C4e -e F4e F4e|F4e E4e D4e C4e|A3e -e A4e!f A4e|G4e F4e E4e D4e|C4q' },
      { id: 'cuckoo', title: 'The Cuckoo', by: 'Traditional · Moderato – can be played as a round: a 2nd player starts from the beginning when you reach the f', key: 'F4', only: ['brass', 'horn', 'low'],
        m: 'C4q!mf|F4q. F4e F4q A4q|F4h C4q A4q|G4q. F4e G4q A4q|F4h. C4q|F4q. F4e F4q A4q|F4h C4q A4q|G4q. F4e G4q A4q|F4h. C5q!f|A4h. C5q|A4h. C5q|Bb4q. A4e Bb4q C5q|A4h. C5q|A4h. C5q|A4h. C5q|Bb4q. A4e Bb4q C5q|A4h.' },
      { id: 'allnight', title: 'All Night, All Day', by: 'Spiritual · Gentle swing – the middle part comes once, then back to the start', key: 'F4', time: [2, 4], only: ['brass', 'horn', 'low'],
        m: 'C4h!mf|F4h|A4h|F4h|D4q F4q|F4e D4e F4e D4e|F4e F4q.|D4e( C4q.)|C4h|F4h|A4h|F4h|C5q A4q|A4e F4e G4e E4e|F4h_|F4h|C4q!mf D4q|F4q G4q|A4e( G4e) A4q|F4h|D4q!f F4q|F4e D4e F4e D4e|F4e F4q.|D4e( C4q.)|C4q!mf D4q|F4q G4q|A4e( G4e) A4q|F4h|C5q!f A4q|A4e F4e G4e E4e|F4h_|F4h|C4h!f|F4h|A4h|F4h|D4q F4q|F4e D4e F4e D4e|F4e F4q.|D4e( C4q.)|C4h|F4h|A4h|F4h|C5q A4q|A4e F4e G4e E4e|F4h_|F4h' }
    ]
  };
  const G1_FAMS = Object.keys(TUNE_FAM);
  /* DUETS (and four-part pieces) – our own arrangements of free tunes, written for Brass in C like the books and converted for every family.
     The pupil chooses which part to play; the app plays the others. */
  const DUETS = {
    1: [
      { id: 'ode', title: 'Ode to Joy', by: 'Beethoven – Part 2 plays long notes under the tune', key: 'C4',
        parts: [
          'E4q E4q F4q G4q|G4q F4q E4q D4q|C4q C4q D4q E4q|E4q D4q D4h|E4q E4q F4q G4q|G4q F4q E4q D4q|C4q C4q D4q E4q|D4q C4q C4h|E4q E4q F4q G4q|G4q F4q E4q D4q|C4q C4q D4q E4q|D4q C4q C4h',
          'C4w|D4h C4h|E4h G4h|G4w|C4w|D4h C4h|E4h G4h|F4h E4h|G4h C4h|G4w|E4h G4h|F4q E4q E4h'] },
      { id: 'lightly', title: 'Lightly Row', by: 'Traditional – Part 2 holds long notes while Part 1 plays the tune', key: 'C4',
        parts: [
          'G4q E4q E4h|F4q D4q D4h|C4q D4q E4q F4q|G4q G4q G4h|D4q D4q D4q D4q|D4q E4q F4h|E4q E4q E4q E4q|E4q F4q G4h|G4q E4q E4h|F4q D4q D4h|C4q E4q G4q G4q|C4w',
          'C4w|D4w|E4h C4h|D4w|F4w|D4w|C4w|C4h E4h|C4w|D4w|C4h E4h|E4w'] },
      { id: 'mary', title: 'Mary Had a Little Lamb', by: 'Traditional – listen to each other and finish together', key: 'C4',
        parts: [
          'E4q D4q C4q D4q|E4q E4q E4h|D4q D4q D4h|E4q G4q G4h|E4q D4q C4q D4q|E4q E4q E4q E4q|D4q D4q E4q D4q|C4w|E4q D4q C4q D4q|E4q E4q E4h|D4q D4q E4q D4q|C4w',
          'C4w|C4w|G4w|C4h E4h|C4w|G4w|F4h G4h|E4w|G4h E4h|C4w|F4h G4h|E4w'] }
    ],
    2: [
      { id: 'twinkle', title: 'Twinkle, Twinkle, Little Star', by: 'Traditional – Part 2 has a little dotted rhythm in bar 7', key: 'C4',
        parts: [
          'C4q C4q G4q G4q|A4q A4q G4h|F4q F4q E4q E4q|D4q D4q C4h|G4q G4q F4q F4q|E4q E4q D4h|G4q G4q F4q F4q|E4q E4q D4h|C4q C4q G4q G4q|A4q A4q G4h|F4q F4q E4q E4q|D4q D4q C4h',
          'C4h E4h|F4h E4h|D4h C4h|B3h C4h|E4h D4h|C4h B3h|E4q. E4e D4q D4q|C4q C4q B3h|C4q. D4e E4h|F4h E4h|D4h C4h|B3h C4h'] },
      { id: 'saints', title: 'When the Saints Go Marching In', by: 'Spiritual – Part 2 echoes the tune’s rhythm at the start of each line', key: 'C4',
        parts: [
          '-q C4q E4q F4q|G4h E4h|C4h E4h|D4w|-q E4q E4q D4q|C4h. C4q|E4h G4q G4q|F4w|-h E4q F4q|G4h E4h|C4h D4h|C4w',
          '-q C4q C4h|E4h C4h|E4h C4h|B3w|-q C4q C4q B3q|E4h. E4q|C4h E4h|A4w|-h C4q D4q|E4h C4h|E4h B3h|E4w'] },
      { id: 'macdonald', title: 'Old MacDonald Had a Farm', by: 'Traditional – Part 2 plays above the tune for the “moo moo” part', key: 'F4',
        parts: [
          'F4q F4q F4q C4q|D4q D4q C4h|A4q A4q G4q G4q|F4h. C4q|C4e C4e F4q F4h|C4e C4e F4q F4h|F4e F4e F4q F4e F4e F4q|F4e F4e F4e F4e F4h|F4q F4q F4q C4q|D4q D4q C4h|A4q A4q G4q G4q|F4w',
          'C4w|F4h E4h|F4h E4h|A4h. G4q|A4h A4h|A4w|A4h A4h|A4w|A4h A4h|F4h E4h|F4h E4h|A4w'] }
    ],
    3: [
      { id: 'frere', title: 'Frère Jacques (a round)', by: 'Traditional French round – Part 2 starts 2 bars after Part 1', key: 'F4', names: ['Part 1 – starts first', 'Part 2 – starts 2 bars later'],
        parts: [
          'F4q G4q A4q F4q|F4q G4q A4q F4q|A4q Bb4q C5h|A4q Bb4q C5h|C5e D5e C5e Bb4e A4q F4q|C5e D5e C5e Bb4e A4q F4q|F4q C4q F4h|F4q C4q F4h|C5e D5e C5e Bb4e A4q F4q|C5e D5e C5e Bb4e A4q F4q|F4q C4q F4h|F4q C4q F4h',
          '-w|-w|F4q G4q A4q F4q|F4q G4q A4q F4q|A4q Bb4q C5h|A4q Bb4q C5h|C5e D5e C5e Bb4e A4q F4q|C5e D5e C5e Bb4e A4q F4q|F4q C4q F4h|F4q C4q F4h|F4q C4q F4h|F4q C4q F4h'] },
      { id: 'yankee', title: 'Yankee Doodle (swap parts)', by: 'Traditional – halfway through, the tune moves to Part 2!', key: 'F4', names: ['Part 1 – tune, then harmony', 'Part 2 – harmony, then tune'],
        parts: [
          'F4q F4q G4q A4q|F4q A4q G4q C4q|F4q F4q G4q A4q|F4h E4h|F4q F4q G4q A4q|Bb4q A4q G4q F4q|E4q C4q D4q E4q|F4h F4h|A4q. A4e C5h|D5h Bb4h|C5h Bb4h|A4w',
          'A3q. A3e C4h|A3h Bb3h|A3q. A3e C4h|C4w|C4h E4h|D4h Bb3h|C4h Bb3h|A3w|F4q F4q G4q A4q|Bb4q A4q G4q F4q|E4q C4q D4q E4q|F4h F4h'] },
      { id: 'deck', title: 'Deck the Halls', by: 'Welsh carol – Part 2 has the F♯ in bar 8 too', key: 'C4',
        parts: [
          'G4q. F4e E4q D4q|C4q D4q E4q C4q|D4e E4e F4e D4e E4q. D4e|C4q B3q C4h|D4q. E4e F4q D4q|E4q. F4e G4q D4q|E4e F#4e G4q A4e B4e C5q|B4q A4q G4h|G4q. F4e E4q D4q|C4q D4q E4q C4q|A4e A4e A4e A4e G4q. F4e|E4q D4q C4h',
          'E4h C4h|E4h G4h|B3h C4h|E4q D4q E4h|B3h A3h|C4h B3h|C4q D4q E4q E4q|G4q F#4q G4h|E4h C4h|E4h G4h|F4h D4h|C4q B3q C4h'] }
    ],
    4: [
      { id: 'canon', title: 'Canon (Pachelbel)', by: 'Johann Pachelbel – Part 2 plays the famous repeating bass line', key: 'C4', names: ['Part 1 – melody', 'Part 2 – repeating bass'],
        parts: [
          'E5h D5h|C5h B4h|A4h G4h|A4h B4h|C4q E4q G4q F4q|E4q C4q E4q D4q|C4q A3q C4q G3q|F4q A4q G4q F4q|E5h D5h|C5h B4h|A4h G4h|A4q B4q C5h',
          'C5h G4h|A4h E4h|F4h C4h|F4h G4h|C5h G4h|A4h E4h|F4h C4h|F4h G4h|C5h G4h|A4h E4h|F4h C4h|F4q G4q C4h'] },
      { id: 'silent', title: 'Silent Night (4 parts)', by: 'Franz Gruber, 1818 – a carol in four parts', key: 'D4', time: [3, 4], names: ['Part 1 – tune', 'Part 2', 'Part 3', 'Part 4'],
        parts: [
          'A4q. B4e A4q|F#4h.|A4q. B4e A4q|F#4h.|E5h E5q|C#5h.|D5h D5q|A4h.|B4h B4q|D5q. C#5e B4q|A4q. B4e A4q|F#4h.',
          'F#4q. G4e F#4q|D4h.|F#4q. G4e F#4q|D4h.|C#5h C#5q|A4h.|A4h A4q|F#4h.|G4h G4q|B4q. A4e G4q|F#4q. G4e F#4q|D4h.',
          'A3h.|A3h.|A3h.|A3h.|E4h.|E4h.|F#4h.|A3h.|D4h.|D4h.|A3h.|A3h.',
          'D4h.|D4h.|D4h.|D4h.|A3h.|A3h.|D4h.|D4h.|G3h.|G3h.|D4h.|D4h.'] },
      { id: 'grace', title: 'Amazing Grace (4 parts)', by: 'Hymn – four parts, starting on an upbeat', key: 'G4', time: [3, 4], names: ['Part 1 – tune', 'Part 2', 'Part 3', 'Part 4'],
        parts: [
          'D4q|G4h B4e G4e|B4h A4q|G4h E4q|D4h D4q|G4h B4e G4e|B4h A4q|D5h._|D5h B4q|D5h B4e G4e|B4h A4q|G4h E4q|D4h D4q|G4h B4e G4e|B4h A4q|G4h._|G4h',
          '-q|D4h.|D4h C4q|E4h C4q|G4h.|D4h.|D4h C4q|F#4h._|F#4h G4q|G4h.|G4h F#4q|E4h C4q|G4h.|D4h.|D4h C4q|D4h._|D4h',
          '-q|B3h.|B3h A3q|G3h.|B3h.|B3h.|B3h A3q|A3h._|A3h B3q|D4h.|D4h.|G3h.|B3h.|B3h.|B3h A3q|B3h._|B3h',
          '-q|G3h.|G3h D4q|C4h.|G3h.|G3h.|G3h D4q|D4h._|D4h G3q|G3h.|G3h A3q|C4h.|G3h.|G3h.|G3h D4q|G3h._|G3h'] }
    ]
  };
  const duetSel = {};   // which part each pupil chose, per piece (this visit)
  function duetsFor(key, lid) {
    const f = TUNE_FAM[key], list = DUETS[+lid.slice(1)]; if (!f || !list) return null;
    const conv = p => f.shift ? shiftP(p, f.shift) : p;
    const store = `duets-${lid}/${key}`;
    const ex = list.map(t => {
      const parts = t.parts.map(m => parseBars(m, conv));
      const names = t.names || (parts.length === 2 ? ['Part 1 – tune', 'Part 2 – harmony'] : parts.map((x, i) => `Part ${i + 1}${i ? '' : ' – tune'}`));
      const sel = Math.min(duetSel[store + '/' + t.id] || 0, parts.length - 1);
      return { id: t.id, name: parts.length > 2 ? `${parts.length} parts` : 'Duet', title: t.title, cap: t.by, time: t.time || [4, 4], parts, names, sel, bars: parts[sel], others: parts.filter((x, i) => i !== sel), tonic: conv(t.key) };
    });
    return Object.assign({}, f, { key, ex, set: 'duets', store, title: `Duets – Level ${lid.slice(1)} ${f.title}`, tonic: ex[0] && ex[0].tonic });
  }
  const DUET_COINS = { good: 10, bonus: 20 };
  const DUET_PRESENT = 2.5;   // how much stronger the pupil's note must be than the notes either side of it   // a first mark of 8/10 or more on a piece, and all of a level's pieces at 8+
  const duetProgress = n => { if (!DUETS[n]) return null; const k = bookKeyNow() || 'brass', b = duetsFor(k, 'l' + n), d = (A.S.book || {})[b.store] || {}; return { of: b.ex.length, n: b.ex.filter(e => d[e.id]).length }; };

  function addCounts(bars, time = [4, 4]) {   // 1 e & a 2 … under every note and rest, from where it falls in the bar
    const len = time[0] * 4 / time[1];
    bars.forEach((bar, bi) => {
      const sum = bar.reduce((s, n) => s + n.d, 0);
      let t = bi === 0 && sum < len - 1e-6 ? len - sum : 0;          // an upbeat starts part-way through the bar
      bar.forEach(n => { const f = t - Math.floor(t + 1e-6), b = Math.floor(t + 1e-6) + 1; n.label = f < 1e-6 ? String(b) : Math.abs(f - 0.5) < 1e-6 ? '&' : Math.abs(f - 0.25) < 1e-6 ? 'e' : 'a'; t += n.d; });
    });
    return bars;
  }
  /* The bars as they sound in time: an upbeat goes at the end of a silent first bar, so the count-in,
     the beat, the band and the rhythm checker all line up with it. Bars are re-cut so every bar is full. */
  function timeBars(e) {
    const bars = e.play || e.bars, time = e.time || [4, 4], len = time[0] * 4 / time[1];
    const first = bars[0].reduce((s, n) => s + n.d, 0);
    if (first >= len - 1e-6) return bars;
    const out = [[{ rest: true, d: len - first, lead: true }]]; let t = len - first;
    [].concat(...bars).forEach(n => { if (t >= len - 1e-6) { out.push([]); t = 0; } out[out.length - 1].push(n); t += n.d; });
    return out;
  }
  function rhythmFor(key, lid) {
    const f = TUNE_FAM[key], list = RHYTHMS[+lid.slice(1)]; if (!f || !list) return null;
    const conv = p => f.shift ? shiftP(p, f.shift) : p, home = nice(conv('C4').replace(/-?\d+$/, ''));
    const ex = list.map((t, i) => ({ id: t.id, name: String(i + 1), title: t.title, cap: (t.tip ? t.tip + ' ' : '') + `Clap it, count it, then play it on ${home}`, time: t.time || [4, 4], bars: addCounts(parseBars(t.m, conv), t.time), tonic: conv('C4') }));
    return Object.assign({}, f, { key, ex, set: 'rhythm', store: `rhythm-${lid}/${key}`, title: `Rhythm Master – Level ${lid.slice(1)} ${f.title}`, tonic: conv('C4') });
  }
  const rhythmProgress = n => { const list = RHYTHMS[n]; if (!list) return null; const k = bookKeyNow() || 'brass', b = rhythmFor(k, 'l' + n), d = (A.S.book || {})[b.store] || {}; return { of: list.length, n: b.ex.filter(e => d[e.id]).length }; };
  function tunesFor(key, lid, set = 'tunes') {
    const g1 = set === 'grade1', f = TUNE_FAM[key], list = (g1 ? GRADE1 : TUNES)[+lid.slice(1)]; if (!f || !list) return null;
    const conv = p => f.shift ? shiftP(p, f.shift) : p;
    const ex = list.filter(t => !t.only || t.only.includes(key)).map((t, i) => ({ id: t.id, name: String(i + 1), title: t.title, cap: t.by, time: t.time || [4, 4], bars: parseBars(t.m, conv), tonic: conv(t.key) }));
    return Object.assign({}, f, { key, ex, set, store: `${set}-${lid}/${key}`, title: `${g1 ? 'ABRSM Grade 1 pieces' : 'Popular tunes'} – Level ${lid.slice(1)} ${f.title}`, tonic: ex[0] && ex[0].tonic });
  }
  const grade1Progress = n => { if (!GRADE1[n]) return null; const k = G1_FAMS.includes(bookKeyNow()) ? bookKeyNow() : 'brass', b = tunesFor(k, 'l' + n, 'grade1'), d = (A.S.book || {})[b.store] || {}; return { of: b.ex.length, n: b.ex.filter(e => d[e.id]).length, show: A.TEACHER || G1_FAMS.includes(bookKeyNow()) }; };
  const tunesProgress = n => { const k = bookKeyNow() || 'brass', b = tunesFor(k, 'l' + n), d = b ? (A.S.book || {})[b.store] || {} : {}; return { of: (TUNES[n] || []).length, n: b ? b.ex.filter(e => d[e.id]).length : 0 }; };
  const MIDI_NAME = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const shiftP = (p, by) => { const m = N.midi(p) + by; return MIDI_NAME[m % 12] + (Math.floor(m / 12) - 1); };
  const nice = s => s.replace(/([A-G])b/g, '$1♭').replace(/([A-G])#/g, '$1♯');
  // Each instrument's book: which music, its clef, written→concert (T), the title, and whether to show valve numbers
  const BOOKS = {
    woodwind: { base: BOOK_WW, title: 'Level 1 Woodwind', who: 'Flute and E♭ saxophone', clef: 'treble', T: 0 },
    brass: { base: BOOK_BR, title: 'Level 1 Brass', who: 'Trumpet', clef: 'treble', T: 2, valves: true },
    clarinet: { base: BOOK_BR, title: 'Level 1 Clarinet', who: 'Clarinet', clef: 'treble', T: 2 },
    horn: { base: BOOK_BR, title: 'Level 1 Horn', who: 'Horn in F', clef: 'treble', T: 7 },
    low: { base: BOOK_BR, title: 'Level 1 Trombone & Tuba', who: 'Trombone and tuba (bass clef, concert pitch)', clef: 'bass', T: 0, shift: -14 },
    tuned: { base: BOOK_WW, title: 'Level 1 Tuned Percussion', who: 'Glockenspiel and xylophone', clef: 'treble', T: 0 }
  };
  const BOOK_OF = { 'my-flute': 'woodwind', 'my-sax': 'woodwind', 'my-trumpet': 'brass', 'my-clarinet': 'clarinet', 'my-horn': 'horn', 'my-trombone': 'low', 'my-tuba': 'low', 'my-tuned': 'tuned' };
  function bookFor(key) {
    const b = BOOKS[key]; if (!b) return null;
    const conv = p => b.shift ? shiftP(p, b.shift) : p;
    const ex = b.base.notes.map(e => {
      let cap = e.cap ? (b.shift && /^The note/.test(e.cap) ? 'The note' + (e.cap.includes('notes') ? 's ' : ' ') + nice([...new Set(e.m.split(/[|\s]+/).filter(t => t[0] !== '-').map(t => conv(t.slice(0, -1)).replace(/-?\d+$/, '')))].join(' and ')) : e.cap) : '';
      if (cap && b.valves && e.v) cap += ' – ' + e.v;
      const bars = e.m.split('|').map(bar => bar.trim().split(/\s+/).map(t => {
        const dot = t.endsWith('.'), tt = dot ? t.slice(0, -1) : t;
        const d = { w: 4, h: 2, q: 1 }[tt.slice(-1)] * (dot ? 1.5 : 1), p = tt.slice(0, -1);
        return p === '-' ? { rest: true, d } : { p: conv(p), d };
      }));
      return { id: e.id, name: e.name, title: e.title, cap, bars, time: e.time, labels: e.labels && b.shift ? null : e.labels };
    });
    return Object.assign({ key, ex, keyNote: conv(b.base.key), tonic: conv(b.base.tonic), set: 'book', store: key }, b);
  }
  const bookKeyNow = () => BOOK_OF[A.S.myInst] || null;
  // Lay an exercise out to fill the width it has (W, in pixels): as few lines as possible, bars stretched to fill each line.
  const NOTE_MIN = { 4: 36, 3: 34, 2: 30, 1.5: 28, 1: 24, 0.75: 22, 0.5: 20, 0.25: 25 }, BAR_MAX = 260;
  function bookStave(b, e, o = {}) {
    const W = (o.W || 700) * 1.12;                  // a little squeeze is fine – the stave shrinks to fit the screen
    const head = t => (t ? 94 : 76) + 10;           // clef (+ 4/4) at the start of a line, and the end
    const barMin = bar => 14 + bar.reduce((s, n) => s + NOTE_MIN[n.d] + (n.acc || accOf(n.p || '') ? 12 : 0), 0);
    const n = e.bars.length, lineMin = (i, j) => head(i === 0) + e.bars.slice(i, j).reduce((s, x) => s + barMin(x), 0);
    // fill each line with as many bars as fit…
    let lines = [];
    for (let i = 0; i < n;) { let j = i + 1; while (j < n && lineMin(i, j + 1) <= W) j++; lines.push([i, j]); i = j; }
    // …then, if the same number of lines can share the bars out evenly, do that (it looks tidier)
    const L = lines.length, per = Math.ceil(n / L), even = [];
    for (let i = 0; i < n; i += per) even.push([i, Math.min(i + per, n)]);
    if (even.length === L && even.every(([i, j]) => lineMin(i, j) <= W)) lines = even;
    return lines.map(([a, z], li) => {
      const items = [], spare = Math.max(0, W - lineMin(a, z));
      const add = Math.min(spare / (z - a), Math.max(0, BAR_MAX - 60));   // share the spare room out between the bars
      for (let k = a; k < z; k++) {
        const bar = e.bars[k], bw = barMin(bar) + add - 14;
        if (bar.repStart) items.push({ repStart: 1 });
        const extra = bw - bar.reduce((s, x) => s + NOTE_MIN[x.d] + (x.rest ? 0 : accOf(x.p) ? 12 : 0), 0);
        const shown = {};    // accidentals already shown in this bar: one sign lasts to the end of the bar
        const accHere = p => { const k = p.replace(/[#b]/, ''), want = accOf(p); if ((shown[k] || '') === want) return ''; shown[k] = want; return want || 'n'; };
        bar.forEach((x, j) => {
          const w = NOTE_MIN[x.d] + extra * x.d / (e.time || [4, 4])[0];
          const label = x.label || (e.labels && j === 0 ? e.labels[k] : undefined);
          items.push(x.rest ? { d: x.d, rest: true, p: b.clef === 'bass' ? 'D3' : 'B4', w, label } : { p: x.p, acc: accHere(x.p), d: x.d, w, label, tie: x.tie, slurS: x.slurS, slurE: x.slurE, dyn: x.dyn, col: x.col });
        });
        if (bar.repEnd) items.push({ repEnd: 1 });
        else if (k === n - 1) items.push({ fin: 1, dc: e.dc });
        else if (!(e.bars[k + 1].repStart && k + 1 < z)) items.push({ bar: 1 });   // a repeat sign replaces the barline
      }
      const svg = N.staff({ clef: b.clef, time: li === 0 ? (e.time || [4, 4]) : null, notes: items, aria: `${e.name} ${e.title || ''}`, finger: fingerOn === b.key });
      return `<div class="comp-line"><span class="barno">${a + 1}</span>${svg}</div>`;
    }).join('');
  }
  function staveHTML(b, e, W) {   // a duet shows every part, the pupil's own in black
    if (!e.parts) return bookStave(b, e, { W });
    return e.parts.map((part, i) => `<div class="duet-staff ${i === e.sel ? 'mine' : 'other'}"><small>${esc(e.names[i])}${i === e.sel ? ' – <b>you</b>' : ''}</small>${bookStave(b, Object.assign({}, e, { bars: part }), { W })}</div>`).join('');
  }
  function fillBookStaves(b) {
    document.querySelectorAll('.bx-music[data-ex]').forEach(el => { el.innerHTML = staveHTML(b, b.ex.find(e => e.id === el.dataset.ex), el.clientWidth - 22); });
  }
  // the note-values key at the end of the book
  function valuesKey(b) {
    const n = b.keyNote, rp = b.clef === 'bass' ? 'D3' : 'B4';
    const one = (it, name, cnt) => `<div class="nv"><div>${N.staff({ clef: b.clef, notes: [it], minWidth: 70, scale: 0.75 })}</div><b>${name}</b><small>${cnt}</small></div>`;
    return `<div class="nv-grid">${one({ p: n, d: 4 }, 'semibreve', '4 counts')}${one({ p: n, d: 3 }, 'dotted minim', '3 counts')}${one({ p: n, d: 2 }, 'minim', '2 counts')}${one({ p: n, d: 1 }, 'crotchet', '1 count')}
      ${one({ rest: true, p: rp, d: 4 }, 'semibreve rest', '4 counts')}${one({ rest: true, p: rp, d: 2 }, 'minim rest', '2 counts')}${one({ rest: true, p: rp, d: 1 }, 'crotchet rest', '1 count')}</div>`;
  }
  let bookTempo = 70, bookShow = null, bookAll = false;
  let fingerOn = null;   // the book family whose notes show a fingering pop-up (Levels 1 and 2 only)
  const bookPos = {};   // which exercise each book is showing
  const info = (html, label = 'How it works') => `<details class="info"><summary>ⓘ ${label}</summary><div class="info-body">${html}</div></details>`;
  // the control panel: an icon above a short label on each tile (the line break shows as two lines)
  const BTN = { tune: '▶\nListen', band: '🥁\nWith the band', rec: '🎤\nRecord me', check: '👂\nCheck my rhythm', judge: '👂\nHow did I do?', duet: '▶\nHear the duet', mine: '🎵\nHear my part', along: '🎶\nPlay along', mark: '⭐\nMark my duet' };
  const STOP = '■\nStop';
  const recs = {};   // this visit's recordings, by book + exercise (kept until the page is closed)
  const SAMPLE_OF = { 'my-flute': 'flute', 'my-clarinet': 'clarinet', 'my-trumpet': 'trumpet', 'my-horn': 'french_horn', 'my-trombone': 'trombone', 'my-tuba': 'tuba', 'my-tuned': 'glockenspiel' };
  const FAM_SAMPLE = { woodwind: 'flute', brass: 'trumpet', clarinet: 'clarinet', horn: 'french_horn', low: 'trombone', tuned: 'glockenspiel' };
  function tuneInst(b) {   // their own instrument if this is their book, otherwise the book's usual instrument
    const i = A.S.myInst;
    if (BOOK_OF[i] === b.key) return i === 'my-sax' ? (A.S.saxType === 'tenor' ? 'tenor_sax' : 'alto_sax') : SAMPLE_OF[i];
    return FAM_SAMPLE[b.key] || 'acoustic_grand_piano';
  }
  const BAND_SOUNDS = ['tuba', 'french_horn', 'glockenspiel', 'woodblock'];
  function bookT(b) {   // sounding pitch: their own instrument if this is their book
    const i = A.S.myInst;
    if (BOOK_OF[i] === b.key && i === 'my-sax') return A.S.saxType === 'tenor' ? 14 : 9;
    return b.T;
  }
  /* ---- The backing band: chords worked out from the tune, a bouncy bass, chord "chips", soft drums,
     and a little glockenspiel answer in the bars where the pupil rests. Everything at concert pitch. ---- */
  const BK_CH = { I: [0, 4, 7], IV: [5, 9, 0], V: [7, 11, 2], vi: [9, 0, 4] }, PREF = ['I', 'V', 'IV', 'vi'];
  // the band's players: recordings if loaded, otherwise the built-in synth sounds
  const tubaP = (m, t, d, v) => Sound.sample('tuba', m, t, d, v * 1.4, { release: 0.06 }) || Sound.voice(m, t, d, 'lowbrass', v);
  const hornP = (m, t, d, v) => Sound.sample('french_horn', m, t, d, v * 1.6, { release: 0.05 }) || Sound.voice(m, t, d, 'brass', v);
  const glockP = (m, t, d, v) => Sound.sample('glockenspiel', m, t, Math.max(d, 0.6), v * 1.4, { release: 0.5 }) || Sound.voice(m, t, d, 'mallet', v);
  function backing(b, e, beat, start, T, bpb = 4) {
    const home = ((N.midi(e.tonic || b.tonic) - T) % 12 + 12) % 12;     // the key (concert pitch)
    const SEG = bpb === 3 ? 3 : 2, per = Math.max(1, Math.round(bpb / SEG));   // a chord every 2 beats (4/4) or every bar (3/4)
    const segs = [];
    const bars = e.play || e.bars;
    bars.forEach(bar => {
      const h = Array.from({ length: per }, () => []); let t = 0;
      bar.forEach(n => { if (!n.rest) { const pc = ((N.midi(n.p) - T - home) % 12 + 12) % 12; for (let k = 0; k < per; k++) { const a = Math.max(t, k * SEG), z = Math.min(t + n.d, k * SEG + SEG); if (z > a) h[k].push([pc, z - a]); } } t += n.d; });
      segs.push(...h);
    });
    const pick = notes => {
      let best = null, bs = -1e9;
      PREF.forEach((c, i) => { const sc = notes.reduce((s, [pc, d]) => s + (BK_CH[c].includes(pc) ? d : -d), 0) - i * 0.01; if (sc > bs) { bs = sc; best = c; } });
      return best;
    };
    let ch = segs.map(h => h.length ? pick(h) : null);
    // bars of rest: lead back to the next chord with "V → I" movement, so the band keeps going
    for (let i = ch.length - 1; i >= 0; i--) if (!ch[i]) { const next = ch.slice(i + 1).find(Boolean) || 'I'; ch[i] = next === 'I' ? (i % 2 ? 'V' : 'IV') : 'I'; }
    const n = ch.length; ch[n - 1] = 'I'; if (n > 1) ch[n - 2] = ch[n - 2] === 'V' ? 'V' : (segs[n - 2].length ? ch[n - 2] : 'I');
    const at = beats => start + beats * beat;
    const bassOf = c => { const r = (home + BK_CH[c][0]) % 12; return 40 + ((r - 4 + 12) % 12); };   // E2…D#3
    const triad = c => BK_CH[c].map(x => 55 + ((home + x - 7 + 12) % 12)).sort((x, y) => x - y);  // G3…F#4
    const restBar = bars.map(bar => bar.every(x => x.rest));
    ch.forEach((c, i) => {
      const s = i * SEG, last = i === n - 1, root = bassOf(c), fifth = root + 7 > 52 ? root - 5 : root + 7;
      if (last) {          // the ending: "PAM!"
        tubaP(root, at(s), beat * 2.2, 0.22); triad(c).forEach(m => hornP(m, at(s), beat * 2.2, 0.06));
        Sound.drum('kick', at(s), 0.4); Sound.drum('cymbal', at(s), 0.35); return;
      }
      if (SEG === 3) {     // waltz: OOM – pah – pah
        tubaP(root, at(s), beat * 0.5, 0.2);
        [1, 2].forEach(o => triad(c).forEach(m => hornP(m, at(s + o), beat * 0.3, 0.045)));
        Sound.drum('kick', at(s), 0.32); [0, 1, 2].forEach(o => Sound.drum('hat', at(s + o), o ? 0.1 : 0.15));
      } else {             // oom – chip – oom – chip
        tubaP(root, at(s), beat * 0.45, 0.2);
        tubaP(fifth, at(s + 1), beat * 0.45, 0.17);
        [0.5, 1.5].forEach(o => triad(c).forEach(m => hornP(m, at(s + o), beat * 0.25, 0.045)));
        Sound.drum('kick', at(s), 0.32); Sound.drum('snare', at(s + 1), 0.16);
        [0, 0.5, 1, 1.5].forEach(o => Sound.drum('hat', at(s + o), o % 1 ? 0.1 : 0.16));
      }
      // a glockenspiel answer while the pupil rests
      if (restBar[Math.floor(i / per)]) triad(c).concat(triad(c)[0] + 12).slice(0, SEG + 1).forEach((m, k) => glockP(m + 12, at(s + k * 0.5), beat * 0.5, 0.13));
    });
  }
  // Record the pupil playing along with the band (the band plays without the tune – the pupil is the tune!)
  /* ---- 👂 Check my rhythm: listen through the microphone and mark each note in time / early / late / missed ----
     Only the count-in clicks are heard; during the rhythm a dot flashes on each beat, so the microphone hears just the pupil. */
  // energy at one pitch and its first overtones (Goertzel), for "is this note sounding?" even when other notes sound too
  function noteEnergy(buf, sr, f) {
    let sum = 0;
    for (let h = 1; h <= 3; h++) {
      const w = 2 * Math.PI * f * h / sr; if (f * h > sr / 2.2) break;
      const c = 2 * Math.cos(w); let s1 = 0, s2 = 0;
      for (let i = 0; i < buf.length; i++) { const s0 = buf[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / buf.length)) + c * s1 - s2; s2 = s1; s1 = s0; }
      sum += (s1 * s1 + s2 * s2 - c * s1 * s2) / h;
    }
    return sum;
  }
  async function checkRhythm(b, e, btn, withPitch = false, opts = {}) {
    let stream;
    try { stream = await cc.getStream(); }
    catch (err) { return A.modal('<h2>🎤 Microphone needed</h2><p>To check your rhythm, allow the app to use the microphone when your browser asks. If you said no by mistake, tap the 🔒 or 🎤 sign next to the web address and allow the microphone.</p>', [{ label: 'OK', primary: true }]); }
    const card = btn.closest('.book-ex'), slot = card.querySelector('.bx-rec');
    const bpb = (e.time || [4, 4])[0], beat = 60 / bookTempo, count = bpb * beat;
    // when each note should start (in seconds after the first click); rests and tied-on notes have no new start
    const expect = []; let t = 0;
    const printed = new Map(); e.bars.forEach((bar, bi) => bar.forEach(n => printed.set(n, bi)));   // the bar number as printed on screen
    timeBars(e).forEach((bar, bi) => bar.forEach((n, ni) => { const prev = expect.prevNote; if (!n.rest && !(prev && prev.tie)) expect.push({ at: count + t * beat, bar: printed.has(n) ? printed.get(n) : bi, n }); expect.prevNote = n.rest ? null : n; t += n.d; }));
    const total = count + t * beat;
    const pres = opts.others ? expect.map(() => []) : null, Tp = bookT(b);
    // listen
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser(); an.fftSize = withPitch ? 2048 : 1024; src.connect(an);
    const buf = new Float32Array(an.fftSize), hits = [], frames = [], half = new Float32Array(an.fftSize / 2);
    let an2 = null, buf2 = null;      // a duet: a longer listening window, to tell neighbouring notes apart
    if (opts.others) { an2 = ac.createAnalyser(); an2.fftSize = 8192; src.connect(an2); buf2 = new Float32Array(an2.fftSize); }
    let nTick = 0;
    let floor = 0.004, prev = 0, armed = true, peak = 0, lastHit = -1;
    Sound.unlock(); Sound.stop();
    let otherAt = null;
    if (opts.others && e.others && e.others.length) {          // a duet: the app plays the other part(s) quietly while it listens
      const lines = e.others.map(bars => partLine(b, e, bars, 0.3));
      Sound.parts(lines, bookTempo, { delay: count, inst: tuneInst(b) });
      const spans = []; lines.forEach(line => { let t = count; line.forEach(n => { if (n.m != null) spans.push([t, t + n.d * beat, n.m]); t += n.d * beat; }); });
      otherAt = sec => spans.filter(([a, z]) => sec >= a && sec < z).map(x => x[2]);
    }
    for (let i = 0; i < bpb; i++) Sound.tick(i * beat, i === 0, 0.5);
    const t0 = performance.now() + 50;   // the clicks are scheduled 50 ms ahead
    const dot = document.createElement('div'); dot.className = 'beat-dot'; dot.innerHTML = '<i></i><span>Listen… 1 2 3 4</span>';
    slot.innerHTML = ''; slot.appendChild(dot);
    btn.classList.add('on'); btn.textContent = STOP;
    let lastBeat = -1, done = false;
    const tick = () => {
      if (done) return;
      const now = (performance.now() - t0) / 1000;
      an.getFloatTimeDomainData(buf);
      let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      // a duet: is the pupil's own note sounding right now? (compared with the notes a semitone either side)
      if (pres && now > count && nTick % 2 === 0) {
        let k = -1; for (let i = 0; i < expect.length; i++) { if (expect[i].at + 0.15 <= now) k = i; else break; }
        if (k >= 0 && (k === expect.length - 1 ? now < total : now < expect[k + 1].at - 0.03)) {
          const f = 440 * Math.pow(2, (N.midi(expect[k].n.p) - Tp - 69) / 12), sr = ac.sampleRate;
          an2.getFloatTimeDomainData(buf2);
          const on = noteEnergy(buf2, sr, f), side = (noteEnergy(buf2, sr, f * 1.0595) + noteEnergy(buf2, sr, f / 1.0595)) / 2;
          if (rms > floor * 2) pres[k].push(on / (side + 1e-9));
        }
      }
      // which note? (every 4th look, on a half-rate copy to keep it light on phones)
      nTick++;
      if (withPitch && now > count - 0.2 && nTick % 4 === 0) {
        for (let i = 0; i < half.length; i++) half[i] = (buf[2 * i] + buf[2 * i + 1]) / 2;
        const f = pitchOf(half, ac.sampleRate / 2, Math.max(floor * 2.5, 0.006));
        if (f > 0) frames.push({ t: now, m: 12 * Math.log2(f / 440) + 69 });
      }
      if (now < count - 0.4 * beat) floor = Math.max(0.002, floor * 0.9 + rms * 0.1);          // room noise before the rhythm starts
      const thr = Math.max(floor * 3.5, 0.015);
      if (armed && rms > thr && rms > prev * 1.35 && now - lastHit > Math.min(0.12, beat * 0.3)) { hits.push(now); lastHit = now; armed = false; peak = rms; }
      if (!armed) { peak = Math.max(peak, rms); if (rms < peak * 0.55 || rms < thr) armed = true; }   // ready for the next note once this one dies away or dips
      prev = prev * 0.5 + rms * 0.5;
      // the flashing beat
      const bt = Math.floor(now / beat);
      if (bt !== lastBeat && bt >= 0) { lastBeat = bt; const inBar = bt % bpb + 1; dot.querySelector('span').textContent = now < count ? `Get ready… ${inBar}` : `${inBar}`; dot.classList.remove('flash'); void dot.offsetWidth; dot.classList.add('flash', 'b' + (inBar === 1 ? 1 : 0)); if (inBar !== 1) dot.classList.remove('b1'); }
      if (now > total + 0.5) return finish();
    };
    const iv = setInterval(tick, 8);
    const finish = (stopped) => {
      if (done) return; done = true; clearInterval(iv); stream.getTracks().forEach(x => x.stop()); ac.close(); resetBtns(); checkRhythm.stop = null;
      if (stopped) { slot.innerHTML = ''; return; }
      if (pres) expect.forEach((x, i) => { const r = pres[i].slice().sort((p, q) => p - q); x.pres = r.length ? r[r.length >> 1] : null; });
      if (pres) window.__duetPres = expect.map(x => x.pres == null ? null : Math.round(x.pres * 10) / 10);   // for testing
      showCheck(b, e, card, slot, expect, hits.filter(h => h > count - 0.35 * beat && h < total + 0.3), beat, withPitch ? frames : null, otherAt);
    };
    checkRhythm.stop = () => finish(true);
  }
  const RM_COINS = { star: 10, bonus: 20 };   // Rhythm Master: three stars on an exercise (first time), all of a level's exercises
  function showCheck(b, e, card, slot, expect, hits, beat, frames, otherAt) {
    const tol = Math.min(0.17, beat * 0.28);
    // allow for the small delay of speakers and microphone: shift everything by the typical difference
    const diffs = expect.map(x => { let best = null; hits.forEach(h => { if (best == null || Math.abs(h - x.at) < Math.abs(best)) best = h - x.at; }); return best; }).filter(d => d != null && Math.abs(d) < beat * 0.45).sort((a, b) => a - b);
    const shift = diffs.length ? Math.max(-0.2, Math.min(0.2, diffs[Math.floor(diffs.length / 2)])) : 0;
    const used = new Set();
    // how far a clap may be from its note: never so far that it could belong to the next or previous note (semiquavers are close together)
    expect.forEach((x, i) => { const gap = Math.min(i ? x.at - expect[i - 1].at : 9, expect[i + 1] ? expect[i + 1].at - x.at : 9); x.tolOk = Math.min(tol, gap * 0.45); x.tolNear = Math.min(tol * 2.2, gap * 0.85); });
    const nearest = (x, lim) => { let bi = -1, bd = 1e9; hits.forEach((h, i) => { if (used.has(i)) return; const d = h - shift - x.at; if (Math.abs(d) < Math.abs(bd)) { bd = d; bi = i; } }); return Math.abs(bd) <= lim ? [bi, bd] : [-1, bd]; };
    expect.forEach(x => { const [bi] = nearest(x, x.tolOk); if (bi >= 0) { x.res = 'ok'; used.add(bi); } });           // first: the notes played in time
    expect.forEach(x => { if (x.res) return; const [bi, bd] = nearest(x, x.tolNear); if (bi >= 0) { x.res = bd < 0 ? 'early' : 'late'; used.add(bi); } else x.res = 'miss'; });   // then: a bit early or late
    // the notes themselves (book exercises): which note was heard in each note's time?
    let heardNotes = true;
    if (frames) {
      const T = bookT(b), cents = leeway().c;
      heardNotes = frames.length >= Math.min(6, expect.length);
      expect.forEach((x, i) => {
        const nx = expect[i + 1], a = x.at + shift + 0.07, z = Math.min(nx ? nx.at + shift - 0.03 : x.at + shift + 1, a + (otherAt ? 1.5 : 0.7));
        const ms = frames.filter(f => f.t >= a && f.t <= z).map(f => f.m).sort((p, q) => p - q);
        if (ms.length < 2) return;
        const med = ms[ms.length >> 1], want = N.midi(x.n.p) - T, d = ((med - want) % 12 + 18) % 12 - 6;
        const near = (q, m) => Math.abs((((q - m) % 12) + 18) % 12 - 6) * 100 <= cents;
        // a duet: the other part sounds at the same time, so the pupil's note only has to be clearly there, not the loudest
        if (otherAt && x.pres != null) {
          if (x.pres >= DUET_PRESENT) { if (x.res === 'miss') x.res = 'ok'; return; }
          if (x.res === 'ok') x.res = 'miss';        // a clap or the other part started a note here – but not the pupil's note
        }
        if (Math.abs(d) * 100 > cents) {
          // in a duet the microphone may only be hearing the app's part – that's not the pupil playing a wrong note
          const theirs = otherAt ? ms.filter(q => otherAt(x.at + shift + 0.1).some(m => near(q, m))).length >= ms.length * 0.5 : false;
          if (theirs) { x.res = 'miss'; x.drowned = true; } else { x.res = 'wrong'; x.heard = Math.round(med + T); }
        }
        else if (x.res === 'miss') x.res = 'ok';      // a smooth (slurred) note with no clear start, but the right note was there
      });
    }
    const extra = frames ? 0 : hits.length - used.size, ok = expect.filter(x => x.res === 'ok').length, n = expect.length;
    const timing = expect.filter(x => x.res === 'early' || x.res === 'late').length;
    const score = Math.max(0, ok + (frames ? timing * 0.5 : 0) - Math.max(0, extra - 1) * 0.5) / n;
    const stars = score >= 0.9 ? 3 : score >= 0.7 ? 2 : score >= 0.4 ? 1 : 0;
    // colour the notes on the stave
    const COL = { ok: '#2f9e44', early: '#e67700', late: '#e67700', miss: '#e03131', wrong: '#e03131' };
    expect.forEach(x => { x.n.col = COL[x.res]; });
    const el = card.querySelector('.bx-music'); el.innerHTML = staveHTML(b, e, el.clientWidth - 22);
    expect.forEach(x => { delete x.n.col; });
    // coins: 10 the first time each exercise gets three stars, and a 20-coin bonus when the whole level has three stars
    // (saved per level, not per instrument, so switching books can't earn them twice)
    let coinMsg = '';
    const mark = Math.round(score * 10), duet = b.set === 'duets';
    if (duet && (hits.length || (frames && frames.length))) {
      const S = A.S, lv = b.store.split('/')[0].replace('duets-', ''); S.duetMarks = S.duetMarks || {}; const got = S.duetMarks[lv] = S.duetMarks[lv] || {};
      const before = got[e.id]; if (before == null || mark > before) got[e.id] = mark;
      if (mark >= 8 && !(before >= 8)) {
        A.earn(DUET_COINS.good); coinMsg = `🪙 +${DUET_COINS.good} coins for ${mark} out of 10!`;
        const lvN = +lv.slice(1); if (DUETS[lvN].every(t => got[t.id] >= 8) && !got._bonus) { got._bonus = 1; A.earn(DUET_COINS.bonus); coinMsg += ` And +${DUET_COINS.bonus} bonus coins – 8 or more on every piece! 🎶`; A.celebrate(); }
      }
      A.save();
    }
    if (stars === 3 && hits.length && b.set === 'rhythm') {
      const S = A.S, lv = b.store.split('/')[0]; S.rmStars = S.rmStars || {}; const got = S.rmStars[lv] = S.rmStars[lv] || {};
      if (!got[e.id]) {
        got[e.id] = 1; A.earn(RM_COINS.star); coinMsg = `🪙 +${RM_COINS.star} coins for three stars!`;
        if (b.ex.every(x => got[x.id]) && !got._bonus) { got._bonus = 1; A.earn(RM_COINS.bonus); coinMsg += ` And +${RM_COINS.bonus} bonus coins – you're a <b>Rhythm Master</b>! 🥁`; A.celebrate(); }
      }
      A.save();
    }
    const bad = {}; expect.forEach(x => { if (x.res !== 'ok') (bad[x.bar + 1] = bad[x.bar + 1] || []).push(x); });
    const words = { early: 'a note came early', late: 'a note came late', miss: 'a note was missed' };
    const nm = m => nice(MIDI_NAME[((m % 12) + 12) % 12]);
    const tips = Object.entries(bad).slice(0, 3).map(([bar, xs]) => {
      const w = xs.find(x => x.res === 'wrong');
      if (w) return `<li>Bar ${bar}: you played <b>${nm(w.heard)}</b> – it should be <b>${nm(N.midi(w.n.p))}</b>. Play it slowly and check your fingering.</li>`;
      return `<li>Bar ${bar}: ${[...new Set(xs.map(x => words[x.res]))].join(' and ')} – ${frames ? 'play it slowly while you count' : 'clap it slowly while you count'}.</li>`;
    }).join('');
    const drowned = expect.filter(x => x.drowned).length;
    slot.innerHTML = `<div class="check-box ${stars === 3 ? 'great' : ''}">
      ${duet ? `<div class="duet-mark"><b>${mark}</b><span>out of 10</span></div>` : `<div class="check-stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>`}
      <b>${hits.length === 0 && !(frames && frames.length) ? 'I didn’t hear anything – is the microphone on? Play or clap nice and clearly.' : frames && !heardNotes ? 'I couldn’t hear clear notes – play it on your instrument, nice and steady.' : stars === 3 ? `Brilliant! ${ok} of ${n} notes ${frames ? 'right' : 'right in time'}.` : `${ok} of ${n} notes ${frames ? 'right' : 'in time'}.`}</b>
      ${hits.length || (frames && frames.length) ? `<p class="small"><span class="key ok">● ${frames ? 'right note, in time' : 'in time'}</span> <span class="key el">● a bit early or late</span> <span class="key mi">● ${frames ? 'wrong note or missed' : 'missed'}</span>${extra > 1 ? ` · I also heard ${extra} extra notes` : ''}</p>` : ''}
      ${tips && hits.length ? `<ul class="small">${tips}</ul>` : ''}
      ${duet && drowned >= Math.max(2, expect.length * 0.15) ? '<p class="small">🎧 Some of the time I could only hear the other part. Wear headphones, or play nice and strong, close to the device.</p>' : ''}
      ${coinMsg ? `<p class="coin-msg">${coinMsg}</p>` : ''}
      ${duet ? (mark >= 8 ? `<p class="small">${mark === 10 ? 'A perfect duet! ' : 'Great playing! '}Tick <b>I can play this</b> – then try the other part${e.parts.length > 2 ? 's' : ''}.</p>` : `<p class="small">Notes in <b style="color:#e03131">red</b> need the most practice. Play your part on its own first (<b>${BTN.mine}</b>), then try <b>${BTN.mark}</b> again.</p>`)
        : stars === 3 ? '<p class="small">You’ve got it! Tick <b>I can play this</b>, or try a quicker speed.</p>' : `<p class="small">Notes in <b style="color:#e03131">red</b> need the most practice. Try again – press <b>${frames ? BTN.judge : BTN.check}</b>.</p>`}</div>`;
  }
  async function recordEx(b, e, btn) {
    if (!window.MediaRecorder || !navigator.mediaDevices) return A.modal('<h2>Recording isn’t available</h2><p>This browser can’t record. Try Chrome, Edge or Safari.</p>', [{ label: 'OK', primary: true }]);
    let stream;
    try { stream = await cc.getStream(); }
    catch (err) { return A.modal('<h2>🎤 Microphone needed</h2><p>To record yourself, allow the app to use the microphone when your browser asks. If you said no by mistake, tap the 🔒 or 🎤 sign next to the web address and allow the microphone.</p>', [{ label: 'OK', primary: true }]); }
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined), chunks = [];
    mr.ondataavailable = ev => ev.data && ev.data.size && chunks.push(ev.data);
    const slot = btn.closest('.book-ex').querySelector('.bx-rec'), id = b.store + '/' + e.id;
    const finish = () => {
      if (mr.state !== 'inactive') mr.stop();
      stream.getTracks().forEach(t => t.stop());
      clearTimeout(recordEx.t); Sound.stop(); resetBtns(); recordEx.stop = null;
    };
    mr.onstop = () => {
      if (!chunks.length) return;
      if (recs[id]) URL.revokeObjectURL(recs[id].url);
      const blob = new Blob(chunks, { type: mr.mimeType || type || 'audio/webm' });
      recs[id] = { url: URL.createObjectURL(blob), ext: /mp4/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm' };
      showRec(b, e, slot);
      const au = slot.querySelector('audio'); if (au) au.play().catch(() => {});
    };
    mr.start();
    const len = playEx(b, e, btn, true, true);
    btn.classList.add('on', 'rec'); btn.textContent = '■\nStop recording';
    slot.innerHTML = '<p class="rec-live">🔴 Recording… after the count-in clicks, play the tune with the band!</p>';
    recordEx.stop = finish;
    recordEx.t = setTimeout(finish, (len + 0.4) * 1000);
  }
  function showRec(b, e, slot) {
    const r = recs[b.store + '/' + e.id];
    slot.innerHTML = r ? `<div class="rec-box"><b>🎧 Listen back to yourself</b>
      <audio controls src="${r.url}"></audio>
      <div class="rec-acts"><a class="btn ghost small" href="${r.url}" download="${esc(b.set !== 'book' ? e.title : b.title + ' ' + e.name)} - my recording.${r.ext}">⬇ Save</a>
      <button class="btn ghost small" data-recdel>🗑 Delete</button></div>
      <p class="small muted">How did it go? Did you play the right notes, and stay with the band? You can record again as many times as you like.</p></div>` : '';
    const del = slot.querySelector('[data-recdel]');
    if (del) del.onclick = () => { URL.revokeObjectURL(r.url); delete recs[b.store + '/' + e.id]; showRec(b, e, slot); };
  }
  function resetBtns() { document.querySelectorAll('[data-bplay]').forEach(x => { x.classList.remove('on'); x.textContent = BTN[x.dataset.mode]; }); }
  function playEx(b, e, btn, band, noTune) {
    Sound.unlock();
    const bpb = (e.time || [4, 4])[0], beat = 60 / bookTempo, T = bookT(b), count = bpb * beat;
    const line = [];
    const tb = timeBars(e), et = Object.assign({}, e, { play: tb });
    [].concat(...tb).forEach((n, i, all) => { const prev = all[i - 1]; if (prev && prev.tie && !n.rest && line.length) line[line.length - 1].d += n.d; else line.push({ m: n.rest ? null : N.midi(n.p) - T, d: n.d }); });
    let len;
    if (noTune) { Sound.stop(); len = count + tb.length * bpb * beat + 0.5; } else len = Sound.parts([line], bookTempo, { delay: count, inst: tuneInst(b) });
    const beats = Math.round((len - count) / beat);
    for (let i = 0; i < bpb; i++) Sound.tick(i * beat, i === 0, 0.5);            // count-in: one bar (1 2 3 4, or 1 2 3)
    if (band) backing(b, et, beat, count, T, bpb);
    else for (let i = 0; i < beats; i++) Sound.tick(count + i * beat, i % bpb === 0, 0.12);   // quiet beat to play along with
    resetBtns();
    btn.classList.add('on'); btn.textContent = STOP;
    clearTimeout(playEx.t); playEx.t = setTimeout(resetBtns, (len + 0.3) * 1000);
    return len;
  }
  // the notes of one part as the player hears them (ties joined), in concert pitch
  function partLine(b, e, bars, vol) {
    const T = bookT(b), line = [];
    [].concat(...timeBars(Object.assign({}, e, { bars, play: null }))).forEach((n, i, all) => { const prev = all[i - 1]; if (prev && prev.tie && !n.rest && line.length) line[line.length - 1].d += n.d; else line.push({ m: n.rest ? null : N.midi(n.p) - T, d: n.d, vol }); });
    return line;
  }
  // a duet: every part (all = true), or just the other parts so the pupil plays along
  function playDuet(b, e, btn, all) {
    Sound.unlock();
    const bpb = e.time[0], beat = 60 / bookTempo, count = bpb * beat;
    const lines = (all ? e.parts : e.others).map(bars => partLine(b, e, bars, bars === e.bars ? 0.46 : 0.36));
    const len = Sound.parts(lines, bookTempo, { delay: count, inst: tuneInst(b) });
    const beats = Math.round((len - count) / beat);
    for (let i = 0; i < bpb; i++) Sound.tick(i * beat, i === 0, 0.5);
    if (!all) for (let i = 0; i < beats; i++) Sound.tick(count + i * beat, i % bpb === 0, 0.1);
    resetBtns(); btn.classList.add('on'); btn.textContent = STOP;
    clearTimeout(playEx.t); playEx.t = setTimeout(resetBtns, (len + 0.3) * 1000);
    return len;
  }
  function bookView(lid, set = 'book') {
    if (set === 'book' ? !['l1', 'l2', 'l3'].includes(lid) : !(set === 'rhythm' ? RHYTHMS : set === 'grade1' ? GRADE1 : set === 'duets' ? DUETS : TUNES)[+String(lid).slice(1)]) return A.go('#map');
    const S = A.S; S.book = S.book || {};
    const rhythm = set === 'rhythm', g1 = set === 'grade1', duets = set === 'duets', tunes = set === 'tunes' || rhythm || g1 || duets;
    const FAMS = g1 ? Object.fromEntries(G1_FAMS.map(k => [k, TUNE_FAM[k]])) : tunes || lid !== 'l1' ? TUNE_FAM : BOOKS;
    let key = bookShow || bookKeyNow() || (A.TEACHER || tunes ? 'brass' : null);
    if (g1 && !FAMS[key]) key = 'brass';
    const b = key && (rhythm ? rhythmFor(key, lid) : duets ? duetsFor(key, lid) : tunes ? tunesFor(key, lid, set) : bookOf(lid, key));
    const done = b ? (S.book[b.store] || {}) : {};
    const n = b ? b.ex.filter(e => done[e.id]).length : 0;
    fingerOn = b && b.ex.length && ['l1', 'l2'].includes(lid) && Fingering.has(key) ? key : null;
    const instName = Avatar.BY[S.myInst] ? Avatar.BY[S.myInst].name : '';
    // start on the first exercise not yet ticked
    let pos = b && b.ex.length ? (bookPos[b.store] != null ? bookPos[b.store] : Math.max(0, b.ex.findIndex(e => !done[e.id]))) : 0;
    if (b && pos >= b.ex.length) pos = 0;
    const stdBtns = e => `<button class="btn" data-bplay="${e.id}" data-mode="tune">${BTN.tune}</button>${rhythm ? `<button class="btn check" data-bplay="${e.id}" data-mode="check">${BTN.check}</button>` : `<button class="btn check" data-bplay="${e.id}" data-mode="judge">${BTN.judge}</button>`}<button class="btn ghost" data-bplay="${e.id}" data-mode="band">${BTN.band}</button><button class="btn ghost" data-bplay="${e.id}" data-mode="rec">${BTN.rec}</button>`;
    const duetBtns = e => `<button class="btn" data-bplay="${e.id}" data-mode="duet">${BTN.duet}</button><button class="btn" data-bplay="${e.id}" data-mode="mine">${BTN.mine}</button><button class="btn" data-bplay="${e.id}" data-mode="along">${BTN.along}</button><button class="btn check" data-bplay="${e.id}" data-mode="mark">${BTN.mark}</button>`;
    if (b) bookPos[b.store] = pos;
    $('#view').innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-go="#map">← Mountain</button></div>
      <div class="card book-head">
        <h2>${rhythm ? '🥁 Rhythm Master' : duets ? (b && b.ex.some(e => e.parts.length > 2) ? '🎶 Duets & four-part pieces' : '🎶 Duets') : g1 ? '🎓 ABRSM Grade 1 pieces' : tunes ? '🎵 Popular tunes you should know' : '📖 ' + (b ? esc(b.title) : 'Level 1 book')}</h2>
        ${tunes && !b.ex.length ? `<p class="muted">Level ${esc(lid.slice(1))}</p><p>${g1 ? `ABRSM Grade 1 pieces for ${esc(TUNE_FAM[key].title.toLowerCase())} will be added later – your teacher is working on them! 🎶` : 'New tunes for this level are on their way – your teacher will add them soon! 🎶'}</p>` : ''}
        ${b && b.ex.length ? `<p class="muted">${tunes ? `Level ${esc(lid.slice(1))} · ${esc(b.title.replace(/^.* Level \d+ /, ''))} · ` : ''}${esc(b.who)} · ${b.ex.length} ${rhythm ? 'rhythm workouts' : duets ? 'pieces to play together' : g1 ? (b.ex.length === 1 ? 'piece' : 'pieces') : tunes ? 'famous tunes' : 'exercises'}</p>
          <p class="bk-short">${rhythm ? 'Clap it 👏 · Count it 🔢 · Play it 🎺 · Check it 👂' : duets ? 'Choose your part 🎼 · Hear it 👂 · Play along 🎶 · Get a mark ⭐' : 'Hear it 👂 · Play along 🎺 · Record yourself ⏺ · Tick it ✅'}</p>
          ${fingerOn ? '<p class="fp-tip">👆 Tap or hover over a note to see how to play it</p>' : ''}
          ${duets ? info('<p><b>Your part</b>: choose which part you will play. Your part is shown in black – the others are paler.</p><p><b>▶ Hear the duet</b> plays all the parts together. <b>🎵 Hear my part</b> plays just yours, so you can learn it.</p><p><b>🎶 Play along</b> plays the other part(s) while you play yours.</p><p><b>⭐ Mark my duet</b> does the same, but listens to you and gives you a <b>mark out of 10</b>. For the best mark, <b>wear headphones</b> so the microphone only hears you – or play nice and strong, close to the device.</p><p>Get <b>8 out of 10</b> or more on a piece for coins – and try playing the other part too!</p>') : ''}
          ${duets ? '' : info(`<p><b>▶ Listen</b> plays the tune on its own, so you hear exactly what to play.</p><p><b>🥁 With the band</b> plays it with a fun backing band.</p><p><b>🎤 Record me</b> records you playing with the band, so you can listen back. Use the speakers, not headphones, so the band is in your recording too.</p><p>Each one starts with a bar of clicks to count you in. When you can play an exercise, tick <b>I can play this</b>.</p>`)}
          <div class="book-bar"><div class="mini-rope"><i style="width:${Math.round(n / b.ex.length * 100)}%"></i></div><b>${n}/${b.ex.length}</b> I can play</div>`
        : tunes ? '' : `<p>There isn't a book for ${instName ? 'the ' + esc(instName.toLowerCase()) : 'your instrument'} yet – your teacher will give you your music. You can look at the other books below.</p>`}
        <div class="book-tools">
          <label>${tunes ? 'Music for' : 'Book'}: <select id="bk-which">${Object.entries(FAMS).map(([k, x]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${esc(x.title)}${k === bookKeyNow() ? ' (yours)' : ''}</option>`).join('')}${b ? '' : '<option selected disabled>Choose a book…</option>'}</select></label>
          <label>Speed: <select id="bk-tempo">${[[56, 'Slow'], [70, 'Steady'], [88, 'Quicker']].map(([v, t]) => `<option value="${v}" ${v === bookTempo ? 'selected' : ''}>${t} (${v} beats a minute)</option>`).join('')}</select></label>
          ${b && b.ex.length ? `<button class="btn ghost" id="bk-print">🖨 Print ${rhythm ? 'these rhythms' : duets ? 'these pieces' : tunes ? 'these tunes' : 'this book'}</button>` : ''}
        </div>
      </div>
      ${b && b.ex.length ? `<div class="bk-nav">
          <button class="btn ghost" id="bk-prev" ${bookAll || pos === 0 ? 'disabled' : ''}>◀ Back</button>
          <div class="bk-dots">${bookAll ? `<b>All ${b.ex.length}</b>` : `<b>${rhythm ? 'Rhythm' : duets ? 'Piece' : tunes ? 'Tune' : 'Exercise'} ${pos + 1} of ${b.ex.length}</b><span>${b.ex.map((e, i) => `<i class="${done[e.id] ? 'y' : ''} ${i === pos ? 'on' : ''}" data-pos="${i}" title="${esc(e.title || e.name)}"></i>`).join('')}</span>`}</div>
          <button class="btn ${!bookAll && done[b.ex[pos].id] ? 'primary' : 'ghost'}" id="bk-next" ${bookAll || pos === b.ex.length - 1 ? 'disabled' : ''}>Next ▶</button>
        </div>
        <p class="bk-all"><button class="linkish" id="bk-all">${bookAll ? '◻ Show one at a time' : '☰ Show them all'}</button></p>` : ''}
      ${b ? b.ex.filter((e, i) => bookAll || i === pos).map(e => `
        <div class="card book-ex ${done[e.id] ? 'done' : ''}">
          <div class="bx-head"><span class="bx-no">${rhythm ? '🥁 ' + esc(e.name) : duets ? '🎶 ' + esc(e.name) : g1 ? '🎓' : tunes ? '🎵' : esc(e.name)}</span>${duets && ((S.duetMarks || {})[lid] || {})[e.id] != null ? `<span class="rm-got" title="Your best mark">⭐ Best: ${S.duetMarks[lid][e.id]}/10</span>` : ''}${rhythm && ((S.rmStars || {})['rhythm-' + lid] || {})[e.id] ? '<span class="rm-got" title="Three stars – coins earned">⭐⭐⭐</span>' : ''}${e.title ? `<b class="bx-title">${esc(e.title)}</b>` : ''}${e.cap ? `<i class="bx-cap">${esc(e.cap)}</i>` : ''}</div>
          ${duets ? `<div class="duet-parts"><span>Your part:</span>${e.names.map((nm, i) => `<button class="btn small ${i === e.sel ? 'primary' : 'ghost'}" data-dpart="${e.id}" data-i="${i}">${esc(nm)}</button>`).join('')}</div>` : ''}
          <div class="bx-music" data-ex="${e.id}"></div>
          <div class="bx-btns">${duets ? duetBtns(e) : stdBtns(e)}
            <label class="chk bx-tick"><input type="checkbox" data-bdone="${e.id}" ${done[e.id] ? 'checked' : ''}> I can play this</label></div>
          <div class="bx-rec"></div>
        </div>`).join('') + (tunes || !b.keyNote || !(bookAll || pos === b.ex.length - 1) ? '' : `<div class="card"><h3>Note values</h3>${valuesKey(b)}</div>`) : ''}`;
    A.bindGo();
    $('#bk-which').onchange = ev => { bookShow = ev.target.value; Sound.stop(); bookView(lid, set); };
    $('#bk-tempo').onchange = ev => { bookTempo = +ev.target.value; };
    if (!b || !b.ex.length) return;
    const goPos = i => { Sound.stop(); clearTimeout(playEx.t); if (recordEx.stop) recordEx.stop(); bookPos[b.store] = Math.max(0, Math.min(b.ex.length - 1, i)); bookView(lid, set); window.scrollTo(0, 0); };
    $('#bk-prev').onclick = () => goPos(pos - 1);
    $('#bk-next').onclick = () => goPos(pos + 1);
    $('#bk-all').onclick = () => { bookAll = !bookAll; bookView(lid, set); };
    document.querySelectorAll('[data-pos]').forEach(d => d.onclick = () => goPos(+d.dataset.pos));
    fillBookStaves(b);
    if (fingerOn) { Fingering.bind(null, fingerOn, A); cleanup.push(() => Fingering.hide(true)); }
    document.querySelectorAll('.book-ex').forEach(c => { const id = c.querySelector('[data-bplay]').dataset.bplay; showRec(b, b.ex.find(e => e.id === id), c.querySelector('.bx-rec')); });
    const onResize = () => { clearTimeout(onResize.t); onResize.t = setTimeout(() => fillBookStaves(b), 200); };
    window.addEventListener('resize', onResize); cleanup.push(() => window.removeEventListener('resize', onResize));
    $('#bk-print').onclick = () => printWin(b.title, `<h1>${esc(b.title)}</h1><p class="sub">${esc(b.who)} · The Musical Mountain Climb</p>${b.ex.map(e => `<div class="sec"><h3>${tunes ? '' : esc(e.name)}${e.title ? (tunes ? '' : ' – ') + esc(e.title) : ''}${e.cap ? ` <small><i>${esc(e.cap)}</i></small>` : ''}</h3>${staveHTML(b, e, 660)}</div>`).join('')}${tunes || !b.keyNote ? '' : `<div class="sec"><h3>Note values</h3>${valuesKey(b)}</div>`}`);
    const sounds = [tuneInst(b), ...BAND_SOUNDS].filter(Boolean);
    sounds.forEach(x => Sound.load(x));       // start fetching the instrument recordings now
    document.querySelectorAll('[data-bplay]').forEach(btn => btn.onclick = async () => {
      if (recordEx.stop) { recordEx.stop(); if (btn.dataset.mode === 'rec') return; }
      if (checkRhythm.stop) { checkRhythm.stop(); if (btn.dataset.mode === 'check' || btn.dataset.mode === 'judge' || btn.dataset.mode === 'mark') return; }
      if (btn.classList.contains('on')) { Sound.stop(); clearTimeout(playEx.t); resetBtns(); return; }
      if (btn.classList.contains('loading')) return;
      const ex = b.ex.find(e => e.id === btn.dataset.bplay);
      Sound.unlock();
      if (!sounds.every(Sound.hasSample)) { btn.classList.add('loading'); btn.textContent = '⏳\nLoading…'; await Sound.ready(sounds); btn.classList.remove('loading'); btn.textContent = BTN[btn.dataset.mode]; }
      if (btn.dataset.mode === 'rec') return recordEx(b, ex, btn);
      if (btn.dataset.mode === 'check') return checkRhythm(b, ex, btn);
      if (btn.dataset.mode === 'judge') return checkRhythm(b, ex, btn, true);
      if (btn.dataset.mode === 'mark') return checkRhythm(b, ex, btn, true, { others: true });
      if (btn.dataset.mode === 'duet' || btn.dataset.mode === 'along') return playDuet(b, ex, btn, btn.dataset.mode === 'duet');
      playEx(b, ex, btn, btn.dataset.mode === 'band');
    });
    document.querySelectorAll('[data-dpart]').forEach(x => x.onclick = () => {
      Sound.stop(); clearTimeout(playEx.t); if (checkRhythm.stop) checkRhythm.stop();
      duetSel[b.store + '/' + x.dataset.dpart] = +x.dataset.i; bookView(lid, set);
    });
    document.querySelectorAll('[data-bdone]').forEach(cb => cb.onchange = () => {
      S.book[b.store] = S.book[b.store] || {}; S.book[b.store][cb.dataset.bdone] = cb.checked; A.save();
      const all = b.ex.every(e => S.book[b.store][e.id]);
      if (cb.checked && all) { A.celebrate(); A.modal(rhythm ? `<div class="gear-pop">🥁</div><h2>You're a Rhythm Master!</h2><p>You can clap, count and play every rhythm on Level ${esc(lid.slice(1))}. Brilliant!</p>` : tunes ? `<div class="gear-pop">🎵</div><h2>You know them all!</h2><p>You can play every popular tune on Level ${esc(lid.slice(1))}. Play them to your friends and family!</p>` : `<div class="gear-pop">📖</div><h2>Book finished!</h2><p>You can play every exercise in <b>${esc(b.title)}</b>. Play some for your teacher – they're good practice for your practical Level 1 test.</p>`, [{ label: 'Great!', primary: true, run: () => bookView(lid, set) }]); }
      else bookView(lid, set);
    });
  }
  const bookProgress = (n = 1) => { const k = bookKeyNow(), b = k && bookOf('l' + n, k); if (!b) return null; const d = (A.S.book || {})[b.store] || {}; return { title: b.title, n: b.ex.filter(e => d[e.id]).length, of: b.ex.length }; };

  /* ---------------- NOTE-NAMING IN A MINUTE (Level 2 and Level 3 side trails) ----------------
     The notes come from the pupil's own books up to that level (letter names only – no sharps or flats).
     Level 2: get 30 for the badge. Level 3: as many as you can – 10 okay, 20 good, 30 brilliant (badge at 30). */
  const SPEED_TIME = 60;
  const SPEED = {
    'l2-speed': { lv: 2, books: ['l1', 'l2'], goal: 30, icon: '⚡', title: 'Name 30 notes in a minute' },
    'l3-speed': { lv: 3, books: ['l1', 'l2', 'l3'], goal: 30, icon: '🏅', title: 'Note names in a minute', acc: ['F#', 'Bb'], bands: [[30, '🌟 Brilliant!'], [20, '⭐ Good!'], [10, '👍 Okay']] }
  };
  const band = (c, n) => (c.bands || []).find(([min]) => n >= min);
  const spd = { on: false };
  function speedPool(c) {
    const key = bookKeyNow(), out = new Set();
    if (key) c.books.forEach(l => { const b = bookOf(l, key); if (b) b.ex.forEach(e => e.bars.forEach(bar => bar.forEach(n => { if (n.p && /^[A-G]-?\d$/.test(n.p)) out.add(n.p); }))); });
    const clef = key ? (TUNE_FAM[key] || {}).clef || 'treble' : clefNow();
    let pool = [...out];
    if (pool.length < 5) pool = clef === 'bass' ? ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'] : ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
    pool.sort((a, b) => N.midi(a) - N.midi(b));
    // Level 3: F♯ and B♭ too, wherever they fall inside the pupil's range (each twice, so they come up often enough to learn)
    const lo = N.midi(pool[0]), hi = N.midi(pool[pool.length - 1]), extra = [];
    (c.acc || []).forEach(a => [2, 3, 4, 5].forEach(o => { const q = a + o, m = N.midi(q); if (m >= lo && m <= hi) extra.push(q, q); }));
    return { pool: pool.concat(extra), shown: pool.concat(extra.filter((q, i) => i % 2 === 0)).sort((a, b) => N.midi(a) - N.midi(b) || a.length - b.length), clef };
  }
  function speedStop() { spd.on = false; clearInterval(spd.tick); clearTimeout(spd.wait); if (spd.key) document.removeEventListener('keydown', spd.key); spd.key = null; }
  function speedView(id = 'l2-speed') {
    speedStop();
    const c = SPEED[id], SPEED_GOAL = c.goal, L = A.LEVELS[c.lv - 1], t = TRAILS.find(x => x.id === id), st = A.S.trails[id] || {};
    const { pool, shown, clef } = speedPool(c);
    const best = st.best || 0, bb = band(c, best);
    const LET = c.acc ? ['C', 'D', 'E', 'F', 'F#', 'G', 'A', 'Bb', 'B'] : 'CDEFGAB'.split('');
    $('#view').innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-go="#map">← Mountain</button><div class="crumb" style="--lc:${L.colour}">Level ${c.lv} · Side trail</div></div>
      <div class="stage-head card"><div><h2>${c.icon} ${esc(c.title)} <span class="cr-tag theory">Theory</span></h2><p class="muted">${esc(t.desc)}</p><p class="sqa">📓 Logbook – ${esc(t.book)}</p></div>
        <div class="reward ${trailDone(t.id) ? 'got' : ''}"><span class="gear-big">${t.gear.e}</span><small>${trailDone(t.id) ? 'You have the' : `Get ${SPEED_GOAL} right to earn the`}</small><b>${esc(t.gear.n)}</b></div></div>
      <div class="card speed-card">
        <div class="speed-top"><span class="speed-time" id="sp-time">⏱ ${SPEED_TIME}</span><span class="speed-score" id="sp-score">✅ ${c.bands ? 0 : '0 / ' + SPEED_GOAL}</span><span class="speed-best">🏆 Best: <b>${best}</b>${bb ? ` <small>${bb[1]}</small>` : ''}</span></div>
        ${c.bands ? `<div class="speed-bands">${c.bands.slice().reverse().map(([n, w]) => `<span>${w} <b>${n}+</b></span>`).join('')}</div>` : ''}
        <div class="speed-bar"><div id="sp-fill" style="width:0%"></div></div>
        <div class="speed-note" id="sp-note"><p class="muted">Your notes: <b>${shown.map(p => nice(p.replace(/-?\d+$/, ''))).join(' ')}</b> in the ${clef} clef.<br>A note appears – tap its letter name as fast as you can. You can also type the letter on a keyboard.</p></div>
        <div class="speed-keys${c.acc ? ' acc' : ''}" id="sp-keys">${LET.map(l => `<button class="btn speed-key${l.length > 1 ? ' sk-acc' : ''}" data-l="${l}" disabled>${nice(l)}</button>`).join('')}</div>
        <div class="pal-row" style="justify-content:center"><button class="btn primary big" id="sp-go">▶ Start – 60 seconds</button></div>
        <div id="sp-fb"></div>
      </div>`;
    A.bindGo();
    $('#sp-go').onclick = () => { Sound.unlock(); speedRun(pool, clef, id); };
  }
  function speedRun(pool, clef, id) {
    const c = SPEED[id], SPEED_GOAL = c.goal;
    speedStop();
    const go = $('#sp-go'), keys = [...document.querySelectorAll('.speed-key')], fb = $('#sp-fb');
    go.hidden = true; fb.innerHTML = '';
    let right = 0, wrong = 0, left = SPEED_TIME, cur = null, busy = false;
    const miss = {};
    const show = () => {
      let p; do p = pool[Math.floor(Math.random() * pool.length)]; while (pool.length > 1 && p === cur);
      cur = p; busy = false;
      $('#sp-note').innerHTML = N.staff({ clef, notes: [{ p, d: 4, acc: accOf(p) }], minWidth: 150, scale: 1.7 });
      keys.forEach(k => { k.classList.remove('right', 'wrong'); k.disabled = false; });
    };
    const answer = l => {
      if (!spd.on || busy) return;
      const name = cur.replace(/-?\d+$/, ''), ok = l === name, btn = keys.find(k => k.dataset.l === l);
      busy = true;
      if (ok) { right++; btn.classList.add('right'); try { Sound.tone(N.midi(cur) - instT(), 0, 0.3, { vol: 0.45 }); } catch (e) {} spd.wait = setTimeout(show, 150); }
      else { wrong++; miss[cur] = (miss[cur] || 0) + 1; btn.classList.add('wrong'); keys.find(k => k.dataset.l === name).classList.add('right'); spd.wait = setTimeout(show, 700); }
      $('#sp-score').innerHTML = c.bands ? `✅ ${right}${band(c, right) ? ' ' + band(c, right)[1].split(' ')[0] : ''}` : `✅ ${right} / ${SPEED_GOAL}`;
      $('#sp-fill').style.width = Math.min(100, right / SPEED_GOAL * 100) + '%';
    };
    keys.forEach(k => k.onclick = () => answer(k.dataset.l));
    spd.key = e => { const l = (e.key || '').toUpperCase(); if (/^[A-G]$/.test(l)) { e.preventDefault(); answer(l); } };   // letters on a keyboard; F♯ and B♭ by tapping
    document.addEventListener('keydown', spd.key);
    // 3-2-1 then go
    let n = 3;
    keys.forEach(k => k.disabled = true);
    $('#sp-note').innerHTML = `<div class="speed-count">${n}</div>`;
    spd.tick = setInterval(() => {
      n--;
      if (n > 0) { $('#sp-note').innerHTML = `<div class="speed-count">${n}</div>`; return; }
      clearInterval(spd.tick);
      spd.on = true; show();
      spd.tick = setInterval(() => {
        left--; const tm = $('#sp-time'); if (!tm) { speedStop(); return; }
        tm.textContent = '⏱ ' + left; tm.classList.toggle('low', left <= 10);
        if (left <= 0) finish();
      }, 1000);
    }, 800);
    const finish = () => {
      speedStop();
      keys.forEach(k => { k.disabled = true; k.classList.remove('right', 'wrong'); });
      const st = A.S.trails[id] = A.S.trails[id] || {};
      const newBest = right > (st.best || 0); if (newBest) st.best = right;
      st.tries = (st.tries || 0) + 1; A.save();
      const tricky = Object.keys(miss).sort((a, b) => miss[b] - miss[a]).slice(0, 3);
      $('#sp-note').innerHTML = `<div class="speed-done"><div class="speed-big">${right}</div><div>notes named correctly${wrong ? ` · ${wrong} wrong` : ''}</div></div>`;
      const bd = band(c, right), next = c.bands && c.bands.slice().reverse().find(([min]) => right < min);
      fb.innerHTML = `${newBest && st.tries > 1 ? '<p class="good">🏆 A new personal best!</p>' : ''}
        ${c.bands ? `<p class="speed-verdict">${bd ? `<b>${bd[1]}</b>` : '<b>Keep practising!</b>'}${next ? ` Get <b>${next[0]}</b> for ${next[1]}` : ' The top score – amazing reading!'}</p>`
        : right >= SPEED_GOAL ? '<p class="good">⚡ Lightning fast – 30 or more in a minute!</p>' : `<p>${right >= 20 ? 'So close!' : right >= 10 ? 'Good going!' : 'Keep practising!'} Only <b>${SPEED_GOAL - right}</b> more to reach ${SPEED_GOAL}.</p>`}
        ${tricky.length ? `<div class="speed-tricky"><p>Notes to practise:</p>${N.staff({ clef, notes: tricky.map(p => ({ p, d: 4, acc: accOf(p), label: nice(p.replace(/-?\d+$/, '')) })), minWidth: 80 + tricky.length * 60, scale: 1.1 })}</div>` : ''}`;
      const sb = band(c, st.best); document.querySelector('.speed-best').innerHTML = `🏆 Best: <b>${st.best}</b>${sb ? ` <small>${sb[1]}</small>` : ''}`;
      go.hidden = false; go.textContent = '↻ Have another go';
      if (right >= SPEED_GOAL && !trailDone(id)) complete(id, 50, `<p>You named <b>${right}</b> notes in a minute – that's speedy reading! Tick it off in your paper logbook too.</p>`);
      else if (right >= SPEED_GOAL) A.celebrate();
    };
  }

  /* ---------------- routing for the new screens ---------------- */
  function view(name, arg) {
    leave();
    if (name === 'compose' && CSPEC[arg]) { composeView(arg); return true; }
    if (name === 'practice') { practiceView(); return true; }
    if (name === 'book' || name === 'tunes' || name === 'rhythm' || name === 'grade1' || name === 'duets') { bookView(arg, name); cleanup.push(() => { clearTimeout(playEx.t); if (recordEx.stop) recordEx.stop(); if (checkRhythm.stop) checkRhythm.stop(); }); return true; }
    if (name === 'trail') {
      if (arg === 'l1-clef') { drawRoute(); return true; }
      if (arg === 'l1-listen') { listenView(); return true; }
      if (SPEED[arg]) { speedView(arg); cleanup.push(speedStop); return true; }
      const m = /^l([1-4])-call$/.exec(arg || '');
      if (m) { callView(+m[1]); cleanup.push(() => { clearTimeout(cc.wait); (cc.timers || []).forEach(clearTimeout); cc.timers = []; ccStop(); }); return true; }
      if (arg === 'pack') { packView(); return true; }
    }
    return false;
  }

  function init(api) { A = api; }
  return { init, view, leave, list, trailDone, TRAILS, cc, pitchOf, notesFrom, snapPc, LEEWAY, teacherCode: () => teacherCode(), grade1Progress, duetProgress, careCard, bindCare, perfCard, bindPerf, stampHTML, bindStamps, printLogbook, PERF, bookProgress, tunesProgress, rhythmProgress };
})();
