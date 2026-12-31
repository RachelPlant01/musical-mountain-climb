/* =====================================================================
   Musical Mountain Climb — the climbing route
   Levels, camps (stages), gear, and the question generators.
   Based on the "Musical Mountain Climb" pupil logbook (Base Camp →
   Forest Path → Ridge Trail → Summit) and the SQA National 5 Music
   course specification (concept lists N3–N5 and music literacy, v3.2).

   Each generator returns a question:
   { prompt, visual, play, playLabel, options, answer, cols,
     hints:[html | {html, acts:[{label, run(el)}]}],
     steps:[{prompt, visual, options, answer, done}],   ← scaffolded route
     explain, reveal }
   ===================================================================== */
const Content = (() => {
  const N = Notation;
  const cfg = { clef: 'treble' };            // set by the app from Settings

  /* ---------------- helpers ---------------- */
  const R = {
    int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    pick: a => a[Math.floor(Math.random() * a.length)],
    shuffle: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    sample: (a, n) => R.shuffle(a).slice(0, n),
    chance: p => Math.random() < p
  };
  const O = (answer, pool, n = 4) => R.shuffle([answer, ...R.sample([...new Set(pool)].filter(x => x !== answer), n - 1)]);
  const clefNow = () => cfg.clef === 'both' ? R.pick(['treble', 'bass']) : cfg.clef;
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ABC = ['A', 'B', 'C', 'D'];
  const nice = p => p.replace('#', '♯').replace(/([A-G])b/, '$1♭').replace(/\d/, '');

  const NAMES = { 4: 'semibreve', 3: 'dotted minim', 2: 'minim', 1.5: 'dotted crotchet', 1: 'crotchet', 0.75: 'dotted quaver', 0.5: 'quaver', 0.25: 'semiquaver' };
  const beatsWord = d => ({ 1: '1 beat', 0.5: '½ a beat', 0.25: '¼ of a beat', 1.5: '1½ beats', 0.75: '¾ of a beat' }[d] || d + ' beats');
  function beatBoxes(d) {
    let s = '';
    for (let i = 0; i < Math.floor(d + 1e-6); i++) s += '<span class="bb"></span>';
    const f = d - Math.floor(d + 1e-6);
    if (f > 0.4) s += '<span class="bb half"></span>';
    return `<span class="bbs">${s}</span>`;
  }
  function beatTable(vals = [4, 2, 1], rests = false) {
    return `<table class="beat-table">${vals.map(d => `<tr><td>${N.staff({ clef: 'perc', notes: [{ d, rest: rests }], minWidth: 56, scale: 0.7 })}</td><td><b>${NAMES[d]}${rests ? ' rest' : ''}</b></td><td>${beatsWord(d)}</td><td>${beatBoxes(d)}</td></tr>`).join('')}</table>`;
  }
  function countLabel(s, d, per = 4) {
    const b = Math.floor(s + 1e-6) % per + 1;
    const f = s - Math.floor(s + 1e-6);
    if (f > 0.7) return 'a';
    if (f > 0.4) return '&';
    if (f > 0.2) return 'e';
    if (d > 1.01) return b + '–' + ((Math.floor(s + d - 1e-6)) % per + 1);
    return String(b);
  }
  // rhythm array → stave notes (numbers, or {d, rest})
  function rNotes(bar, o = {}) {
    let s = 0;
    const out = [];
    bar.forEach((x, i) => {
      const d = x.d || x, rest = !!x.rest;
      if (o.barEvery && i > 0 && Math.abs(s % o.barEvery) < 1e-6) out.push({ bar: 1 });
      out.push({ p: 'B4', d, rest, label: o.counts ? countLabel(s, d, o.per || 4) : (o.beats ? (rest ? '' : String(d).replace('0.5', '½')) : undefined) });
      s += d;
    });
    if (o.end) out.push({ fin: 1 });
    return out;
  }
  // A rhythm on a stave. On a phone, rhythms longer than one bar put each bar on its own line,
  // so the notes stay big enough to tell minims from crotchets.
  const rStaff = (bar, o = {}) => {
    const per = o.barEvery || (o.time ? o.time[0] * 4 / o.time[1] : 0), total = bar.reduce((a, x) => a + (x.d || x), 0);
    if (typeof window !== 'undefined' && window.innerWidth < 600 && per && total > per + 1e-6) {
      const groups = []; let s = 0, cur = [];
      bar.forEach(x => { cur.push(x); s += x.d || x; if (Math.abs(s / per - Math.round(s / per)) < 1e-6) { groups.push(cur); cur = []; } });
      if (cur.length) groups.push(cur);
      return `<div class="stave-stack">${groups.map((g, i) => N.staff({ clef: 'perc', time: i === 0 ? o.time : null, scale: o.scale || 0.9,
        notes: rNotes(g, Object.assign({}, o, { barEvery: 0, end: i === groups.length - 1 ? o.end : false })).concat(i < groups.length - 1 ? [{ bar: 1 }] : []) })).join('')}</div>`;
    }
    return N.staff(Object.assign({ clef: 'perc', time: o.time, notes: rNotes(bar, o), scale: o.scale || 0.9 }));
  };

  function randBar(total = 4, vals = [1, 1, 1, 2, 2, 3, 4]) {
    let left = total; const out = [];
    while (left > 1e-6) { const c = vals.filter(v => v <= left + 1e-6); const v = R.pick(c); out.push(v); left -= v; }
    return out;
  }
  function mutateSimple(bar) {
    const tries = [];
    for (let i = 0; i < bar.length - 1; i++) if (bar[i] !== bar[i + 1]) { const b = bar.slice(); [b[i], b[i + 1]] = [b[i + 1], b[i]]; tries.push(b); }
    for (let i = 0; i < bar.length - 1; i++) if (bar[i] === 1 && bar[i + 1] === 1) tries.push([...bar.slice(0, i), 2, ...bar.slice(i + 2)]);
    bar.forEach((v, i) => {
      if (v === 2) tries.push([...bar.slice(0, i), 1, 1, ...bar.slice(i + 1)]);
      if (v === 4) tries.push([...bar.slice(0, i), 2, 2, ...bar.slice(i + 1)]);
      if (v === 3) tries.push([...bar.slice(0, i), 2, 1, ...bar.slice(i + 1)], [...bar.slice(0, i), 1, 2, ...bar.slice(i + 1)]);
    });
    return tries.length ? R.pick(tries) : randBar(bar.reduce((a, b) => a + b, 0));
  }
  // beat units for richer rhythms (L3+)
  const UNITS = {
    1: [[1], [1], [0.5, 0.5], [0.5, 0.5], [0.25, 0.25, 0.25, 0.25], [0.5, 0.25, 0.25], [0.25, 0.25, 0.5]],
    2: [[2], [1.5, 0.5]],
    3: [[3]]
  };
  const UNITS_NOSEMI = { 1: [[1], [1], [0.5, 0.5], [0.5, 0.5]], 2: [[2], [1.5, 0.5], [1.5, 0.5]] };
  function unitBar(total, table = UNITS) {
    const units = []; let left = total;
    while (left > 0) {
      const sizes = Object.keys(table).map(Number).filter(s => s <= left);
      const size = R.pick(sizes.concat(sizes.includes(1) ? [1, 1] : []));
      units.push(R.pick(table[size])); left -= size;
    }
    return units;
  }
  function mutateUnits(units, table = UNITS) {
    for (let t = 0; t < 30; t++) {
      const i = R.int(0, units.length - 1);
      const size = units[i].reduce((a, b) => a + b, 0);
      const alt = R.pick(table[size] || [units[i]]);
      if (!eq(alt, units[i])) { const u = units.slice(); u[i] = alt; return u; }
    }
    return unitBar(units.flat().reduce((a, b) => a + b, 0), table);
  }
  const flat = units => units.flat();

  // melodic helpers
  const pool5 = clef => clef === 'bass' ? ['C3', 'D3', 'E3', 'F3', 'G3'] : ['C4', 'D4', 'E4', 'F4', 'G4'];
  const pool8 = clef => clef === 'bass' ? ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'] : ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
  function walk(len, pool, leaps = false) {
    let i = R.int(0, pool.length - 1);
    const out = [pool[i]];
    for (let k = 1; k < len; k++) {
      const moves = (leaps ? [-1, 1, -2, 2, -3, 3, 0] : [-1, 1, -1, 1, 0, -2, 2]).filter(m => i + m >= 0 && i + m < pool.length);
      i += R.pick(moves); out.push(pool[i]);
    }
    return out;
  }
  const contour = pat => pat.slice(1).map((p, i) => { const a = N.midi(pat[i]), b = N.midi(p); return b > a ? 'up' : b < a ? 'down' : 'same'; }).join(', ');
  function melodyDistractors(pat, pool, n = 2) {
    const out = []; let guard = 0;
    while (out.length < n && guard++ < 200) {
      const c = pat.slice();
      const i = R.int(1, pat.length - 1);
      c[i] = R.pick(pool.filter(p => p !== pat[i]));
      if (!eq(c, pat) && !out.some(o => eq(o, c)) && (contour(c) !== contour(pat) || guard > 100)) out.push(c);
    }
    return out;
  }
  const playMel = (pat, bpm = 80, d = 1) => () => Sound.seq(pat.map(p => ({ m: N.midi(p), d })), bpm);

  /* ---------------- shared question builders ---------------- */

  // ---- note values ----
  function qNoteValues(vals = [4, 3, 2, 1]) {
    const v = R.pick(vals);
    const pic = N.staff({ clef: 'perc', notes: [{ d: v }], minWidth: 90, scale: 1.5 });
    const t = R.int(0, 2);
    const hints = [
      'Look at the note head first: is it <b>filled in</b> (black) or <b>hollow</b> (white)? Does it have a <b>stem</b>? Is there a <b>dot</b>?',
      { html: 'Here are the notes you need:' + beatTable(vals) }
    ];
    if (t === 0) return {
      prompt: 'What is this note called?', visual: pic,
      options: O(NAMES[v], vals.map(x => NAMES[x])), answer: NAMES[v], hints,
      explain: `This is a <b>${NAMES[v]}</b>. It lasts ${beatsWord(v)}.`
    };
    if (t === 1) return {
      prompt: 'How many beats does this note last?', visual: pic,
      options: ['1', '2', '3', '4'], answer: String(v), cols: 4, hints,
      explain: `A <b>${NAMES[v]}</b> lasts ${beatsWord(v)}.`
    };
    const [a, b] = R.sample(vals, 2);
    const longer = a > b ? 'A' : 'B';
    return {
      prompt: 'Which note lasts <b>longer</b>?',
      options: [{ key: 'A', html: N.staff({ clef: 'perc', notes: [{ d: a }], minWidth: 80, scale: 1.4 }) }, { key: 'B', html: N.staff({ clef: 'perc', notes: [{ d: b }], minWidth: 80, scale: 1.4 }) }],
      answer: longer, cols: 2, hints,
      explain: `A is a ${NAMES[a]} (${beatsWord(a)}); B is a ${NAMES[b]} (${beatsWord(b)}).`
    };
  }

  // ---- reading the stave ----
  const MNEMO = {
    treble: { lines: ['E', 'G', 'B', 'D', 'F'], lineWords: 'Every Good Boy Deserves Football', spaces: ['F', 'A', 'C', 'E'], spaceWords: 'F A C E (spells FACE)' },
    bass: { lines: ['G', 'B', 'D', 'F', 'A'], lineWords: 'Glasgow Buses Drive Fast Always', spaces: ['A', 'C', 'E', 'G'], spaceWords: 'All Cows Eat Grass' }
  };
  const RANGES = {
    treble: { five: ['C4', 'D4', 'E4', 'F4', 'G4'], six: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4'], full: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5'] },
    bass: { five: ['C3', 'D3', 'E3', 'F3', 'G3'], six: ['C3', 'D3', 'E3', 'F3', 'G3', 'A3'], full: ['F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'] }
  };
  function mnemoHTML(clef, onLine, which) {
    const m = MNEMO[clef];
    const arr = onLine ? m.lines : m.spaces;
    return `<div class="mnemo"><div class="mn-title">${onLine ? 'Lines' : 'Spaces'} (bottom → top): <i>${onLine ? m.lineWords : m.spaceWords}</i></div><div class="mn-row">${arr.map((L, i) => `<span class="${i === which ? 'on' : ''}">${L}</span>`).join('')}</div></div>`;
  }
  function qStave(set = 'full', allowClefQ = true) {
    const clef = clefNow();
    if (allowClefQ && R.chance(0.1)) {
      return {
        prompt: 'Which clef is this?',
        visual: N.staff({ clef, notes: [{ gap: 60 }], minWidth: 120, scale: 1.1 }),
        options: ['Treble clef', 'Bass clef'], answer: clef === 'treble' ? 'Treble clef' : 'Bass clef', cols: 2,
        hints: ['The <b>treble clef</b> curls around the G line (2nd line up). The <b>bass clef</b> has two dots either side of the F line (4th line up).'],
        explain: clef === 'treble' ? 'The treble clef (G clef) is used for higher instruments like flute, clarinet and trumpet.' : 'The bass clef (F clef) is used for lower instruments like trombone, euphonium, tuba and bassoon.'
      };
    }
    const range = RANGES[clef][set];
    const p = R.pick(range);
    const L = N.letter(p);
    const rel = N.diat(p) - N.BOTTOM[clef];
    const visual = N.staff({ clef, notes: [{ p, d: 4 }], minWidth: 130, scale: 1.45 });
    const q = {
      prompt: 'What is the name of this note?', visual,
      options: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], answer: L, cols: 7,
      explain: `This note is <b>${L}</b>.`
    };
    if (rel >= 0 && rel <= 8) {
      const onLine = rel % 2 === 0;
      const which = onLine ? rel / 2 : (rel - 1) / 2;
      const ord = ['1st (bottom)', '2nd', '3rd', '4th', '5th (top)'];
      q.steps = [
        { prompt: 'Is the note sitting <b>on a line</b> (the line goes through the middle of it) or <b>in a space</b>?', visual, options: ['On a line', 'In a space'], answer: onLine ? 'On a line' : 'In a space', cols: 2, done: onLine ? 'It is on a line.' : 'It is in a space.' },
        { prompt: `Which ${onLine ? 'line' : 'space'} is it, counting up from the bottom?`, visual, options: ord.slice(0, onLine ? 5 : 4).map(s => onLine ? s : s.replace(' (bottom)', '').replace(' (top)', '')), answer: onLine ? ord[which] : ord[which].replace(' (bottom)', '').replace(' (top)', ''), cols: onLine ? 5 : 4, done: mnemoHTML(clef, onLine, which) }
      ];
      q.hints = [{ html: mnemoHTML(clef, true, -1) + mnemoHTML(clef, false, -1) }];
      q.explain += onLine ? ` It is on the ${ord[which].split(' ')[0]} line: <i>${MNEMO[clef].lineWords}</i>.` : ` It is in the ${ord[which].split(' ')[0]} space: <i>${MNEMO[clef].spaceWords}</i>.`;
    } else {
      const below = rel < 0;
      const startL = below ? MNEMO[clef].lines[0] : MNEMO[clef].lines[4];
      const startIdx = N.BOTTOM[clef] + (below ? 0 : 8);
      const ladder = [];
      for (let k = startIdx; below ? k >= N.diat(p) : k <= N.diat(p); k += below ? -1 : 1) ladder.push(N.fromDiat(k)[0]);
      q.steps = [{
        prompt: 'Is this note <b>below</b> the stave or <b>above</b> it?', visual, options: ['Below the stave', 'Above the stave'], answer: below ? 'Below the stave' : 'Above the stave', cols: 2,
        done: `Start on the ${below ? 'bottom' : 'top'} line (<b>${startL}</b>) and count ${below ? 'down' : 'up'} one letter for every line and space:<div class="mnemo"><div class="mn-row">${ladder.map((x, i) => `<span class="${i === ladder.length - 1 ? 'on' : ''}">${i === ladder.length - 1 ? '?' : x}</span>`).join('<b class="arrow">' + (below ? '↓' : '↑') + '</b>')}</div></div>`
      }];
      if (clef === 'treble' && p === 'C4') q.explain += ' Middle C sits on its own little ledger line below the treble stave.';
      if (clef === 'bass' && p === 'C4') q.explain += ' Middle C sits on its own little ledger line above the bass stave.';
      q.hints = [`Ledger lines are little extra lines for notes that don't fit on the stave. Count letter by letter from the nearest stave line: musical letters go A B C D E F G, then start again at A.`];
    }
    return q;
  }

  // ---- echo the pattern (aural) ----
  function qEcho(len = 3, poolFn = pool5, bpm = 84) {
    const clef = clefNow() === 'bass' ? 'bass' : 'treble';
    const pool = poolFn(clef);
    const pat = walk(len, pool, len > 4);
    const dis = melodyDistractors(pat, pool, 2);
    const all = R.shuffle([pat, ...dis]);
    const options = all.map((pt, i) => ({ key: ABC[i], html: N.staff({ clef, notes: pt.map(p => ({ p, d: 1 })), scale: 0.78 }), sub: contour(pt) }));
    const answer = ABC[all.findIndex(x => eq(x, pat))];
    const cOpts = O(contour(pat), all.map(contour).concat(dis.map(contour)), Math.min(3, new Set(all.map(contour)).size));
    return {
      prompt: `Listen to the ${len} notes. Which pattern did you hear?`,
      play: playMel(pat, bpm), playLabel: `▶ Play the ${len} notes`,
      options, answer, cols: 3, showSubOnHelp: true,
      steps: cOpts.length > 1 ? [{
        prompt: 'Listen again. After the first note, does each note go <b>up</b>, <b>down</b> or stay the <b>same</b>?',
        options: cOpts, answer: contour(pat), cols: 1,
        done: `The tune went: <b>${contour(pat)}</b>. Now find the pattern that moves like that (the arrows are written under each one).`
      }] : null,
      hints: [{ html: 'Hear it slowly, one note at a time:', acts: [{ label: '🐢 Play slowly', run: () => Sound.seq(pat.map(p => ({ m: N.midi(p), d: 1 })), 50) }] }],
      explain: `You heard pattern <b>${answer}</b>: ${pat.map(nice).join(' – ')}.`
    };
  }

  // ---- clap it back (aural rhythm) ----
  function qClap(o = {}) {
    const bars = o.bars || 1;
    let answerBar, dist;
    if (o.units) {
      const table = o.table || UNITS_NOSEMI;
      const u = []; for (let b = 0; b < bars; b++) u.push(...unitBar(4, table));
      answerBar = flat(u);
      dist = [];
      let g = 0;
      while (dist.length < 2 && g++ < 60) { const m = flat(mutateUnits(u, table)); if (!eq(m, answerBar) && !dist.some(x => eq(x, m))) dist.push(m); }
    } else {
      answerBar = []; for (let b = 0; b < bars; b++) answerBar.push(...randBar(4, o.vals || [1, 1, 1, 2, 2, 3, 4]));
      dist = [];
      let g = 0;
      while (dist.length < 2 && g++ < 60) {
        const m = mutateSimple(answerBar);
        if (m.reduce((a, b) => a + b, 0) === answerBar.reduce((a, b) => a + b, 0) && !eq(m, answerBar) && !dist.some(x => eq(x, m))) dist.push(m);
      }
    }
    const all = R.shuffle([answerBar, ...dist]);
    const answer = ABC[all.findIndex(x => eq(x, answerBar))];
    const bpm = o.bpm || 80;
    const options = all.map((b, i) => ({ key: ABC[i], html: rStaff(b, { time: [4, 4], barEvery: 4, end: true, scale: bars > 1 ? 0.85 : 0.95 }), helpHtml: rStaff(b, { time: [4, 4], barEvery: 4, end: true, counts: true, scale: bars > 1 ? 0.7 : 0.85 }) }));
    const nNotes = answerBar.length;
    const countSet = new Set([nNotes, ...all.map(b => b.length)]);
    for (let k = 1; countSet.size < 3; k++) { countSet.add(nNotes + k); if (countSet.size < 3 && nNotes - k > 0) countSet.add(nNotes - k); }
    const countOpts = [...countSet].sort((a, b) => a - b);
    return {
      prompt: `Listen to the rhythm (after a ${4}-click count-in). Which rhythm did you hear?`,
      play: () => Sound.rhythm(answerBar, bpm, { beats: 4 }), playLabel: '▶ Play the rhythm',
      options, answer, cols: bars > 1 ? 1 : 3, showHelpHtml: true,
      steps: countOpts.length > 1 && new Set(all.map(b => b.length)).size > 1 ? [{
        prompt: 'Listen again and count: <b>how many notes</b> did you hear?',
        options: countOpts.map(String), answer: String(nNotes), cols: countOpts.length,
        done: `You heard <b>${nNotes}</b> notes. The counting (1 2 3 4) is now written under each rhythm.`
      }] : null,
      hints: [{ html: 'Hear it again with a loud metronome – count 1 2 3 4 out loud:', acts: [{ label: '🔊 Play with loud counting', run: () => Sound.rhythm(answerBar, bpm - 15, { beats: 4, loudMetro: true }) }] }],
      explain: `It was rhythm <b>${answer}</b>.`
    };
  }

  /* ================= LEVEL 1: BASE CAMP ================= */
  const L1 = [
    {
      id: 'l1-values', title: 'Notes, rests, bars & time', kind: 'theory', gear: { e: '🥾', n: 'Walking boots' },
      desc: 'How long notes and rests last, single and double bar lines, and 3/4 and 4/4 time.',
      sqa: 'N3 literacy: crotchet, minim, dotted minim, semibreve; rests; bar lines; 3/4 and 4/4',
      gen: () => { const r = Math.random(); return r < 0.4 ? qNoteValues([4, 3, 2, 1]) : r < 0.6 ? qRestOnly() : r < 0.8 ? qBarLines() : qTimeSig(); }
    },
    {
      id: 'l1-stave', title: 'Reading the stave', kind: 'theory', gear: { e: '🗺️', n: 'Trail map' },
      desc: 'Read and name your first five notes, and spot the treble or bass clef.',
      sqa: 'N3 literacy: lines and spaces of the treble clef',
      gen: () => qStave('five')
    },
    {
      id: 'l1-echo', title: 'Echo the notes', kind: 'aural', gear: { e: '🔦', n: 'Head torch' },
      desc: 'Listen to a 3-note pattern and find it on the stave.',
      sqa: 'Logbook aural: play back a 3-note pattern',
      gen: () => qEcho(3)
    },
    {
      id: 'l1-clap', title: 'Clap it back', kind: 'aural', gear: { e: '⛏️', n: 'Pickaxe' },
      desc: 'Hear a rhythm of crotchets, minims and semibreves and find it.',
      sqa: 'Logbook aural: clap patterns of crotchets, minims and semibreves',
      gen: () => qClap({ vals: [1, 1, 1, 2, 2, 3, 4] })
    }
  ];

  /* ================= LEVEL 2: FOREST PATH ================= */
  // ---- dotted minims and dotted crotchets (Level 2) ----
  function qDotted() {
    const VALS = [4, 3, 2, 1.5, 1, 0.5];
    const hints = [
      'A <b>dot</b> after a note makes it longer: it adds on <b>half</b> of the note again.',
      { html: 'Minim 2 + 1 = <b>dotted minim 3</b>. Crotchet 1 + ½ = <b>dotted crotchet 1½</b>.' + beatTable([3, 2, 1.5, 1, 0.5]) }
    ];
    const pic = d => N.staff({ clef: 'perc', notes: [{ d }], minWidth: 90, scale: 1.5 });
    const t = R.int(0, 5);
    if (t === 0) { const d = R.pick([3, 1.5]); return {
      prompt: 'What is this note called?', visual: pic(d),
      options: R.shuffle(d === 3 ? ['dotted minim', 'minim', 'dotted crotchet', 'semibreve'] : ['dotted crotchet', 'crotchet', 'dotted minim', 'quaver']), answer: NAMES[d], hints,
      explain: `This is a <b>${NAMES[d]}</b>. It lasts ${beatsWord(d)}.`
    }; }
    if (t === 1) { const d = R.pick([3, 1.5]); return {
      prompt: 'How many beats does this note last?', visual: pic(d),
      options: ['1', '1½', '2', '3'], answer: d === 3 ? '3' : '1½', cols: 4, hints,
      explain: d === 3 ? 'A <b>dotted minim</b>: minim 2 + half of 2 (1) = <b>3 beats</b>.' : 'A <b>dotted crotchet</b>: crotchet 1 + half of 1 (½) = <b>1½ beats</b>.'
    }; }
    if (t === 2) return {
      prompt: 'What does a <b>dot</b> after a note do?',
      options: R.shuffle(['Adds half of the note\'s length again', 'Makes the note twice as long', 'Makes the note short and detached', 'Makes the note louder']),
      answer: 'Adds half of the note\'s length again', hints: [hints[1]],
      explain: 'A dot <b>adds half of the note again</b>: a minim (2) becomes 3 beats, a crotchet (1) becomes 1½ beats. (A dot <i>above or below</i> the note head is different – that is staccato.)'
    };
    if (t === 3) { const it = R.pick([
        { bar: [1.5, 0.5], a: '2 beats', ex: 'Dotted crotchet 1½ + quaver ½ = <b>2 beats</b>.' },
        { bar: [3, 1], a: '4 beats', ex: 'Dotted minim 3 + crotchet 1 = <b>4 beats</b> – a whole bar of 4/4.' },
        { bar: [1, 3], a: '4 beats', ex: 'Crotchet 1 + dotted minim 3 = <b>4 beats</b> – a whole bar of 4/4.' },
        { bar: [1.5, 0.5, 1], a: '3 beats', ex: '1½ + ½ + 1 = <b>3 beats</b>.' },
        { bar: [3], a: '3 beats', ex: 'A dotted minim on its own = <b>3 beats</b> – a whole bar of 3/4.' }]);
      return {
        prompt: 'Add up the beats. How many beats is this altogether?', visual: rStaff(it.bar, { scale: 1.05 }),
        options: ['2 beats', '3 beats', '4 beats', '5 beats'], answer: it.a, cols: 2, hints, explain: it.ex
      };
    }
    if (t === 4) {
      const GOOD = [[3, 1], [1, 3], [1.5, 0.5, 2], [2, 1.5, 0.5], [1.5, 0.5, 1.5, 0.5], [1, 1, 1.5, 0.5], [1.5, 0.5, 1, 1]];
      const BAD = [[3, 2], [3, 1, 1], [1.5, 2], [1.5, 0.5, 1.5], [2, 1.5], [1, 1.5, 0.5], [3, 0.5], [1.5, 1.5, 2]];
      const good = R.pick(GOOD), bad = R.sample(BAD, 2), all = R.shuffle([good, ...bad]);
      const answer = ABC[all.indexOf(good)];
      const lab = b => b.map(v => ({ p: 'B4', d: v, label: String(v).replace('1.5', '1½').replace('0.5', '½') }));
      return {
        prompt: 'In <b>4/4</b> every bar has 4 beats. Which bar is correct?',
        options: all.map((b, i) => ({ key: ABC[i], html: rStaff(b, { time: [4, 4], end: true, scale: 0.85 }), helpHtml: N.staff({ clef: 'perc', time: [4, 4], notes: [...lab(b), { fin: 1 }], scale: 0.85 }) })),
        answer, cols: 3, showHelpHtml: true,
        hints: [{ html: 'Add up the beats in each bar – the beats are now written under every note. Remember: dotted minim = 3, dotted crotchet = 1½.' + beatTable([3, 2, 1.5, 1, 0.5]) }],
        explain: `Bar <b>${answer}</b> adds up to exactly 4 beats.`
      };
    }
    const it = R.pick([
      { bar: [1.5, null, 2], a: 'quaver', ex: '1½ + <b>½</b> + 2 = 4. A quaver lasts ½ a beat.' },
      { bar: [null, 1], a: 'dotted minim', ex: '<b>3</b> + 1 = 4. A dotted minim lasts 3 beats.' },
      { bar: [1, null], a: 'dotted minim', ex: '1 + <b>3</b> = 4. A dotted minim lasts 3 beats.' },
      { bar: [null, 0.5, 2], a: 'dotted crotchet', ex: '<b>1½</b> + ½ + 2 = 4. A dotted crotchet lasts 1½ beats.' },
      { bar: [2, null, 0.5], a: 'dotted crotchet', ex: '2 + <b>1½</b> + ½ = 4. A dotted crotchet lasts 1½ beats.' }]);
    const miss = { quaver: 0.5, 'dotted minim': 3, 'dotted crotchet': 1.5 }[it.a];
    return {
      prompt: 'This bar of <b>4/4</b> has a note missing (?). Which note fills the gap?',
      visual: N.staff({ clef: 'perc', time: [4, 4], notes: [...it.bar.map(v => v === null ? { missing: 1, d: miss } : { p: 'B4', d: v }), { fin: 1 }], scale: 1.05 }),
      options: R.shuffle(['dotted minim', 'dotted crotchet', 'minim', 'quaver']), answer: it.a, hints, explain: it.ex
    };
  }
  // ---- repeat signs (Level 2) ----
  function qRepeats() {
    const clef = clefNow(), PIT = clef === 'bass' ? ['C3', 'D3', 'E3', 'F3', 'G3'] : ['C4', 'D4', 'E4', 'F4', 'G4'];
    const BARS = [[4], [2, 2], [2, 1, 1], [1, 1, 2], [1, 1, 1, 1], [3, 1], [1, 3]];
    const bar = () => R.pick(BARS).map(d => ({ p: R.pick(PIT), d }));
    const hints = [
      'A <b>repeat sign</b> is a double bar line with <b>two dots</b>. The dots face the music that you play <b>twice</b>.',
      'When you reach the end repeat sign, go back to the start repeat sign (the dots facing the other way). If there isn\'t one, go back to the <b>very beginning</b>.'
    ];
    const t = R.int(0, 3);
    if (t === 0) return {
      prompt: 'What does the sign at the end of this music tell you to do?',
      visual: N.staff({ clef, time: [4, 4], notes: [...bar(), { bar: 1 }, ...bar(), { repEnd: 1 }], minWidth: 220, scale: 1.1 }),
      options: R.shuffle(['Go back and play the music again', 'Stop – this is the end', 'Hold the last note longer', 'Play the music louder']),
      answer: 'Go back and play the music again', hints,
      explain: 'This is a <b>repeat sign</b>: two dots before a double bar line. Go back and play the music <b>again</b>.'
    };
    if (t === 1) {
      const kinds = R.shuffle([{ k: 'rep', it: { repEnd: 1 }, n: 'repeat sign' }, { k: 'fin', it: { fin: 1 }, n: 'double bar line (the end)' }, { k: 'bar', it: { bar: 1 }, n: 'single bar line' }]);
      return {
        prompt: 'Which one shows a <b>repeat sign</b>?',
        options: kinds.map((x, i) => ({ key: ABC[i], html: N.staff({ clef, notes: [{ p: R.pick(PIT), d: 2 }, { p: R.pick(PIT), d: 2 }, x.it], minWidth: 120, scale: 0.85 }) })),
        answer: ABC[kinds.findIndex(x => x.k === 'rep')], cols: 3, hints,
        explain: kinds.map((x, i) => `${ABC[i]} is a ${x.k === 'rep' ? '<b>' + x.n + '</b> – it has two dots' : x.n}.`).join(' ')
      };
    }
    if (t === 2) {
      const n = R.pick([2, 3, 4]), notes = [];
      for (let i = 0; i < n; i++) { notes.push(...bar()); notes.push(i < n - 1 ? { bar: 1 } : { repEnd: 1 }); }
      const ans = 2 * n;
      return {
        prompt: `This music has <b>${n} bars</b> and a repeat sign at the end. How many bars do you play <b>altogether</b>?`,
        visual: N.staff({ clef, time: [4, 4], notes, minWidth: 260, scale: n === 4 ? 0.9 : 1 }),
        options: [String(n), String(n + 1), String(2 * n), String(2 * n + 2)], answer: String(ans), cols: 4, hints,
        explain: `You play the ${n} bars, then the repeat sign sends you back to play them again: ${n} + ${n} = <b>${ans} bars</b>.`
      };
    }
    // start and end repeat around the last two bars
    const notes = [...bar(), { bar: 1 }, ...bar(), { repStart: 1 }, ...bar(), { bar: 1 }, ...bar(), { repEnd: 1 }];
    const ask = R.chance(0.5);
    return ask ? {
      prompt: 'When you reach the repeat sign at the end, where do you go back to?',
      visual: N.staff({ clef, time: [4, 4], notes, minWidth: 320, scale: 0.85 }),
      options: R.shuffle(['Bar 3 – the start repeat sign', 'Bar 1 – the very beginning', 'Bar 2', 'You don\'t go back']), answer: 'Bar 3 – the start repeat sign', hints,
      explain: 'There is a <b>start repeat sign</b> (dots facing right) at the beginning of bar 3, so you go back to <b>bar 3</b> and play bars 3 and 4 again.'
    } : {
      prompt: 'This music has 4 bars. How many bars do you play <b>altogether</b>?',
      visual: N.staff({ clef, time: [4, 4], notes, minWidth: 320, scale: 0.85 }),
      options: ['4', '6', '8', '10'], answer: '6', cols: 4, hints,
      explain: 'Bars 1 and 2 are played once. Bars 3 and 4 are inside the repeat signs, so they are played twice: 2 + 2 + 2 = <b>6 bars</b>.'
    };
  }
  function qBars44() {
    if (R.chance(0.35)) {
      // which bar is correct?
      const good = randBar(4, [1, 1, 2, 2, 3]);
      const wrong = [];
      let g = 0;
      while (wrong.length < 2 && g++ < 60) {
        const w = good.slice();
        const r = R.int(0, 2);
        if (r === 0) w.push(1);
        else if (r === 1) { const i = w.findIndex(v => v >= 2); if (i >= 0) w[i] -= 1; else w.pop(); }
        else { const i = R.int(0, w.length - 1); w[i] = w[i] === 1 ? 2 : 1; }
        const s = w.reduce((a, b) => a + b, 0);
        if (s !== 4 && w.length && !wrong.some(x => eq(x, w))) wrong.push(w);
      }
      const all = R.shuffle([good, ...wrong]);
      const answer = ABC[all.findIndex(x => eq(x, good))];
      return {
        prompt: 'In <b>4/4</b> time every bar has 4 crotchet beats. Which bar is correct?',
        options: all.map((b, i) => ({ key: ABC[i], html: rStaff(b, { time: [4, 4], end: true, scale: 0.85 }), helpHtml: rStaff(b, { time: [4, 4], end: true, beats: true, scale: 0.85 }) })),
        answer, cols: 3, showHelpHtml: true,
        hints: [{ html: 'Add up the beats in each bar. The number of beats is now written under every note.' + beatTable([4, 3, 2, 1]) }],
        explain: `Bar <b>${answer}</b> adds up to exactly 4 beats.`
      };
    }
    let bar;
    do bar = randBar(4, [1, 1, 2, 2, 3]); while (bar.length < 2);
    const mi = R.int(0, bar.length - 1);
    const d = bar[mi];
    const seen = 4 - d;
    const notes = bar.map((v, i) => i === mi ? { missing: 1, d: v } : { p: 'B4', d: v });
    const vis = N.staff({ clef: 'perc', time: [4, 4], notes: [...notes, { fin: 1 }], scale: 1.05 });
    const visB = N.staff({ clef: 'perc', time: [4, 4], notes: [...bar.map((v, i) => i === mi ? { missing: 1, d: v, label: '?' } : { p: 'B4', d: v, label: String(v) }), { fin: 1 }], scale: 1.05 });
    return {
      prompt: 'This bar is in <b>4/4</b>. Which note goes in the <b>?</b> box to complete the bar?', visual: vis,
      options: O(NAMES[d], ['crotchet', 'minim', 'dotted minim', 'semibreve']), answer: NAMES[d],
      steps: [
        { prompt: 'Add up the beats of the notes you <b>can</b> see.', visual: visB, options: ['1', '2', '3'], answer: String(seen), cols: 3, done: `The notes you can see add up to <b>${seen}</b> beat${seen > 1 ? 's' : ''}.` },
        { prompt: `4/4 needs <b>4 beats</b>. How many more beats do you need?`, options: ['1', '2', '3'], answer: String(d), cols: 3, done: `4 − ${seen} = <b>${d}</b> beat${d > 1 ? 's' : ''} missing.` }
      ],
      hints: [{ html: beatTable([4, 3, 2, 1]) }],
      explain: `The bar needs ${beatsWord(d)} more, so the missing note is a <b>${NAMES[d]}</b>.`
    };
  }
  function qRests() {
    if (R.chance(0.45)) {
      const q = qStave('six', false);
      q.prompt = 'Your first six notes: what is the name of this note?';
      return q;
    }
    return qRestOnly();
  }
  function qRestOnly() {
    const v = R.pick([4, 2, 1]);
    const t = R.int(0, 2);
    const pic = N.staff({ clef: 'treble', notes: [{ d: v, rest: true }], minWidth: 110, scale: 1.4 });
    const hints = [
      'A <b>semibreve rest</b> hangs <b>below</b> a line (it\'s heavy!). A <b>minim rest</b> sits <b>on top</b> of the middle line like a hat. A <b>crotchet rest</b> looks like a squiggly lightning bolt.',
      { html: beatTable([4, 2, 1], true) }
    ];
    if (t === 0) return { prompt: 'What is this rest called?', visual: pic, options: ['semibreve rest', 'minim rest', 'crotchet rest'], answer: NAMES[v] + ' rest', cols: 3, hints, explain: `This is a <b>${NAMES[v]} rest</b>: ${beatsWord(v)} of silence.` };
    if (t === 1) return { prompt: 'How many beats of <b>silence</b> is this rest?', visual: pic, options: ['1', '2', '4'], answer: String(v), cols: 3, hints, explain: `A ${NAMES[v]} rest is ${beatsWord(v)} of silence.` };
    const opts = R.shuffle([4, 2, 1]);
    return {
      prompt: `Which rest has the same length as a <b>${NAMES[v]}</b>?`,
      visual: N.staff({ clef: 'perc', notes: [{ d: v }], minWidth: 80 }),
      options: opts.map((x, i) => ({ key: ABC[i], html: N.staff({ clef: 'treble', notes: [{ d: x, rest: true }], minWidth: 80, scale: 0.8 }) })),
      answer: ABC[opts.indexOf(v)], cols: 3, hints,
      explain: `A ${NAMES[v]} lasts ${beatsWord(v)}, so it matches the <b>${NAMES[v]} rest</b>.`
    };
  }
  // ---- single and double bar lines (Level 1) ----
  function qBarLines() {
    const clef = clefNow(), bass = clef === 'bass';
    const P = (t, b) => bass ? b : t;
    const bar1 = [{ p: P('E4', 'G2'), d: 2 }, { p: P('G4', 'B2'), d: 2 }], bar2 = [{ p: P('F4', 'A2'), d: 1 }, { p: P('E4', 'G2'), d: 1 }, { p: P('D4', 'F2'), d: 2 }], bar3 = [{ p: P('C4', 'E2'), d: 4 }];
    const hints = [
      'A <b>single bar line</b> is one thin line. It divides the music into <b>bars</b> – in 4/4 each bar has 4 beats.',
      'A <b>double bar line</b> is two lines. It shows the <b>end of a section</b> – or, with one thick line, the <b>end of the piece</b>.'
    ];
    const t = R.int(0, 4);
    if (t === 0) return {
      prompt: 'What is the line <b>in the middle</b> of this music called?', visual: N.staff({ clef, time: [4, 4], notes: [...bar1, { bar: 1 }, ...bar3], minWidth: 220, scale: 1.2 }),
      options: R.shuffle(['single bar line', 'double bar line', 'time signature', 'stem']), answer: 'single bar line', hints,
      explain: 'It is a <b>single bar line</b>. It divides the music into bars of 4 beats.'
    };
    if (t === 1) { const thick = R.chance(0.5); return {
      prompt: 'What is the line <b>at the end</b> of this music called?', visual: N.staff({ clef, time: [4, 4], notes: [...bar1, { bar: 1 }, ...bar3, thick ? { fin: 1 } : { dbl: 1 }], minWidth: 220, scale: 1.2 }),
      options: R.shuffle(['double bar line', 'single bar line', 'time signature', 'rest']), answer: 'double bar line', hints,
      explain: thick ? 'It is a <b>double bar line</b>. This one has a thick line, so it shows the <b>end of the piece</b>.' : 'It is a <b>double bar line</b> – two thin lines. It shows the <b>end of a section</b>.'
    }; }
    if (t === 2) return {
      prompt: 'What does a <b>single bar line</b> do?',
      options: R.shuffle(['It divides the music into bars', 'It shows the end of the piece', 'It tells you to play louder', 'It tells you to stop and rest']), answer: 'It divides the music into bars', hints,
      explain: 'A single bar line <b>divides the music into bars</b>. In 4/4 time, each bar has 4 beats.'
    };
    if (t === 3) return {
      prompt: 'What does a <b>double bar line</b> show?',
      options: R.shuffle(['The end of a section or piece', 'The start of every bar', 'That the music gets faster', 'A long note']), answer: 'The end of a section or piece', hints,
      explain: 'A double bar line shows <b>the end of a section</b> – or, with one thick line, <b>the end of the piece</b>.'
    };
    const nb = R.int(2, 4), bars = [bar1, bar2, bar3, bar1].slice(0, nb), notes = [];
    bars.forEach((b, i) => { notes.push(...b); notes.push(i === nb - 1 ? { fin: 1 } : { bar: 1 }); });
    return {
      prompt: 'How many <b>bars</b> are in this music?', visual: N.staff({ clef, time: [4, 4], notes, minWidth: 260, scale: 1.05 }),
      options: ['1', '2', '3', '4'], answer: String(nb), cols: 4,
      hints: ['A bar is the space <b>between two bar lines</b>. The last bar ends at the <b>double bar line</b>. Count the bars, not the lines!'],
      explain: `There are <b>${nb} bars</b>. Each one ends with a bar line – the last one with a double bar line.`
    };
  }
  // ---- time signatures 3/4 and 4/4 (Level 1) ----
  function qTimeSig() {
    const clef = clefNow(), bass = clef === 'bass';
    const PIT = bass ? ['G2', 'A2', 'B2', 'C3', 'D3'] : ['E4', 'F4', 'G4', 'A4', 'B4'];
    const BARS = { 3: [[3], [2, 1], [1, 2], [1, 1, 1]], 4: [[4], [2, 2], [2, 1, 1], [1, 1, 2], [1, 1, 1, 1], [3, 1], [1, 3]] };
    const notesOf = ds => ds.map(d => ({ p: R.pick(PIT), d }));
    const hints = [
      'The <b>top number</b> tells you <b>how many beats</b> are in each bar. The bottom number 4 means the beats are <b>crotchets</b>.',
      '<b>4/4</b>: 4 crotchet beats in a bar – count 1 2 3 4. <b>3/4</b>: 3 crotchet beats in a bar – count 1 2 3, like a waltz.'
    ];
    const t = R.int(0, 4);
    if (t === 0) { const top = R.pick([3, 4]); return {
      prompt: 'How many crotchet beats are in <b>each bar</b> of this music?', visual: N.staff({ clef, time: [top, 4], notes: [...notesOf(R.pick(BARS[top])), { bar: 1 }, ...notesOf(R.pick(BARS[top])), { fin: 1 }], minWidth: 220, scale: 1.15 }),
      options: ['2', '3', '4'], answer: String(top), cols: 3, hints,
      explain: `The time signature is <b>${top}/4</b>, so there are <b>${top} crotchet beats</b> in each bar.`
    }; }
    if (t === 1) return {
      prompt: 'In a time signature, what does the <b>top number</b> tell you?',
      options: R.shuffle(['How many beats are in each bar', 'How loud to play', 'How many bars are in the piece', 'Which note to start on']), answer: 'How many beats are in each bar', hints,
      explain: 'The top number tells you <b>how many beats are in each bar</b>: 3 in 3/4, 4 in 4/4.'
    };
    if (t === 2) { const top = R.pick([3, 4]); return {
      prompt: 'Count the beats in each bar. Which <b>time signature</b> fits this music?', visual: N.staff({ clef, notes: [...notesOf(R.pick(BARS[top])), { bar: 1 }, ...notesOf(R.pick(BARS[top])), { fin: 1 }], minWidth: 220, scale: 1.15 }),
      options: [{ key: '3/4', html: '<span class="tsig"><b>3</b><b>4</b></span> three-four' }, { key: '4/4', html: '<span class="tsig"><b>4</b><b>4</b></span> four-four' }], answer: `${top}/4`, cols: 2, hints,
      explain: `Each bar has <b>${top} crotchet beats</b>, so it is in <b>${top}/4</b>.`
    }; }
    if (t === 3) { const top = R.pick([3, 4]), other = top === 3 ? 4 : 3;
      const right = R.pick(BARS[top]), wrong = R.sample(BARS[other].concat(top === 3 ? [[2], [1, 1]] : [[2, 1], [1, 1, 1]]), 2);
      const opts = R.shuffle([right, ...wrong]);
      return {
        prompt: `This music is in <b>${top}/4</b>. Which bar has the <b>right number of beats</b>?`,
        options: opts.map((ds, i) => ({ key: ABC[i], html: N.staff({ clef, time: [top, 4], notes: [...notesOf(ds), { fin: 1 }], minWidth: 120, scale: 0.85 }) })),
        answer: ABC[opts.indexOf(right)], cols: 3, hints: hints.concat([{ html: beatTable([4, 3, 2, 1]) }]),
        explain: `In ${top}/4 every bar needs <b>${top} beats</b>. Bar ${ABC[opts.indexOf(right)]} adds up to ${top}.`
      };
    }
    return {
      prompt: 'In <b>3/4</b> time, which <b>one note</b> fills a whole bar?',
      options: R.shuffle(['dotted minim', 'semibreve', 'minim', 'crotchet']), answer: 'dotted minim', hints: hints.concat([{ html: beatTable([4, 3, 2, 1]) }]),
      explain: 'A <b>dotted minim</b> lasts 3 beats – exactly one bar of 3/4. (A semibreve would fill a bar of 4/4.)'
    };
  }
  const SIGNS = [
    { k: 'p', name: 'piano (p)', mean: 'Quiet' },
    { k: 'f', name: 'forte (f)', mean: 'Loud' },
    { k: 'mp', name: 'mezzo piano (mp)', mean: 'Moderately quiet' },
    { k: 'mf', name: 'mezzo forte (mf)', mean: 'Moderately loud' },
    { k: 'cresc', name: 'crescendo', mean: 'Gradually getting louder' },
    { k: 'dim', name: 'diminuendo', mean: 'Gradually getting quieter' },
    { k: 'repeat', name: 'repeat sign', mean: 'Go back and play the music again' },
    { k: 'double', name: 'double barline', mean: 'The end of a section' },
    { k: 'pause', name: 'pause', mean: 'Hold the note longer than usual' }
  ];
  const dynLadder = () => `<div class="ladder">${[['pp', 'pianissimo', 'very quiet'], ['p', 'piano', 'quiet'], ['mp', 'mezzo piano', 'moderately quiet'], ['mf', 'mezzo forte', 'moderately loud'], ['f', 'forte', 'loud'], ['ff', 'fortissimo', 'very loud']].map(r => `<div><i class="dyn">${r[0]}</i> ${r[1]} – ${r[2]}</div>`).join('')}</div><p class="small">“Mezzo” means “moderately” (half-way). Hairpins: <b>&lt;</b> opens out = getting louder, <b>&gt;</b> closes up = getting quieter.</p>`;
  function qSigns() {
    const s = R.pick(SIGNS);
    const t = R.int(0, 2);
    const hints = [{ html: dynLadder() }, 'The <b>repeat sign</b> has two dots before a thick double line. A plain <b>double barline</b> has no dots. The <b>pause</b> looks like an eye with an eyebrow.'];
    if (t === 0) return { prompt: 'What does this sign mean?', visual: N.symbol(s.k, 1.2), options: O(s.mean, SIGNS.map(x => x.mean)), answer: s.mean, cols: 2, hints, explain: `This is <b>${s.name}</b>: ${s.mean.toLowerCase()}.` };
    if (t === 1) {
      const pool = R.sample(SIGNS.filter(x => x.k !== s.k), 3).concat([s]);
      const opts = R.shuffle(pool);
      return {
        prompt: `Which sign means <b>${s.mean.toLowerCase()}</b>?`,
        options: opts.map((x, i) => ({ key: ABC[i], html: N.symbol(x.k, 0.8) })),
        answer: ABC[opts.indexOf(s)], cols: 2, hints, explain: `<b>${s.name}</b> means ${s.mean.toLowerCase()}.`
      };
    }
    return { prompt: `What does <b>${s.name}</b> mean?`, options: O(s.mean, SIGNS.map(x => x.mean)), answer: s.mean, cols: 2, hints, explain: `<b>${s.name}</b>: ${s.mean.toLowerCase()}.` };
  }
  function qStepLeap() {
    const t = R.int(0, 2);
    const clef = clefNow() === 'bass' ? 'bass' : 'treble';
    const pool = pool8(clef);
    if (t === 0) {
      const kind = R.pick(['Step', 'Leap', 'Same note']);
      let i = R.int(0, pool.length - 1), j;
      do {
        const mv = kind === 'Step' ? R.pick([-1, 1]) : kind === 'Leap' ? R.pick([-2, 2, -3, 3, -4, 4]) : 0;
        j = i + mv;
        if (j < 0 || j >= pool.length) i = R.int(0, pool.length - 1);
      } while (j < 0 || j >= pool.length);
      const pat = [pool[i], pool[j]];
      const dir = j > i ? 'Higher' : j < i ? 'Lower' : 'The same';
      return {
        prompt: 'Listen to the two notes. Does the tune move by <b>step</b>, by <b>leap</b>, or is it the <b>same note</b> repeated?',
        play: playMel(pat, 70), playLabel: '▶ Play the two notes',
        options: ['Step', 'Leap', 'Same note'], answer: kind, cols: 3,
        steps: [{ prompt: 'Was the second note <b>higher</b>, <b>lower</b> or <b>the same</b>?', options: ['Higher', 'Lower', 'The same'], answer: dir, cols: 3, done: dir === 'The same' ? 'It was the same note – a repeat!' : `It went <b>${dir.toLowerCase()}</b>. Now: was it the very next note (a <b>step</b>), or did it jump over notes (a <b>leap</b>)?` }],
        hints: [{ html: 'A <b>step</b> moves to the next-door note (like walking up stairs one at a time). A <b>leap</b> jumps over notes.', acts: [{ label: '▶ Example: step', run: playMel(['C4', 'D4'].map(p => clef === 'bass' ? p.replace('4', '3') : p), 70) }, { label: '▶ Example: leap', run: playMel(['C4', 'G4'].map(p => clef === 'bass' ? p.replace('4', '3') : p), 70) }] }],
        reveal: N.staff({ clef, notes: pat.map(p => ({ p, d: 1 })), scale: 0.9 }),
        explain: kind === 'Same note' ? 'Both notes were the same – a <b>repeat</b>.' : `It moved by <b>${kind.toLowerCase()}</b> from ${nice(pat[0])} to ${nice(pat[1])}.`
      };
    }
    if (t === 1) {
      const up = R.chance(0.5);
      const start = up ? R.int(0, 3) : R.int(3, 7);
      const pat = [0, 1, 2, 3].map(k => pool[up ? start + k : start - k]);
      return {
        prompt: 'Listen. Is this tune <b>ascending</b> or <b>descending</b>?',
        play: playMel(pat, 90), playLabel: '▶ Play the tune',
        options: ['Ascending (going up)', 'Descending (going down)'], answer: up ? 'Ascending (going up)' : 'Descending (going down)', cols: 2,
        hints: ['Imagine you are climbing the mountain: <b>ascending</b> = going up, <b>descending</b> = coming back down. Try singing along and see if your voice goes up or down.'],
        reveal: N.staff({ clef, notes: pat.map(p => ({ p, d: 1 })), scale: 0.9 }),
        explain: `The notes went ${up ? 'up' : 'down'}: <b>${up ? 'ascending' : 'descending'}</b>.`
      };
    }
    const leaps = R.chance(0.5);
    let pat;
    do pat = walk(5, pool, leaps); while (leaps ? !pat.some((p, i) => i && Math.abs(N.diat(p) - N.diat(pat[i - 1])) >= 2) : pat.some((p, i) => i && Math.abs(N.diat(p) - N.diat(pat[i - 1])) >= 2));
    return {
      prompt: 'Listen to the tune. Does it move only by <b>step</b>, or does it have <b>leaps</b>?',
      play: playMel(pat, 84), playLabel: '▶ Play the tune',
      options: ['Only by step', 'It has leaps'], answer: leaps ? 'It has leaps' : 'Only by step', cols: 2,
      hints: [{ html: 'Listen for any big jumps. Slow it down to hear each move:', acts: [{ label: '🐢 Play slowly', run: playMel(pat, 50) }] }],
      reveal: N.staff({ clef, notes: pat.map(p => ({ p, d: 1 })), scale: 0.9 }),
      explain: leaps ? 'There was at least one <b>leap</b> (a jump over notes).' : 'Every note moved to the next-door note: <b>step</b>wise.'
    };
  }
  function qLoudQuiet() {
    const kinds = [
      { k: 'fp', label: 'Loud then suddenly quiet (f → p)', vols: i => i < 4 ? 0.85 : 0.1 },
      { k: 'pf', label: 'Quiet then suddenly loud (p → f)', vols: i => i < 4 ? 0.1 : 0.85 },
      { k: 'cr', label: 'Gradually getting louder (crescendo)', vols: i => 0.06 + i * 0.12 },
      { k: 'di', label: 'Gradually getting quieter (diminuendo)', vols: i => 0.9 - i * 0.12 }
    ];
    const k = R.pick(kinds);
    const pat = walk(8, ['C4', 'D4', 'E4', 'F4', 'G4', 'A4'], false);
    const play = () => Sound.seq(pat.map((p, i) => ({ m: N.midi(p), d: 1, vol: k.vols(i) })), 110);
    const sudden = k.k === 'fp' || k.k === 'pf';
    return {
      prompt: 'Listen to the dynamics (how loud or quiet the music is). What happens?',
      play, playLabel: '▶ Play the music',
      options: kinds.map(x => x.label), answer: k.label, cols: 1,
      steps: [{ prompt: 'Did the volume change <b>suddenly</b> or <b>gradually</b> (bit by bit)?', options: ['Suddenly', 'Gradually'], answer: sudden ? 'Suddenly' : 'Gradually', cols: 2, done: sudden ? 'It changed <b>suddenly</b> – half-way through. Was it loud first or quiet first?' : 'It changed <b>gradually</b>, little by little. Did it get louder or quieter?' }],
      hints: [{ html: dynLadder() }],
      explain: `It was <b>${k.label.toLowerCase()}</b>.`
    };
  }
  const L2 = [
    { id: 'l2-bars', title: 'Notes, rests, bars & time', kind: 'theory', gear: { e: '🧤', n: 'Warm gloves' }, desc: 'Dotted minims and dotted crotchets, rests, repeat signs, and bars in 4/4 time.', sqa: 'N3 literacy: barlines, dotted minim, rests; N4: simple time 4/4, dotted crotchet, repeat signs', gen: () => { const r = Math.random(); return r < 0.35 ? qDotted() : r < 0.55 ? qRestOnly() : r < 0.7 ? qRepeats() : qBars44(); } },
    { id: 'l2-rests', title: 'Note names', kind: 'theory', gear: { e: '🧥', n: 'Waterproof jacket' }, desc: 'Name your first six notes on the stave.', sqa: 'Logbook theory: first 6 notes', gen: () => { const q = qStave('six', false); q.prompt = 'Your first six notes: what is the name of this note?'; return q; } },
    { id: 'l2-signs', title: 'Dynamics & signs', kind: 'theory', gear: { e: '🥽', n: 'Snow goggles' }, desc: 'piano, forte, mezzo, hairpins, repeat signs and more.', sqa: 'N3 literacy: f, p, cresc., dim.; N4: mf, mp, repeat signs', gen: qSigns },
    { id: 'l2-stepleap', title: 'Step or leap?', kind: 'aural', gear: { e: '🔭', n: 'Telescope' }, desc: 'Hear whether a tune moves by step or leap, up or down.', sqa: 'N3 concepts: ascending, descending, step, leap, repetition', gen: qStepLeap },
    { id: 'l2-dynamics', title: 'Loud or quiet?', kind: 'aural', gear: { e: '⛺', n: 'Tent' }, desc: 'Hear forte, piano, crescendo and diminuendo.', sqa: 'Logbook aural: identify forte and piano changes', gen: qLoudQuiet },
    { id: 'l2-echo', title: 'Echo 4 notes & 2-bar rhythms', kind: 'aural', gear: { e: '🍫', n: 'Energy bar' }, desc: 'Play back a 4-note pattern and clap back a 2-bar rhythm in 4/4.', sqa: 'Logbook aural: 4-note pattern; 2-bar rhythm in 4/4', gen: () => R.chance(0.5) ? qEcho(4) : qClap({ bars: 2, vals: [1, 1, 1, 2, 2, 3, 4] }) }
  ];

  /* ================= LEVEL 3: RIDGE TRAIL ================= */
  const KEYS = [
    { name: 'C major', n: 0, tonic: 'C', minor: 'A minor' },
    { name: 'G major', n: 1, tonic: 'G', minor: 'E minor' },
    { name: 'D major', n: 2, tonic: 'D', minor: 'B minor' },
    { name: 'F major', n: -1, tonic: 'F', minor: 'D minor' },
    { name: 'B♭ major', n: -2, tonic: 'B♭', minor: 'G minor' }
  ];
  const SCALES = {
    'C major': ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
    'G major': ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'],
    'F major': ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5'],
    'D major': ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'],
    'A minor': ['A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G#5', 'A5']
  };
  function scaleStaff(name, clef, o = {}) {
    let ps = SCALES[name];
    if (clef === 'bass') ps = ps.map(p => p.replace(/(\d)$/, m => String(+m - 2)));
    return N.staff({ clef, notes: ps.map((p, i) => { const q = N.parse(p); return { p: q.L + q.oct, d: 1, acc: o.noAcc ? '' : q.acc, label: o.nums ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i] : (o.letters ? nice(p) : undefined) }; }), scale: o.scale || 0.8, key: o.key || 0 });
  }
  function qKeys() {
    const clef = clefNow();
    const t = R.int(0, 3);
    const k = R.pick(KEYS);
    const sharpOrder = 'Father Charles Goes Down And Ends Battle (F♯ C♯ G♯ …)';
    const flatOrder = 'Battle Ends And Down Goes Charles\' Father (B♭ E♭ A♭ …)';
    if (t === 0) {
      const vis = N.staff({ clef, key: k.n, notes: [{ gap: 40 }], minWidth: 150, scale: 1.2 });
      const q = { prompt: 'Look at the <b>key signature</b>. Which major key is it?', visual: vis, options: KEYS.map(x => x.name), answer: k.name, cols: 3, explain: `${k.n === 0 ? 'No sharps or flats' : Math.abs(k.n) + (k.n > 0 ? ' sharp' : ' flat') + (Math.abs(k.n) > 1 ? 's' : '')} = <b>${k.name}</b>.` };
      if (k.n > 0) {
        const last = ['F', 'C'][k.n - 1];
        q.steps = [
          { prompt: 'Sharps are always written in the same order: ' + sharpOrder + '. Which note is the <b>last</b> sharp (furthest right)?', visual: vis, options: ['F♯', 'C♯', 'G♯', 'D♯'], answer: last + '♯', cols: 4, done: `The last sharp is <b>${last}♯</b>.` },
          { prompt: `The key is always <b>one semitone (one key) higher</b> than the last sharp. What is one semitone above ${last}♯?`, visual: N.keyboard({ from: 60, to: 76, highlight: { [N.midi(last + '#4')]: '#f59f00' }, labels: { [N.midi(last + '#4')]: last + '♯' }, scale: 0.9 }), options: O(k.tonic, ['C', 'D', 'G', 'A', 'F', 'E']), answer: k.tonic, cols: 4, done: `Up a semitone from ${last}♯ is <b>${k.tonic}</b>, so the key is ${k.name}.` }
        ];
      } else if (k.n === -2) {
        q.steps = [{ prompt: 'Flats are always written in the same order: ' + flatOrder + '. Which flat is <b>second from the right</b>?', visual: vis, options: ['B♭', 'E♭', 'A♭', 'D♭'], answer: 'B♭', cols: 4, done: 'The second-last flat is <b>B♭</b> – and that names the key: B♭ major.' }];
      } else {
        q.hints = [k.n === 0 ? 'C major is the key with <b>no sharps and no flats</b> (all the white notes on a piano).' : 'Learn this one by heart: <b>one flat (B♭) = F major</b>.'];
      }
      q.hints = (q.hints || []).concat([{ html: `<b>Sharps:</b> the key is a semitone above the last sharp.<br><b>Flats:</b> the second-last flat names the key. (1 flat = F major.)<br><b>None:</b> C major.` }]);
      return q;
    }
    if (t === 1) {
      const kk = R.pick(KEYS.filter(x => x.n !== 0));
      const ans = { 'G major': 'F♯', 'D major': 'F♯ and C♯', 'F major': 'B♭', 'B♭ major': 'B♭ and E♭' }[kk.name];
      return {
        prompt: `Which notes are sharp or flat in <b>${kk.name}</b>?`,
        options: O(ans, ['F♯', 'F♯ and C♯', 'B♭', 'B♭ and E♭', 'C♯', 'E♭']), answer: ans, cols: 2,
        hints: [{ html: `Sharps come in the order ${sharpOrder}. Flats come in the order ${flatOrder}.` }, 'G major has 1 sharp, D major has 2 sharps, F major has 1 flat, B♭ major has 2 flats.'],
        visual: '',
        explain: `${kk.name}: <b>${ans}</b>.`
      };
    }
    if (t === 2) {
      const name = R.pick(['C major', 'G major', 'F major', 'D major']);
      return {
        prompt: 'Which <b>major scale</b> is this?', visual: scaleStaff(name, clef),
        options: ['C major', 'G major', 'F major', 'D major'], answer: name, cols: 2,
        steps: [{ prompt: 'What is the <b>first note</b> of the scale (the key note)?', visual: scaleStaff(name, clef), options: ['C', 'D', 'F', 'G'], answer: name[0], cols: 4, done: `The scale starts and ends on <b>${name[0]}</b>.` }],
        hints: ['A scale starts and finishes on its key note. Look at the first and last notes. Then check the sharps or flats match.'],
        explain: `It starts on ${name[0]}${name === 'G major' ? ' and has F♯' : name === 'F major' ? ' and has B♭' : name === 'D major' ? ' and has F♯ and C♯' : ' with no sharps or flats'}: <b>${name}</b>.`
      };
    }
    return R.chance(0.5) ? {
      prompt: 'Which <b>minor</b> key has <b>no sharps or flats</b> in its key signature (the same as C major)?',
      options: ['A minor', 'C minor', 'E minor', 'D minor'], answer: 'A minor', cols: 2,
      hints: ['Every major key has a <b>relative minor</b> that shares its key signature. Count <b>down 3 semitones</b> (or down to the 6th note of the major scale).'],
      explain: '<b>A minor</b> is the relative minor of C major. Its scale (harmonic minor) raises the 7th note: G♯.',
      visual: scaleStaff('A minor', clef)
    } : {
      prompt: 'This is the scale of <b>A minor</b> (harmonic). Which note has an accidental?',
      visual: scaleStaff('A minor', clef),
      options: ['G♯', 'F♯', 'C♯', 'B♭'], answer: 'G♯', cols: 4,
      hints: ['Look for a sharp, flat or natural sign written just before a note.'],
      explain: 'In the harmonic minor scale the 7th note is raised: in A minor that is <b>G♯</b>.'
    };
  }
  function qTimes() {
    if (R.chance(0.35)) {
      const items = [
        { q: 'How many beats does a <b>dotted crotchet</b> last?', a: '1½', pool: ['1', '1½', '2', '3'], ex: 'A dot adds half the note\'s value again: 1 + ½ = <b>1½</b>.' },
        { q: 'How many beats does a <b>dotted minim</b> last?', a: '3', pool: ['2', '2½', '3', '4'], ex: 'A dot adds half again: 2 + 1 = <b>3</b>.' },
        { q: 'How many <b>quavers</b> make one crotchet?', a: '2', pool: ['2', '3', '4', '8'], ex: 'Each quaver is ½ a beat, so <b>2</b> quavers = 1 crotchet.' },
        { q: 'How many <b>semiquavers</b> make one crotchet?', a: '4', pool: ['2', '3', '4', '8'], ex: 'Each semiquaver is ¼ of a beat, so <b>4</b> make a crotchet.' },
        { q: 'What does the <b>top number</b> of a time signature tell you?', a: 'How many beats in each bar', pool: ['How many beats in each bar', 'How fast to play', 'How loud to play', 'Which key the music is in'], ex: 'The top number = <b>how many beats in a bar</b>. The bottom number 4 means the beats are crotchets.' },
        { q: 'A dotted crotchet followed by a quaver adds up to…', a: '2 beats', pool: ['1 beat', '1½ beats', '2 beats', '3 beats'], ex: '1½ + ½ = <b>2 beats</b>.', vis: rStaff([1.5, 0.5], {}) }
      ];
      const it = R.pick(items);
      return { prompt: it.q, visual: it.vis || '', options: R.shuffle(it.pool), answer: it.a, cols: 2, hints: [{ html: beatTable([4, 3, 2, 1.5, 1, 0.5, 0.25]) }, 'A <b>dot</b> after a note adds on <b>half</b> of the note\'s value.'], explain: it.ex };
    }
    const beats = R.pick([2, 3, 4]);
    const u = unitBar(beats, beats === 4 ? UNITS : { 1: UNITS[1], 2: UNITS[2] });
    const bar = flat(u);
    const vis = rStaff(bar, { end: true, scale: 1 });
    const visB = rStaff(bar, { end: true, counts: true, scale: 1 });
    return {
      prompt: 'Which <b>time signature</b> should go at the start of this bar?', visual: vis,
      options: [{ key: '2/4', html: '<span class="tsig"><b>2</b><b>4</b></span>' }, { key: '3/4', html: '<span class="tsig"><b>3</b><b>4</b></span>' }, { key: '4/4', html: '<span class="tsig"><b>4</b><b>4</b></span>' }],
      answer: beats + '/4', cols: 3,
      steps: [{ prompt: 'Count the crotchet beats in the bar. The counting is written under the notes (&amp; = half-way through a beat). How many beats are there altogether?', visual: visB, options: ['2', '3', '4'], answer: String(beats), cols: 3, done: `There are <b>${beats}</b> crotchet beats in the bar.` }],
      hints: [{ html: beatTable([2, 1.5, 1, 0.5, 0.25]) }],
      explain: `The bar adds up to ${beats} crotchet beats, so it is <b>${beats}/4</b>.`
    };
  }
  const TERMS = [
    { t: 'allegro', m: 'Fast and lively', cat: 'speed', hook: 'Allegro sounds like “a leg go!” – off you run, quickly.' },
    { t: 'andante', m: 'At a walking pace', cat: 'speed', hook: 'Andante – think “and ant-e walks along”: a steady walking speed.' },
    { t: 'adagio', m: 'Slow', cat: 'speed', hook: 'Adagio – “a-da-gi-o”: four lazy syllables, nice and slow.' },
    { t: 'accelerando', m: 'Gradually getting faster', cat: 'change', hook: 'Accelerando – like a car’s <b>accelerator</b>.' },
    { t: 'rallentando', m: 'Gradually getting slower', cat: 'change', hook: 'Rallentando – “rall” – things are slowing to a stop.' },
    { t: 'a tempo', m: 'Go back to the original speed', cat: 'change', hook: '“A tempo” – back to “the tempo” you started with.' },
    { t: 'staccato', m: 'Short and detached', cat: 'style', hook: 'Staccato – a dot above or below the note: short and spiky.' },
    { t: 'legato', m: 'Smooth and connected', cat: 'style', hook: 'Legato – smooth, often shown with a curved slur line.' },
    { t: 'crescendo', m: 'Gradually getting louder', cat: 'volume', hook: 'Crescendo – the hairpin opens out &lt;: the sound grows.' },
    { t: 'diminuendo', m: 'Gradually getting quieter', cat: 'volume', hook: 'Diminuendo – “diminish” means get smaller.' }
  ];
  const CAT = { speed: 'Speed (tempo)', change: 'Changing speed', style: 'How the notes are played (articulation)', volume: 'Volume (dynamics)' };
  function termGroups() { return `<div class="groups">${Object.keys(CAT).map(c => `<div><b>${CAT[c]}:</b> ${TERMS.filter(t => t.cat === c).map(t => '<i>' + t.t + '</i>').join(', ')}</div>`).join('')}</div>`; }
  function qItalian() {
    const it = R.pick(TERMS);
    const t = R.int(0, 2);
    if (t === 0) return { prompt: `What does <i><b>${it.t}</b></i> mean?`, options: O(it.m, TERMS.map(x => x.m)), answer: it.m, cols: 2, hints: [it.hook], explain: `<i>${it.t}</i> means <b>${it.m.toLowerCase()}</b>.` };
    if (t === 1) return { prompt: `Which Italian term means <b>${it.m.toLowerCase()}</b>?`, options: O(it.t, TERMS.map(x => x.t)), answer: it.t, cols: 2, hints: [{ html: termGroups() }], explain: `<b><i>${it.t}</i></b> = ${it.m.toLowerCase()}.` };
    const sty = R.pick(['stacc', 'slur']);
    return {
      prompt: 'How should these notes be played?', visual: N.symbol(sty, 1.3),
      options: ['Staccato – short and detached', 'Legato – smooth and connected'], answer: sty === 'stacc' ? 'Staccato – short and detached' : 'Legato – smooth and connected', cols: 1,
      hints: ['Dots above or below the notes mean one thing; a curved line joining notes means another.'],
      explain: sty === 'stacc' ? 'The dots mean <b>staccato</b>.' : 'The curved line (slur) means play <b>legato</b>.'
    };
  }
  const TONICS = [60, 62, 65, 67, 57];
  function arp(t, minor) { const th = minor ? 3 : 4; return [t, t + th, t + 7, t + 12, t + 7, t + th, t]; }
  function phrase(t, minor) {
    const sc = minor ? [0, 2, 3, 5, 7, 8, 11, 12] : [0, 2, 4, 5, 7, 9, 11, 12];
    const shapes = [[0, 1, 2, 3, 4, 2, 0], [0, 2, 4, 2, 3, 1, 0], [4, 3, 2, 1, 2, 1, 0], [0, 2, 1, 3, 2, 4, 0]];
    return R.pick(shapes).map(i => t + sc[i]);
  }
  function qMajMin() {
    if (R.chance(0.25)) {
      const minor = R.chance(0.5);
      const clef = clefNow() === 'bass' ? 'bass' : 'treble';
      const pool = clef === 'bass' ? (minor ? ['A2', 'B2', 'C3', 'D3', 'E3'] : ['C3', 'D3', 'E3', 'F3', 'G3']) : (minor ? ['A4', 'B4', 'C5', 'D5', 'E5'] : ['C4', 'D4', 'E4', 'F4', 'G4']);
      const q = qEcho(5, () => pool, 96);
      q.prompt = `Listen to the 5-note phrase in a <b>${minor ? 'minor' : 'major'}</b> key. Which one did you hear?`;
      return q;
    }
    const minor = R.chance(0.5);
    const t = R.pick(TONICS);
    const useArp = R.chance(0.5);
    const ms = useArp ? arp(t, minor) : phrase(t, minor);
    const play = () => Sound.seq(ms.map((m, i) => ({ m, d: i === ms.length - 1 ? 2 : 1, chord: i === ms.length - 1 ? [t - 12] : null })), 100);
    return {
      prompt: `Listen to the ${useArp ? 'broken chord' : 'tune'}. Is it in a <b>major</b> or a <b>minor</b> key?`,
      play, playLabel: '▶ Play',
      options: ['Major', 'Minor'], answer: minor ? 'Minor' : 'Major', cols: 2,
      hints: [{ html: '<b>Major</b> usually sounds bright and happy. <b>Minor</b> usually sounds darker or sadder. Compare:', acts: [{ label: '☀️ Major example', run: () => Sound.seq(arp(60, false).map(m => ({ m, d: 1 })), 110) }, { label: '🌧️ Minor example', run: () => Sound.seq(arp(60, true).map(m => ({ m, d: 1 })), 110) }] }],
      explain: `That was <b>${minor ? 'minor' : 'major'}</b> – listen for the middle note of the chord (the 3rd): it is lower in a minor key.`
    };
  }
  function meterPlay(beatsPer, bars = 4, bpm = 112) {
    const prog = [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55]];
    const mel = [], bass = [];
    for (let b = 0; b < bars; b++) {
      const ch = prog[b % 4];
      for (let k = 0; k < beatsPer; k++) {
        const m = R.pick(ch) + 12 + R.pick([0, 12]);
        mel.push({ m, d: 1, vol: k === 0 ? 0.62 : 0.2 });
      }
      bass.push({ m: ch[0] - 12, d: 1, vol: 0.55 });
      if (beatsPer > 1) bass.push({ m: null, d: beatsPer - 1 });
    }
    return { mel, bass, bpm };
  }
  function lightsRun(beatsPer, bars, bpm) {
    return el => {
      const box = el.querySelector('.lights') || (() => { const d = document.createElement('div'); d.className = 'lights'; el.appendChild(d); return d; })();
      box.innerHTML = '';
      const m = meterPlay(beatsPer, bars, bpm - 20);
      Sound.parts([m.mel, m.bass], m.bpm);
      const beat = 60 / m.bpm;
      let row;
      for (let i = 0; i < beatsPer * bars; i++) {
        Sound.later(() => {
          if (i % beatsPer === 0) { row = document.createElement('div'); row.className = 'lrow'; box.appendChild(row); }
          const s = document.createElement('span'); s.className = 'light' + (i % beatsPer === 0 ? ' big' : ''); row.appendChild(s);
        }, i * beat);
      }
    };
  }
  function qBeats34() {
    const beatsPer = R.pick([3, 4]);
    const m = meterPlay(beatsPer, 4);
    return {
      prompt: 'Listen and feel the strong beats. Is the music in <b>3/4</b> (3 beats in a bar) or <b>4/4</b> (4 beats in a bar)?',
      play: () => Sound.parts([m.mel, m.bass], m.bpm), playLabel: '▶ Play the music',
      options: ['3/4 – 3 beats in a bar', '4/4 – 4 beats in a bar'], answer: beatsPer === 3 ? '3/4 – 3 beats in a bar' : '4/4 – 4 beats in a bar', cols: 2,
      hints: [
        'The <b>low bass note</b> and the louder note fall on beat <b>1</b> of every bar. Count from one strong beat to the next: 1 2 3 | 1 2 3 or 1 2 3 4 | 1 2 3 4. A waltz is in 3/4; a march is often in 4/4.',
        { html: 'Watch the beat lights: a <b>big</b> light is a strong beat 1. Count the lights in each row.', acts: [{ label: '💡 Play with beat lights', run: lightsRun(beatsPer, 3, m.bpm) }] }
      ],
      explain: `The strong beat came every <b>${beatsPer}</b> beats: <b>${beatsPer}/4</b>.`
    };
  }
  function qTermsOrDots() { return qItalian(); }
  const L3 = [
    { id: 'l3-keys', title: 'Scales & key signatures', kind: 'theory', gear: { e: '⛑️', n: 'Climbing helmet' }, desc: 'Key signatures up to 2 sharps or flats, scales of C, G, D, F major and A minor.', sqa: 'N5 literacy: scales & key signatures C, G, F major, A minor', gen: qKeys },
    { id: 'l3-time', title: 'Notes, rhythms & time', kind: 'theory', gear: { e: '🔗', n: 'Carabiner' }, desc: '2/4, 3/4 and 4/4, quavers, semiquavers and dotted rhythms.', sqa: 'N4 literacy: quaver, semiquaver, simple time; N5: dotted rhythms', gen: qTimes },
    { id: 'l3-italian', title: 'Italian terms & signs', kind: 'theory', gear: { e: '🏮', n: 'Lantern' }, desc: 'allegro, andante, staccato, legato and more.', sqa: 'N3/N4 concepts: adagio, allegro, andante, accelerando, rallentando, a tempo, staccato, legato', gen: qTermsOrDots },
    { id: 'l3-majmin', title: 'Major or minor?', kind: 'aural', gear: { e: '🕶️', n: 'Sunglasses' }, desc: 'Hear whether music is in a major or minor key; echo 5-note phrases.', sqa: 'N4 concept: major/minor tonality', gen: qMajMin },
    { id: 'l3-meter', title: '3 or 4 beats?', kind: 'aural', gear: { e: '🧣', n: 'Woolly scarf' }, desc: 'Tell whether a piece is in 3/4 or 4/4 time.', sqa: 'N3 concept: 2, 3 or 4 beats in the bar', gen: qBeats34 },
    { id: 'l3-rhythm', title: 'Clap it back: dotted rhythms', kind: 'aural', gear: { e: '⏱️', n: 'Stopwatch' }, desc: 'Clap back 2-bar rhythms with quavers and dotted notes.', sqa: 'Logbook aural: 2-bar rhythm with quavers and dotted notes', gen: () => qClap({ bars: 2, units: true, table: UNITS_NOSEMI, bpm: 76 }) }
  ];

  /* ================= LEVEL 4: THE SUMMIT ================= */
  const TS_PAIRS = [['E4', 'F4', 1], ['B4', 'C5', 1], ['C4', 'D4', 2], ['D4', 'E4', 2], ['F4', 'G4', 2], ['G4', 'A4', 2], ['A4', 'B4', 2], ['F#4', 'G4', 1], ['C#4', 'D4', 1], ['Bb4', 'C5', 2], ['A4', 'Bb4', 1], ['G4', 'Ab4', 1], ['Eb4', 'F4', 2], ['F4', 'F#4', 1], ['C4', 'C#4', 1], ['G#4', 'A4', 1], ['D4', 'E4', 2], ['E4', 'F#4', 2]];
  function qTones() {
    if (R.chance(0.25)) {
      const it = R.pick([
        { s: '♯', n: 'sharp', a: 'Raises a note by a semitone' },
        { s: '♭', n: 'flat', a: 'Lowers a note by a semitone' },
        { s: '♮', n: 'natural', a: 'Cancels a sharp or flat' }
      ]);
      return { prompt: `What does a <b>${it.n}</b> sign (<span class="big-acc">${it.s}</span>) do?`, options: ['Raises a note by a semitone', 'Lowers a note by a semitone', 'Cancels a sharp or flat', 'Makes the note twice as long'], answer: it.a, cols: 1, hints: ['Sharp = sharp pin, pokes it UP. Flat = flat tyre, goes DOWN. Natural = back to normal.'], explain: `A ${it.n} <b>${it.a.toLowerCase()}</b>.` };
    }
    const [a, b, semis] = R.pick(TS_PAIRS);
    const clef = 'treble';
    const pa = N.parse(a), pb = N.parse(b);
    const vis = N.staff({ clef, notes: [{ p: pa.L + pa.oct, d: 2, acc: pa.acc }, { p: pb.L + pb.oct, d: 2, acc: pb.acc }], scale: 1.1, minWidth: 140 });
    const ma = N.midi(a), mb = N.midi(b);
    const kb = N.keyboard({ from: 60, to: 76, highlight: { [ma]: '#4dabf7', [mb]: '#f59f00' }, labels: { [ma]: '1', [mb]: semis === 1 ? '2' : '3' } });
    const kbLabels = {}; for (let m = ma; m <= mb; m++) kbLabels[m] = String(m - ma);
    return {
      prompt: `Is the distance between <b>${nice(a)}</b> and <b>${nice(b)}</b> a <b>tone</b> or a <b>semitone</b>?`, visual: vis,
      options: ['Semitone', 'Tone'], answer: semis === 1 ? 'Semitone' : 'Tone', cols: 2,
      play: () => Sound.seq([{ m: ma, d: 1 }, { m: mb, d: 1 }], 70), playLabel: '▶ Hear the two notes',
      steps: [{ prompt: 'Find both notes on the keyboard. Count the moves from the blue key to the orange key (count black keys too). How many moves?', visual: N.keyboard({ from: 60, to: 76, highlight: { [ma]: '#4dabf7', [mb]: '#f59f00' } }), options: ['1', '2', '3'], answer: String(semis), cols: 3, done: N.keyboard({ from: 60, to: 76, highlight: { [ma]: '#4dabf7', [mb]: '#f59f00' }, labels: kbLabels, scale: 0.8 }) + `<br>It is <b>${semis}</b> move${semis > 1 ? 's' : ''}.` }],
      hints: ['A <b>semitone</b> is the very next key (black or white). A <b>tone</b> is two semitones – skip one key. Watch out: E–F and B–C have no black key between them!'],
      reveal: kb,
      explain: `${nice(a)} to ${nice(b)} is ${semis} key${semis > 1 ? 's' : ''} along: a <b>${semis === 1 ? 'semitone' : 'tone'}</b>.`
    };
  }
  const INT_NAMES = { 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', 6: '6th', 7: '7th', 8: 'Octave' };
  function qIntervals() {
    const clef = clefNow();
    const base = N.BOTTOM[clef] - 2 + R.int(0, 4);
    const n = R.int(2, 8);
    const lo = N.fromDiat(base), hi = N.fromDiat(base + n - 1);
    const vis = N.staff({ clef, notes: [{ p: lo, d: 4 }, { p: hi, d: 4 }], scale: 1.15, minWidth: 150 });
    const letters = []; for (let k = 0; k < n; k++) letters.push(N.fromDiat(base + k)[0]);
    return {
      prompt: 'What is the <b>interval</b> (distance) between these two notes?', visual: vis,
      options: Object.values(INT_NAMES), answer: INT_NAMES[n], cols: 4,
      play: () => Sound.seq([{ m: N.midi(lo), d: 1 }, { m: N.midi(hi), d: 1.5 }], 72), playLabel: '▶ Hear it',
      steps: [
        { prompt: 'Name the <b>lower</b> note.', visual: vis, options: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], answer: lo[0], cols: 7, done: `The lower note is <b>${lo[0]}</b>.` },
        { prompt: 'Name the <b>higher</b> note.', visual: vis, options: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], answer: hi[0], cols: 7, done: `The higher note is <b>${hi[0]}</b>.` },
        { prompt: `Count the letter names from ${lo[0]} up to ${hi[0]}, <b>including both</b> notes. How many?`, options: ['2', '3', '4', '5', '6', '7', '8'], answer: String(n), cols: 7, done: `<div class="mnemo"><div class="mn-row">${letters.map((L, i) => `<span class="on">${L}<sub>${i + 1}</sub></span>`).join('')}</div></div>${n} letters → a <b>${INT_NAMES[n]}</b>.` }
      ],
      hints: ['Count every line and space from the bottom note to the top note, and include both notes. Line-to-line or space-to-space gives an odd number (3rd, 5th, 7th).'],
      explain: `From ${lo[0]} up to ${hi[0]} is ${n} letter names: a <b>${INT_NAMES[n]}</b>.`
    };
  }
  const EAR_INT = [[2, 2, 'doh – ray'], [3, 4, 'doh – me'], [4, 5, 'doh – fah'], [5, 7, 'doh – soh'], [6, 9, 'doh – lah'], [8, 12, 'doh – doh′']];
  const MAJ = [0, 2, 4, 5, 7, 9, 11, 12];
  function qEarIntervals() {
    const [num, semis, sol] = R.pick(EAR_INT);
    const lo = R.pick([60, 62, 65, 67]);
    const hi = lo + semis;
    const label = INT_NAMES[num];
    const climb = el => {
      const notes = MAJ.slice(0, num).map(s => ({ m: lo + s, d: 0.75 }));
      notes.push({ m: hi, d: 1.5 });
      const box = el.querySelector('.climb') || (() => { const d = document.createElement('div'); d.className = 'climb'; el.appendChild(d); return d; })();
      box.innerHTML = '';
      const beat = 60 / 100;
      notes.forEach((n, i) => {
        n.cue = () => { const s = document.createElement('span'); s.textContent = i < num ? (i + 1) : '✓'; s.className = 'cstep'; box.appendChild(s); };
      });
      Sound.seq(notes.slice(0, num), 100);
    };
    return {
      prompt: 'Listen to the two notes (lower note first). What is the <b>interval</b>?',
      play: () => Sound.seq([{ m: lo, d: 1.2 }, { m: hi, d: 1.6 }], 72), playLabel: '▶ Play the interval',
      options: Object.values(EAR_INT).map(x => INT_NAMES[x[0]]), answer: label, cols: 3,
      hints: [
        { html: '<b>Climb the scale!</b> Sing up the major scale from the low note until you reach the high note, counting each step. The number you land on is the interval.', acts: [{ label: '🧗 Climb the scale', run: climb }] },
        `Sol-fa helps: 2nd <i>doh–ray</i>, 3rd <i>doh–me</i>, 4th <i>doh–fah</i>, 5th <i>doh–soh</i>, 6th <i>doh–lah</i>, octave <i>doh–doh</i>.`
      ],
      explain: `That was a <b>${label}</b> (${sol}).`
    };
  }
  const CH = {
    'C major': ['C4', 'E4', 'G4'], 'G major': ['G4', 'B4', 'D5'], 'F major': ['F4', 'A4', 'C5'], 'A minor': ['A4', 'C5', 'E5']
  };
  const PROG = {
    'C major': { I: 'C major', IV: 'F major', V: 'G major', VI: 'A minor', scale: ['C', 'D', 'E', 'F', 'G', 'A', 'B'] },
    'G major': { I: 'G major', IV: 'C major', V: 'D major', VI: 'E minor', scale: ['G', 'A', 'B', 'C', 'D', 'E', 'F♯'] },
    'F major': { I: 'F major', IV: 'B♭ major', V: 'C major', VI: 'D minor', scale: ['F', 'G', 'A', 'B♭', 'C', 'D', 'E'] }
  };
  function qChords() {
    const clef = clefNow();
    const t = R.int(0, 2);
    if (t === 0) {
      const name = R.pick(Object.keys(CH));
      let ps = CH[name];
      if (clef === 'bass') ps = ps.map(p => p.replace(/(\d)$/, m => String(+m - 2)));
      const vis = N.staff({ clef, notes: [{ chord: ps, d: 4 }], scale: 1.2, minWidth: 120 });
      return {
        prompt: 'Name this <b>chord</b>.', visual: vis,
        options: Object.keys(CH), answer: name, cols: 2,
        play: () => Sound.chords([{ ms: ps.map(N.midi), d: 3 }]), playLabel: '▶ Hear the chord',
        steps: [{ prompt: 'A chord is built in 3rds (skip a letter each time). What is the <b>bottom note</b> (the root)?', visual: vis, options: ['C', 'F', 'G', 'A'], answer: name[0], cols: 4, done: `The root is <b>${name[0]}</b>. Notes: ${CH[name].map(nice).join(' – ')}.` }],
        hints: ['The bottom note of a chord in root position gives the chord its name. A minor has the notes A C E.'],
        explain: `${CH[name].map(nice).join(', ')} make <b>${name}</b>.`
      };
    }
    const key = R.pick(Object.keys(PROG));
    if (t === 1) {
      const num = R.pick(['I', 'IV', 'V', 'VI']);
      const idx = { I: 0, IV: 3, V: 4, VI: 5 }[num];
      const P = PROG[key];
      const ladder = `<div class="mnemo"><div class="mn-row">${P.scale.map((L, i) => `<span class="${i === idx ? 'on' : ''}">${L}<sub>${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i]}</sub></span>`).join('')}</div></div>`;
      return {
        prompt: `In <b>${key}</b>, which chord is chord <b>${num}</b>?`,
        options: O(P[num], [P.I, P.IV, P.V, P.VI]), answer: P[num], cols: 2,
        steps: [{ prompt: `Write out the scale of ${key} and number the notes I–VII. Which note is number <b>${num}</b>?`, options: O(P.scale[idx], P.scale), answer: P.scale[idx], cols: 4, done: ladder + `Note ${num} is <b>${P.scale[idx]}</b>. ${num === 'VI' ? 'Chord VI is always a <b>minor</b> chord.' : 'Chords I, IV and V are <b>major</b> chords.'}` }],
        hints: ['Count up the scale from the key note: I = 1st note, IV = 4th note, V = 5th note, VI = 6th note. Chord VI is minor.'],
        explain: `In ${key}: I = ${P.I}, IV = ${P.IV}, V = ${P.V}, VI = ${P.VI}. So chord ${num} is <b>${P[num]}</b>.`
      };
    }
    const name = R.pick(['C major', 'G major', 'F major', 'A minor']);
    const ans = CH[name].map(nice).join(' ');
    const wrong = { 'C major': ['C D E', 'C F A', 'C E A'], 'G major': ['G A B', 'G C D', 'G B E'], 'F major': ['F G A', 'F A D', 'F B♭ C'], 'A minor': ['A B C', 'A C♯ E', 'A D E'] }[name];
    return {
      prompt: `Which notes make the chord of <b>${name}</b>?`,
      options: R.shuffle([ans, ...wrong]), answer: ans, cols: 2,
      hints: ['Start on the chord name, then skip a letter, then skip another: e.g. C (skip D) E (skip F) G.'],
      explain: `${name}: <b>${ans}</b>.`
    };
  }
  const V = { I: [0, 12, 16, 19], IV: [5, 12, 17, 21], V: [7, 11, 14, 19], VI: [9, 12, 16, 21], II: [2, 14, 17, 21] };
  function cadPlay(prog, t) { return () => Sound.chords(prog.map((c, i) => ({ ms: V[c].map((x, k) => t + x + (k === 0 ? -12 : 0)), d: i === prog.length - 1 ? 2.5 : 1.3 })), 72); }
  function qCadences() {
    const perfect = R.chance(0.5);
    const prog = perfect ? R.pick([['I', 'IV', 'V', 'I'], ['I', 'VI', 'V', 'I'], ['VI', 'IV', 'V', 'I'], ['I', 'II', 'V', 'I']]) : R.pick([['I', 'IV', 'I', 'V'], ['I', 'VI', 'IV', 'V'], ['IV', 'I', 'II', 'V'], ['I', 'II', 'IV', 'V']]);
    const t = R.pick([48, 50, 53, 55]);
    return {
      prompt: 'Listen to the chords. Does the phrase end with a <b>perfect</b> or an <b>imperfect</b> cadence?',
      play: cadPlay(prog, t), playLabel: '▶ Play the chords',
      options: ['Perfect cadence (V → I)', 'Imperfect cadence (ends on V)'], answer: perfect ? 'Perfect cadence (V → I)' : 'Imperfect cadence (ends on V)', cols: 1,
      steps: [{ prompt: 'Listen to the very last chord. Does the music sound <b>finished</b> (like a full stop) or <b>unfinished</b> (like a comma – waiting for more)?', options: ['Finished', 'Unfinished'], answer: perfect ? 'Finished' : 'Unfinished', cols: 2, done: perfect ? 'It sounds <b>finished</b> – home on chord I.' : 'It sounds <b>unfinished</b> – left hanging on chord V.' }],
      hints: [{ html: 'A <b>perfect</b> cadence (V–I) sounds finished, like a full stop. An <b>imperfect</b> cadence ends on chord V and sounds unfinished, like a comma. Compare:', acts: [{ label: '▶ Perfect example', run: cadPlay(['I', 'IV', 'V', 'I'], 48) }, { label: '▶ Imperfect example', run: cadPlay(['I', 'IV', 'I', 'V'], 48) }] }],
      explain: `The chords were ${prog.join(' – ')}: ${perfect ? 'V to I is a <b>perfect cadence</b>.' : 'ending on V is an <b>imperfect cadence</b>.'}`
    };
  }
  function qCompound() {
    if (R.chance(0.5)) {
      const compound = R.chance(0.5);
      const t = R.pick([60, 62, 65, 67]);
      const sc = [0, 2, 4, 5, 7, 9, 7, 4];
      const mel = [], bass = [];
      const bars = 4;
      for (let b = 0; b < bars; b++) {
        for (let beat = 0; beat < 2; beat++) {
          const sub = compound ? 3 : 2;
          for (let s = 0; s < sub; s++) mel.push({ m: t + R.pick(sc), d: 1 / sub, vol: s === 0 ? 0.5 : 0.3 });
          bass.push({ m: t - 12 + (b % 2 ? 7 : 0), d: 1, vol: 0.45 });
        }
      }
      return {
        prompt: 'Listen. Is this music in <b>simple time</b> or <b>compound time</b>?',
        play: () => Sound.parts([mel, bass], 92), playLabel: '▶ Play the music',
        options: ['Simple time (beat splits into 2)', 'Compound time (beat splits into 3)'], answer: compound ? 'Compound time (beat splits into 3)' : 'Simple time (beat splits into 2)', cols: 1,
        hints: [{ html: 'Tap the beat with your foot, then listen to how many quick notes fit in each beat. Simple: <b>“ap-ple, ap-ple”</b>. Compound: <b>“pine-ap-ple, pine-ap-ple”</b> (a jig feel).', acts: [{ label: '🍎 Simple example', run: () => Sound.seq([60, 64, 67, 64, 65, 62, 60, 60].map(m => ({ m, d: 0.5 })), 92) }, { label: '🍍 Compound example', run: () => Sound.seq([60, 64, 67, 65, 62, 59, 60, 64, 67, 60, 60, 60].map(m => ({ m, d: 1 / 3 })), 92) }] }],
        explain: compound ? 'Each beat split into <b>three</b> quick notes: <b>compound time</b> (like 6/8).' : 'Each beat split into <b>two</b> quick notes: <b>simple time</b> (like 2/4).'
      };
    }
    const items = [
      { q: 'In <b>6/8</b> time, how many <b>dotted crotchet</b> beats are there in a bar?', a: '2', pool: ['2', '3', '4', '6'], ex: '6 quavers grouped in threes = <b>2</b> dotted crotchet beats.' },
      { q: 'In <b>9/8</b> time, how many <b>dotted crotchet</b> beats are there in a bar?', a: '3', pool: ['2', '3', '4', '9'], ex: '9 quavers grouped in threes = <b>3</b> beats.' },
      { q: 'In <b>12/8</b> time, how many <b>dotted crotchet</b> beats are there in a bar?', a: '4', pool: ['3', '4', '6', '12'], ex: '12 quavers grouped in threes = <b>4</b> beats.' },
      { q: 'How many <b>quavers</b> are there in a bar of <b>9/8</b>?', a: '9', pool: ['3', '6', '8', '9'], ex: 'The top number 9 and bottom number 8 mean <b>9 quavers</b>.' },
      { q: 'Which of these is a <b>compound</b> time signature?', a: '6/8', pool: ['2/4', '3/4', '4/4', '6/8'], ex: '<b>6/8</b> is compound: the beat is a dotted crotchet that splits into 3 quavers.' },
      { q: 'In compound time, each beat is a…', a: 'Dotted crotchet', pool: ['Crotchet', 'Dotted crotchet', 'Minim', 'Quaver'], ex: 'In compound time the beat is a <b>dotted crotchet</b> (3 quavers).' }
    ];
    if (R.chance(0.4)) {
      const ts = R.pick([[6, 8], [9, 8], [12, 8]]);
      const bar = []; for (let b = 0; b < ts[0] / 3; b++) bar.push(...R.pick([[0.5, 0.5, 0.5], [1, 0.5], [1.5], [0.5, 0.5, 0.5]]));
      return {
        prompt: 'The quavers are grouped in threes. Which <b>time signature</b> fits this bar?',
        visual: N.staff({ clef: 'perc', notes: [...rNotes(bar), { fin: 1 }], beatLen: 1.5, scale: 0.95 }),
        options: ['6/8', '9/8', '12/8', '3/4'], answer: ts.join('/'), cols: 4,
        steps: [{ prompt: 'Count the <b>quavers</b> in the bar (a crotchet = 2 quavers, a dotted crotchet = 3).', options: ['6', '9', '12'], answer: String(ts[0]), cols: 3, done: `There are <b>${ts[0]}</b> quavers.` }],
        hints: ['Compound time signatures have 8 on the bottom (quavers). The top number is how many quavers in a bar.'],
        explain: `${ts[0]} quavers in groups of three: <b>${ts.join('/')}</b>.`
      };
    }
    const it = R.pick(items);
    return { prompt: it.q, options: R.shuffle(it.pool), answer: it.a, cols: 4, hints: ['In compound time (6/8, 9/8, 12/8) the quavers are grouped in threes. Each group of three quavers = one dotted crotchet beat. Divide the top number by 3 to find the beats.'], explain: it.ex };
  }

  // N5 concept bank (definitions written for pupils; concepts from the SQA N5 concept list)
  const CONCEPTS = [
    ['Styles', 'Symphony', 'A large-scale piece for full orchestra, usually in several movements'],
    ['Styles', 'Gospel', 'Religious music from African-American churches: powerful choir, call and response, clapping'],
    ['Styles', 'Classical', 'Music from about 1750–1820 (Haydn, Mozart): balanced phrases, clear melody, often an Alberti bass'],
    ['Styles', 'Pibroch', 'The “big music” of the Highland bagpipe: a slow theme followed by more and more decorated variations'],
    ['Styles', 'Celtic rock', 'Scottish or Irish traditional music mixed with rock instruments such as drum kit and electric guitar'],
    ['Styles', 'Bothy ballad', 'A song about farm life in north-east Scotland, sung by farm workers, often unaccompanied'],
    ['Styles', 'Waulking song', 'A Gaelic work song sung by women while beating tweed, with call and response and a strong beat'],
    ['Styles', 'Gaelic psalm', 'A precentor sings a line and the congregation follows slowly, unaccompanied, with lots of decoration'],
    ['Styles', 'Aria', 'A solo song in an opera or oratorio, with accompaniment'],
    ['Styles', 'Minimalist', 'Music built from short repeated patterns that change very gradually'],
    ['Styles', 'Indian', 'Music using sitar and tabla over a drone, with improvisation on a rāga scale'],
    ['Melody/harmony', 'Atonal', 'Music with no key centre'],
    ['Melody/harmony', 'Cluster', 'A group of notes right next to each other played at the same time'],
    ['Melody/harmony', 'Inverted pedal', 'A held or repeated note at the TOP while the harmony changes underneath'],
    ['Melody/harmony', 'Chromatic', 'Moving up or down in semitones'],
    ['Melody/harmony', 'Whole-tone scale', 'A scale made only of tones (no semitones)'],
    ['Melody/harmony', 'Grace note', 'A very quick decorative note squeezed in just before a main note'],
    ['Melody/harmony', 'Glissando', 'A slide from one note to another'],
    ['Melody/harmony', 'Modulation', 'A change of key'],
    ['Melody/harmony', 'Contrary motion', 'Two parts moving in opposite directions'],
    ['Melody/harmony', 'Trill', 'Rapid alternation between two neighbouring notes'],
    ['Melody/harmony', 'Syllabic', 'One note sung to each syllable'],
    ['Melody/harmony', 'Melismatic', 'Several notes sung to one syllable'],
    ['Melody/harmony', 'Countermelody', 'A second, different tune played at the same time as the main melody'],
    ['Melody/harmony', 'Descant', 'A higher melody sung above the main tune'],
    ['Melody/harmony', 'Imperfect cadence', 'The end of a phrase on chord V – it sounds unfinished'],
    ['Melody/harmony', 'Perfect cadence', 'Chord V going to chord I – it sounds finished'],
    ['Rhythm/tempo', 'Rubato', 'Flexible tempo: the performer speeds up and slows down for expression'],
    ['Rhythm/tempo', 'Ritardando', 'Gradually getting slower'],
    ['Rhythm/tempo', 'Moderato', 'At a moderate speed'],
    ['Rhythm/tempo', 'Cross rhythms', 'Two different rhythms that clash, played at the same time (e.g. 3 against 2)'],
    ['Rhythm/tempo', 'Compound time', 'The beat divides into three (6/8, 9/8, 12/8)'],
    ['Rhythm/tempo', 'Syncopation', 'Accents falling off the beat'],
    ['Rhythm/tempo', 'Scotch snap', 'A short note on the beat followed by a longer dotted note'],
    ['Texture/structure/form', 'Strophic', 'Every verse is sung to the same music'],
    ['Texture/structure/form', 'Binary (AB)', 'A piece in two sections: A then B'],
    ['Texture/structure/form', 'Rondo (ABACA)', 'A main theme that keeps returning between different episodes'],
    ['Texture/structure/form', 'Alberti bass', 'A broken-chord accompaniment: low, high, middle, high'],
    ['Texture/structure/form', 'Walking bass', 'A bass line moving in steady crotchets, mostly by step (jazz)'],
    ['Texture/structure/form', 'Ground bass', 'A bass line repeated over and over while the music above changes'],
    ['Texture/structure/form', 'Homophonic', 'A melody with chords, all parts moving together'],
    ['Texture/structure/form', 'Polyphonic / contrapuntal', 'Two or more independent melodies at the same time'],
    ['Texture/structure/form', 'Coda', 'A section that ends a piece'],
    ['Timbre', 'Piccolo', 'A small flute – the highest woodwind instrument'],
    ['Timbre', 'Oboe', 'A double-reed woodwind instrument with a reedy, nasal tone'],
    ['Timbre', 'Bassoon', 'A low double-reed woodwind instrument'],
    ['Timbre', 'French horn', 'A brass instrument with coiled tubing and a mellow tone'],
    ['Timbre', 'Tuba', 'The lowest brass instrument'],
    ['Timbre', 'Viola', 'A string instrument a little bigger and lower than the violin'],
    ['Timbre', 'Clarsach', 'The Scottish (Celtic) harp'],
    ['Timbre', 'Bodhran', 'An Irish/Scottish frame drum played with a beater'],
    ['Timbre', 'Sitar', 'A long-necked plucked string instrument from India'],
    ['Timbre', 'Tabla', 'A pair of Indian hand drums'],
    ['Timbre', 'Pizzicato', 'Plucking the strings of a bowed instrument'],
    ['Timbre', 'Arco', 'Playing a string instrument with the bow'],
    ['Timbre', 'Con sordino', 'Playing with a mute'],
    ['Timbre', 'Flutter-tonguing', 'Rolling an “r” while blowing a wind instrument'],
    ['Timbre', 'Reverb', 'An echo effect that makes the sound ring on'],
    ['Timbre', 'Mezzo-soprano', 'A female voice between soprano and alto'],
    ['Timbre', 'Baritone', 'A male voice between tenor and bass'],
    ['Timbre', 'A cappella', 'Singing with no instrumental accompaniment']
  ];
  function qConcepts() {
    const [cat, term, def] = R.pick(CONCEPTS);
    const same = CONCEPTS.filter(c => c[0] === cat);
    if (R.chance(0.5)) return {
      prompt: `<span class="tag">${cat}</span> Which concept matches this description?<div class="defn">“${def}”</div>`,
      options: O(term, same.map(c => c[1])), answer: term, cols: 2,
      hints: [`This is a <b>${cat}</b> concept. Read each option and cross out the ones you know it isn't.`, `It begins with the letter <b>${term[0]}</b>.`],
      explain: `<b>${term}</b>: ${def.toLowerCase()}.`
    };
    return {
      prompt: `<span class="tag">${cat}</span> What does <b>${term}</b> mean?`,
      options: O(def, same.map(c => c[2])), answer: def, cols: 1,
      hints: [`Think about where you have heard or seen <b>${term}</b>. Which description fits a ${cat.toLowerCase()} idea?`],
      explain: `<b>${term}</b>: ${def.toLowerCase()}.`
    };
  }

  // concepts by ear — every example is synthesised
  const tp = () => R.pick([0, 2, 5, -3]);
  const EAR = {
    'Alberti bass': { d: 'Broken chords in the bass: low, high, middle, high', play: () => { const t = 48 + tp(); const lh = [], rh = []; [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]].forEach((c, i) => { for (let r = 0; r < 2; r++) [c[0], c[2], c[1], c[2]].forEach(x => lh.push({ m: t + x, d: 0.5, vol: 0.3 })); rh.push({ m: t + 24 + [4, 5, 2, 0][i], d: 2, vol: 0.45 }, { m: t + 24 + [7, 9, 7, 4][i], d: 2, vol: 0.45 }); }); return Sound.parts([lh, rh], 100); } },
    'Walking bass': { d: 'A bass moving in steady crotchets, mostly by step', play: () => { const t = 41 + tp(); const sc = [0, 2, 4, 5, 7, 9, 10, 12, 10, 9, 7, 5, 4, 2, 0, -1]; const b = sc.map(x => ({ m: t + x, d: 1, vol: 0.5 })); const ch = []; for (let i = 0; i < 8; i++) ch.push({ m: null, d: 1 }, { m: null, chord: [t + 24 + 4, t + 24 + 10], d: 1, vol: 0.18, stacc: 1 }); return Sound.parts([b, ch], 120); } },
    'Drone': { d: 'One or two low notes held on underneath the whole time', play: () => { const t = 48 + tp(); const mel = [7, 9, 12, 9, 7, 4, 2, 0, 2, 4, 7, 4, 2, 0].map(x => ({ m: t + 12 + x, d: 0.75, vol: 0.42 })); return Sound.parts([mel, [{ m: t - 12, d: 10.5, vol: 0.35 }], [{ m: t - 5, d: 10.5, vol: 0.25 }]], 100); } },
    'Ostinato': { d: 'A short pattern repeated over and over', play: () => { const t = 48 + tp(); const riff = [0, 7, 3, 5]; const b = []; for (let r = 0; r < 4; r++) riff.forEach(x => b.push({ m: t + x, d: 0.5, vol: 0.45 })); const mel = [12, 15, 14, 12, 19, 17, 15, 12].map(x => ({ m: t + 12 + x, d: 1, vol: 0.32 })); return Sound.parts([b.concat(b), mel], 110); } },
    'Trill': { d: 'Rapid alternation between two neighbouring notes', play: () => { const t = 72 + tp(); const n = [{ m: t, d: 1 }, { m: t + 4, d: 1 }]; for (let i = 0; i < 12; i++) n.push({ m: t + 7 + (i % 2 ? 2 : 0), d: 1 / 6 }); n.push({ m: t + 7, d: 1 }, { m: t + 4, d: 1 }, { m: t, d: 2 }); return Sound.seq(n, 80); } },
    'Grace note': { d: 'A very quick note squeezed in before a main note', play: () => { const t = 72 + tp(); const n = []; [0, 4, 7, 5, 4, 2, 0].forEach((x, i) => { if (i % 2 === 0) n.push({ m: t + x + 2, d: 0.09 }); n.push({ m: t + x, d: i % 2 ? 0.91 : 0.91 }); }); return Sound.seq(n, 84); } },
    'Glissando': { d: 'A slide from one note to another', play: () => { const t = 60 + tp(); return Sound.seq([{ m: t, d: 1 }, { m: t, d: 2.2, glide: t + 12 }, { m: t + 12, d: 1.5 }, { m: t + 12, d: 2.2, glide: t }], 80, { legato: true }); } },
    'Sequence': { d: 'A short idea repeated higher or lower', play: () => { const t = 64 + tp(); const motif = [0, 2, 4, 0]; const n = []; [0, 1, 2].forEach(sh => { const s = [0, 2, 4, 5, 7, 9, 11, 12]; motif.forEach(k => n.push({ m: t + s[k + sh], d: 0.5 })); n.push({ m: null, d: 0.5 }); }); return Sound.seq(n, 100); } },
    'Chromatic scale': { d: 'Moving up in semitones', play: () => { const t = 60 + tp(); return Sound.seq(Array.from({ length: 13 }, (_, i) => ({ m: t + i, d: 0.5 })), 120); } },
    'Whole-tone scale': { d: 'A scale made only of tones – it sounds dreamy and blurry', play: () => { const t = 60 + tp(); return Sound.seq(Array.from({ length: 7 }, (_, i) => ({ m: t + i * 2, d: 0.75 })), 100); } },
    'Major scale': { d: 'Eight notes with tones and semitones: doh ray me fah soh lah te doh', play: () => { const t = 60 + tp(); return Sound.seq(MAJ.map(x => ({ m: t + x, d: 0.75 })), 100); } },
    'Pentatonic scale': { d: 'A five-note scale (no fah or te) – often used in Scottish music', play: () => { const t = 60 + tp(); return Sound.seq([0, 2, 4, 7, 9, 12].map(x => ({ m: t + x, d: 0.75 })), 100); } },
    'Staccato': { d: 'Short, detached notes', play: () => { const t = 67 + tp(); return Sound.seq([0, 2, 4, 5, 7, 5, 4, 2, 0].map(x => ({ m: t + x, d: 0.5, stacc: 1 })), 110); } },
    'Legato': { d: 'Smooth, connected notes', play: () => { const t = 67 + tp(); return Sound.seq([0, 2, 4, 5, 7, 5, 4, 2, 0].map(x => ({ m: t + x, d: 0.75 })), 90, { legato: true }); } },
    'Accelerando': { d: 'Gradually getting faster', play: () => { const t = 67 + tp(); const n = []; for (let i = 0; i < 16; i++) n.push({ m: t + [0, 4, 7, 4][i % 4], d: 1 - i * 0.05 }); return Sound.seq(n, 100); } },
    'Rallentando': { d: 'Gradually getting slower', play: () => { const t = 67 + tp(); const n = []; for (let i = 0; i < 14; i++) n.push({ m: t + [0, 4, 7, 4][i % 4], d: 0.4 + i * 0.06 }); n.push({ m: t, d: 2 }); return Sound.seq(n, 100); } },
    'Contrary motion': { d: 'Two parts moving in opposite directions', play: () => { const t = 60 + tp(); const up = MAJ.map(x => ({ m: t + x, d: 0.75, vol: 0.4 })); const down = MAJ.map(x => ({ m: t + 12 + 12 - x, d: 0.75, vol: 0.4 })); return Sound.parts([up, down], 96); } },
    'Cluster': { d: 'Notes right next to each other played together', play: () => { const t = 60 + tp(); return Sound.chords([{ ms: [t, t + 1, t + 2, t + 3, t + 4], d: 1.5 }, { ms: [t + 5, t + 6, t + 7, t + 8], d: 1.5 }, { ms: [t - 2, t - 1, t, t + 1, t + 2], d: 2 }], 70); } },
    'Imitation': { d: 'A tune copied by another part shortly afterwards', play: () => { const t = 67 + tp(); const tune = [0, 2, 4, 0, 4, 5, 7, 7].map(x => ({ m: t + x, d: 0.5, vol: 0.4 })); const copy = [{ m: null, d: 2 }].concat(tune.map(n => ({ m: n.m - 12, d: n.d, vol: 0.4 }))); return Sound.parts([tune, copy], 100); } },
    'Unison/octave': { d: 'Everyone playing the same tune at the same pitch or an octave apart', play: () => { const t = 60 + tp(); const tune = [0, 2, 4, 5, 7, 4, 2, 0]; return Sound.parts([tune.map(x => ({ m: t + x, d: 0.75, vol: 0.38 })), tune.map(x => ({ m: t + 12 + x, d: 0.75, vol: 0.38 }))], 96); } }
  };
  const EAR_GROUPS = [
    ['Alberti bass', 'Walking bass', 'Drone', 'Ostinato'],
    ['Trill', 'Grace note', 'Glissando', 'Sequence'],
    ['Chromatic scale', 'Whole-tone scale', 'Major scale', 'Pentatonic scale'],
    ['Staccato', 'Legato', 'Accelerando', 'Rallentando'],
    ['Contrary motion', 'Cluster', 'Imitation', 'Unison/octave']
  ];
  function qEarConcepts() {
    const g = R.pick(EAR_GROUPS);
    const ans = R.pick(g);
    return {
      prompt: 'Listen. Which concept can you hear?',
      play: EAR[ans].play, playLabel: '▶ Play the excerpt',
      options: R.shuffle(g), answer: ans, cols: 2,
      hints: [
        { html: `<ul class="defs">${g.map(c => `<li><b>${c}</b> – ${EAR[c].d}</li>`).join('')}</ul>` },
        { html: 'Hear a different example of each one and compare it with the question:', acts: g.map(c => ({ label: '▶ ' + c, run: EAR[c].play })) }
      ],
      explain: `It was <b>${ans}</b>: ${EAR[ans].d.toLowerCase()}.`
    };
  }

  const L4 = [
    { id: 'l4-tones', title: 'Tones, semitones & accidentals', kind: 'theory', gear: { e: '🪝', n: 'Ice hook' }, desc: 'Sharps, flats and naturals; tones and semitones on the keyboard.', sqa: 'N5 literacy: tones, semitones, accidentals', gen: qTones },
    { id: 'l4-intervals', title: 'Intervals on the stave', kind: 'theory', gear: { e: '🪜', n: 'Ice ladder' }, desc: 'Count intervals from a 2nd up to an octave.', sqa: 'Logbook theory: intervals up to Nat 5; N5 literacy: leaps', gen: qIntervals },
    { id: 'l4-earint', title: 'Intervals by ear', kind: 'aural', gear: { e: '📻', n: 'Two-way radio' }, desc: 'Hear 2nds, 3rds, 4ths, 5ths, 6ths and octaves.', sqa: 'N4 concept: octave; N5: tone/semitone, leaps', gen: qEarIntervals },
    { id: 'l4-chords', title: 'Chords & progressions', kind: 'theory', gear: { e: '🛷', n: 'Rescue sledge' }, desc: 'Chords of C, G, F major and A minor; chords I, IV, V and VI.', sqa: 'N5 literacy: chords C, G, F major, A minor; N5 concept: chords I, IV, V, VI', gen: qChords },
    { id: 'l4-cadences', title: 'Cadences by ear', kind: 'aural', gear: { e: '⌚', n: 'Altimeter watch' }, desc: 'Hear perfect and imperfect cadences.', sqa: 'N5 concept: imperfect/perfect cadences', gen: qCadences },
    { id: 'l4-compound', title: 'Simple & compound time', kind: 'mixed', gear: { e: '🧊', n: 'Crampons' }, desc: '6/8, 9/8 and 12/8 – and hearing compound time.', sqa: 'N5 concept: compound time 6/8, 9/8, 12/8', gen: qCompound },
    { id: 'l4-concepts', title: 'Nat 5 concepts', kind: 'theory', gear: { e: '📸', n: 'Summit camera' }, desc: 'Styles, melody, rhythm, texture and timbre concepts on the N5 list.', sqa: 'N5 music concept list (all five areas)', gen: qConcepts },
    { id: 'l4-ear', title: 'Concepts by ear', kind: 'aural', gear: { e: '☕', n: 'Flask of cocoa' }, desc: 'Hear Alberti bass, walking bass, trills, glissandos, whole-tone scales and more.', sqa: 'N3–N5 concepts identified in listening excerpts', gen: qEarConcepts }
  ];

  /* ================= SIDE TRAILS (extra activities from the logbook) =================
     These don't block the checkpoints: they open with their level and earn gear and coins. */

  // Level 3 — "What's my part?": the jobs in a wind band, heard in the app's oom-pah polka
  const ROLES = {
    tune: { name: 'The tune (melody)', d: 'the main tune – the part you could sing along to', who: 'clarinets, flutes, trumpets and saxophones (and xylophone or glockenspiel for sparkle)' },
    oom: { name: 'The bass – “oom” on the beat', d: 'low notes on the beat that hold the music up', who: 'tubas (and bass trombones)' },
    pah: { name: 'The chords – “pah” off the beat', d: 'short chords in between the beats', who: 'horns and trombones' },
    beat: { name: 'The beat (percussion)', d: 'drums that keep everyone in time', who: 'drum kit, bass drum and snare (timpani add power)' }
  };
  const INST_ROLE = { 'my-flute': 'tune', 'my-clarinet': 'tune', 'my-sax': 'tune', 'my-trumpet': 'tune', 'my-tuned': 'tune', 'my-horn': 'pah', 'my-trombone': 'pah', 'my-tuba': 'oom', 'my-drumkit': 'beat', 'my-timpani': 'beat' };
  const INST_NAME = { 'my-flute': 'flute', 'my-clarinet': 'clarinet', 'my-sax': 'saxophone', 'my-trumpet': 'trumpet', 'my-tuned': 'xylophone', 'my-horn': 'horn', 'my-trombone': 'trombone', 'my-tuba': 'tuba', 'my-drumkit': 'drum kit', 'my-timpani': 'timpani' };
  const ROLE_KEYS = Object.keys(ROLES);
  const partActs = () => [{ label: '▶ Whole band', run: () => Sound.bandParts(ROLE_KEYS) }].concat(ROLE_KEYS.map(k => ({ label: '▶ ' + ROLES[k].name.split(' (')[0].split(' –')[0] + ' alone', run: () => Sound.bandParts([k]) })));
  function qPart() {
    const t = R.pick([0, 0, 1, 2]);
    const roleOpts = ROLE_KEYS.map(k => ROLES[k].name);
    const hints = [{ html: `<ul class="defs">${ROLE_KEYS.map(k => `<li><b>${ROLES[k].name}</b> – ${ROLES[k].d}.</li>`).join('')}</ul>` }, { html: 'Hear each part on its own and compare:', acts: partActs() }];
    if (t === 0) {
      const r = R.pick(ROLE_KEYS);
      return { prompt: 'Listen to <b>one part</b> of the band playing on its own. What job is it doing?', play: () => Sound.bandParts([r]), playLabel: '▶ Play the part', options: roleOpts, answer: ROLES[r].name, cols: 2, hints,
        explain: `It was <b>${ROLES[r].name}</b>: ${ROLES[r].d}. In a band this is usually played by ${ROLES[r].who}.` };
    }
    if (t === 1) {
      const r = R.pick(ROLE_KEYS), rest = ROLE_KEYS.filter(k => k !== r);
      return { prompt: 'Listen to the band. <b>One part has been left out.</b> Which part is missing?', play: () => Sound.bandParts(rest), playLabel: '▶ Play the band', options: roleOpts, answer: ROLES[r].name, cols: 2, hints,
        explain: `<b>${ROLES[r].name}</b> was missing – ${ROLES[r].who} were having a rest!` };
    }
    const inst = cfg.myInst && INST_ROLE[cfg.myInst] && R.chance(0.6) ? cfg.myInst : R.pick(Object.keys(INST_ROLE));
    const r = INST_ROLE[inst], mine = inst === cfg.myInst;
    return { prompt: `In this band, which part does ${mine ? '<b>your instrument</b>, the' : 'the'} <b>${INST_NAME[inst]}</b> usually play?`, play: () => Sound.bandParts(ROLE_KEYS), playLabel: '▶ Hear the whole band', options: roleOpts, answer: ROLES[r].name, cols: 2, hints,
      explain: `The ${INST_NAME[inst]} usually plays <b>${ROLES[r].name.toLowerCase()}</b>: ${ROLES[r].d}. Many instruments swap jobs in different pieces – look at your band part to find yours!` };
  }

  // Level 4 — the tuning game: is the second player sharp, flat or in tune?
  function qTune() {
    const ref = R.pick([58, 60, 65, 69]), kind = R.pick(['sharp', 'flat', 'in']);
    const cents = kind === 'in' ? 0 : (kind === 'sharp' ? 1 : -1) * R.int(25, 45);
    const A = { sharp: 'Sharp – too high', flat: 'Flat – too low', in: 'In tune' };
    const fix = { sharp: 'They should <b>pull out</b> their tuning slide (or barrel/head joint/mouthpiece) a little, or relax their air.', flat: 'They should <b>push in</b> their tuning slide (or barrel/head joint/mouthpiece) a little, or use faster air.', in: 'The two notes lock together with no wobble.' };
    return {
      prompt: 'You hear the <b>first player</b>, then the <b>second player</b>, then both together. Is the second player <b>in tune</b>, <b>sharp</b> or <b>flat</b>?',
      play: () => Sound.tuning(ref, cents), playLabel: '▶ Play the tuning notes',
      options: [A.sharp, A.in, A.flat], answer: A[kind], cols: 3,
      steps: [{ prompt: 'Listen to the two notes <b>together</b> at the end. Can you hear a “wah-wah” wobble?', options: ['Yes – a wobble', 'No – smooth'], answer: cents ? 'Yes – a wobble' : 'No – smooth', cols: 2,
        done: cents ? 'Yes – a wobble (called <b>beats</b>) means the notes are out of tune. Now: was the second note higher or lower?' : 'No wobble – the notes are smooth. That usually means they are in tune!' }],
      hints: ['When two notes are out of tune you hear a <b>wobble</b> (“beats”). The faster the wobble, the further out of tune they are.', { html: 'Hear what very sharp, very flat and in tune sound like:', acts: [{ label: '▶ Very sharp', run: () => Sound.tuning(ref, 70) }, { label: '▶ In tune', run: () => Sound.tuning(ref, 0) }, { label: '▶ Very flat', run: () => Sound.tuning(ref, -70) }] }],
      explain: `The second player was <b>${A[kind].toLowerCase()}</b>. ${fix[kind]}`
    };
  }

  // Level 4 — tricky rhythms: triplets and syncopation in 4/4, and 6/8 time
  const T3 = 1 / 3;
  const TRICKY = {
    '44': { 1: [[1], [0.5, 0.5], [T3, T3, T3], [T3, T3, T3]], 2: [[0.5, 1, 0.5], [0.5, 1, 0.5], [1.5, 0.5], [2]] },
    '68': { 1.5: [[1.5], [0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [1, 0.5], [0.5, 1]], 3: [[3]] }
  };
  const special = u => u.some(x => x.length === 3 && Math.abs(x[0] - T3) < 0.01) || u.some(x => x.length === 3 && x[1] === 1);
  function trickyMutate(units, table) {
    for (let t = 0; t < 30; t++) {
      const i = R.int(0, units.length - 1), size = Math.round(units[i].reduce((a, b) => a + b, 0) * 6) / 6;
      const alt = R.pick(table[size] || [units[i]]);
      if (!eq(alt, units[i])) { const u = units.slice(); u[i] = alt; return u; }
    }
    return units;
  }
  function qTricky() {
    const m = R.pick(['44', '44', '68']), table = TRICKY[m], per = m === '44' ? 4 : 3, bars = 2;
    let u;
    for (let g = 0; g < 40; g++) { u = []; for (let b = 0; b < bars; b++) u.push(...unitBar(per, table)); if (m === '68' || special(u)) break; }
    const answerBar = flat(u), dist = [];
    for (let g = 0; dist.length < 2 && g < 80; g++) { const x = flat(trickyMutate(u, table)); if (!eq(x, answerBar) && !dist.some(y => eq(y, x))) dist.push(x); }
    const all = R.shuffle([answerBar, ...dist]), answer = ABC[all.findIndex(x => eq(x, answerBar))];
    const opt = { time: m === '44' ? [4, 4] : [6, 8], barEvery: per, end: true, scale: 0.85 };
    const play = (loud) => Sound.meterRhythm(answerBar, m === '44' ? { beatUnits: 1, beatsPerBar: 4, bpm: loud ? 60 : 72, loudMetro: loud } : { beatUnits: 1.5, beatsPerBar: 2, bpm: loud ? 46 : 56, loudMetro: loud });
    return {
      prompt: `Listen to the rhythm in <b>${m === '44' ? '4/4' : '6/8'}</b> (after a count-in). Which rhythm did you hear?`,
      play: () => play(false), playLabel: '▶ Play the rhythm',
      options: all.map((b, i) => ({ key: ABC[i], html: rStaff(b, opt) })), answer, cols: 1,
      hints: [m === '44' ? 'A <b>triplet</b> (marked 3) squeezes three quavers into one beat: “tri-pl-et”. <b>Syncopation</b> (quaver–crotchet–quaver) puts the long note <i>off</i> the beat: “short–LONG–short”.' : 'In <b>6/8</b> there are two big beats in a bar, each worth a dotted crotchet. Count “<b>1</b> 2 3 <b>4</b> 5 6” – three quavers in each big beat.',
        { html: 'Hear it again, slower, with a loud metronome:', acts: [{ label: '🔊 Play slower with loud clicks', run: () => play(true) }] }],
      explain: `It was rhythm <b>${answer}</b>.`
    };
  }

  const L3_EXTRA = [{ id: 'l3-part', title: 'What’s my part?', kind: 'aural', gear: { e: '🎼', n: 'Band folder' }, desc: 'Hear the tune, the “oom”, the “pah” and the beat in a band – and find your instrument’s job.', sqa: 'Logbook aural: listen to an ensemble and identify my instrument’s role', gen: qPart }];
  const L4_EXTRA = [
    { id: 'l4-tune', title: 'Tuning game', kind: 'aural', gear: { e: '🎚️', n: 'Tuning fork' }, desc: 'Is the second player sharp, flat or in tune? Listen for the wobble.', sqa: 'Logbook aural: tune a unison note against a drone or partner', gen: qTune },
    { id: 'l4-rhythm', title: 'Tricky rhythms', kind: 'aural', gear: { e: '🪘', n: 'Signal drum' }, desc: 'Clap back rhythms with triplets, syncopation and 6/8 time.', sqa: 'Logbook aural: rhythm with syncopation, triplets or 6/8 compound time', gen: qTricky }
  ];

  const LEVELS = [
    { n: 1, id: 'l1', name: 'Base Camp', when: 'Months 1–6', colour: '#2f9e44', gear: { e: '🎒', n: 'Backpack', tag: 'Ready to Go' }, route: ['5 notes', 'Early years unison'], extras: [], stages: L1 },
    { n: 2, id: 'l2', name: 'Forest Path', when: 'Months 6–12', colour: '#1c7c54', gear: { e: '🧭', n: 'Compass', tag: 'Finding the Way' }, badge: '🎺 Junior Band', badgeText: 'Welcome to JUNIOR BAND!', route: ['6 notes', '4/4 time', 'Dotted crotchet–quaver', 'School event unison'], extras: [], stages: L2 },
    { n: 3, id: 'l3', name: 'Ridge Trail', when: 'Year 2', colour: '#8a6d3b', gear: { e: '🪢', n: 'Climbing rope', tag: 'Building Skill' }, badge: '🎷 Senior Band', badgeText: 'Welcome to SENIOR BAND!', route: ['Octave & 3 scales', 'Dotted quaver–semiquaver', 'First music exam', 'School solo & WIYMotY'], extras: L3_EXTRA, stages: L3 },
    { n: 4, id: 'l4', name: 'The Summit', when: 'Year 3+ (Nat 5)', colour: '#5f6b7a', gear: { e: '🚩', n: 'Summit flag', tag: 'Peak Performer' }, badge: '🏔️ Peak Performer', badgeText: 'You have reached the SUMMIT – National 5 level!', route: ['Small group & ABRSM Grade 3', 'Compound & triplets', 'Nat 5 / Grade 3 exam', 'Public & WIYMotY'], extras: L4_EXTRA, stages: L4 }
  ];

  // Things from the logbook that happen on your instrument or with your teacher (ticked off, not tested)
  const CHECKLIST = {
    l1: ['Pack & care: assemble, swab/empty water, oil valves or grease corks', 'Posture & air: sit/stand tall, relaxed shoulders, deep belly breaths', 'Steady sound: hold my first 3 notes steady for 4 beats', 'First 5 notes: play them cleanly and name them on the stave', 'Beat keeper: clap and play crotchets, minims and semibreves in time', 'I can draw a treble or bass clef', 'I can sing a 5-note pattern played by my teacher', 'I have listened to an expert play my instrument', 'Unit 1 test complete', 'Performance: in a unison group for an early years class'],
    l2: ['Tongue & slur: start notes cleanly with “tu” and connect them with slurs', 'Volume dial: switch cleanly between piano and forte', 'Six-note climb: play my first 6 notes up and down with a steady tone', 'Duet team: hold my own part in a two-part tune', 'Unit 2 test complete', 'Performance: in unison at a school event'],
    l3: ['Octave & scale master: full 8-note octave and 3 major scales & arpeggios from memory', 'Trail spotter: check key & time signatures before sight-reading', 'Rhythm ninja: read and play quaver patterns, dotted notes and 3/4 time', 'High air & ensemble: fast air for upper notes, follow a conductor', 'Listen to an ensemble recording and identify my instrument’s role', 'Unit 3 test complete', 'Performance: sit my first music exam / school solo performance'],
    l4: ['Pitch tuner: adjust tuning slide, mouthpiece or air speed', 'Storyteller & styles: shape phrases with dynamics in classical, march & jazz styles', 'Small group & community: chamber music and community events', 'Trail leader: run my own 20-minute home practice routine', 'Tune a unison note against a drone or partner', 'Critique a recorded solo for tone, phrasing and style', 'Unit 4 test complete', 'Performance: Nat 5 level exam / public performance']
  };

  // every stage gets its level number
  LEVELS.forEach(L => L.stages.forEach((s, i) => { s.level = L.n; s.index = i; }));
  LEVELS.forEach(L => L.extras.forEach((s, i) => { s.level = L.n; s.index = i; s.extra = true; }));

  return { LEVELS, CHECKLIST, cfg, R, EAR };
})();
