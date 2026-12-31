/* =====================================================================
   Musical Mountain Climb — ABRSM theory side trails (Grades 1–3)
   Optional side trails that follow the ABRSM music theory syllabus:
     Levels 1–2 → Grade 1, Level 3 → Grade 2, Level 4 → Grade 3.
   They never block a checkpoint, and they are not needed for the Trailblazer prize.
   Minor keys: natural and harmonic from Grade 2, melodic added at Grade 3.
   ===================================================================== */
const ABRSM = (() => {
  const N = Notation, R = Content.R, cfg = Content.cfg;
  const O = (a, pool, n = 4) => R.shuffle([a, ...R.sample([...new Set(pool)].filter(x => x !== a), n - 1)]);
  const nice = s => s.replace(/(\d)$/, '').replace('##', '𝄪').replace('#', '♯').replace(/([A-G])b/, '$1♭');
  const own = () => (cfg.clef === 'both' ? R.pick(['treble', 'bass']) : cfg.clef === 'bass' ? 'bass' : 'treble');
  // ABRSM tests both clefs, so about a third of the time the other clef appears
  const clefMix = () => { const c = own(); return R.chance(0.35) ? (c === 'bass' ? 'treble' : 'bass') : c; };
  const ord = n => n === 8 ? 'octave' : n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  const stave = o => N.staff(Object.assign({ minWidth: 150, scale: 1.15 }, o));
  const tsig = s => ({ k: s, html: `<span class="tsig"><b>${s.split('/')[0]}</b><b>${s.split('/')[1]}</b></span>` });
  const HILITE = '#e8590c';
  // picture answers are labelled A, B, C, D (the label is shown on the button, so it must not give the answer away)
  function lettered(items, answerKey) {
    const sh = R.shuffle(items.slice());
    return { options: sh.map((it, i) => ({ key: 'ABCD'[i], html: it.html })), answer: 'ABCD'[sh.findIndex(it => it.k === answerKey)] };
  }

  /* ---------------- pitch spelling ---------------- */
  const LET = 'CDEFGAB', SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11, 12], natural: [0, 2, 3, 5, 7, 8, 10, 12], harmonic: [0, 2, 3, 5, 7, 8, 11, 12], melodic: [0, 2, 3, 5, 7, 9, 11, 12] };
  const midiOf = p => { const m = /^([A-G])(##|#|bb|b)?(-?\d)$/.exec(p); const a = m[2] || ''; return 12 * (+m[3] + 1) + SEMI[m[1]] + (a === '#' ? 1 : a === '##' ? 2 : a === 'b' ? -1 : a === 'bb' ? -2 : 0); };
  // spell a scale from a tonic such as 'F#' in an octave, one letter per step
  function spell(tonic, oct, steps) {
    const li = LET.indexOf(tonic[0]), base = midiOf(tonic + oct);
    return steps.map((s, i) => {
      const L = LET[(li + i) % 7], o = oct + Math.floor((li + i) / 7), d = base + s - midiOf(L + o);
      return L + ({ '-2': 'bb', '-1': 'b', 0: '', 1: '#', 2: '##' })[d] + o;
    });
  }
  // the octave that keeps a scale on (or just off) the stave
  const octFor = (tonic, clef) => clef === 'bass' ? ('CDE'.includes(tonic[0]) ? 3 : 2) : 4;
  // key signatures: + sharps, − flats
  const MAJK = { C: 0, G: 1, D: 2, A: 3, E: 4, F: -1, Bb: -2, Eb: -3, Ab: -4 };
  const MINK = { A: 0, E: 1, B: 2, 'F#': 3, 'C#': 4, D: -1, G: -2, C: -3, F: -4 };
  const SH = 'FCGDAEB', FL = 'BEADGCF';
  const keyAcc = (L, k) => k > 0 && SH.slice(0, k).includes(L) ? '#' : k < 0 && FL.slice(0, -k).includes(L) ? 'b' : '';
  // the accidental a note needs in front of it, in this key (undefined = none)
  function accFor(p, k) { const a = (/^[A-G](##|#|bb|b)?/.exec(p)[1]) || ''; const ka = keyAcc(p[0], k); return a === ka ? undefined : a === '' ? 'n' : a; }
  const KEYS = {
    1: { maj: ['C', 'G', 'D', 'F'], min: [] },
    2: { maj: ['C', 'G', 'D', 'F', 'Bb', 'Eb'], min: ['A', 'E', 'D'] },
    3: { maj: ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab'], min: ['A', 'E', 'B', 'F#', 'C#', 'D', 'G', 'C', 'F'] }
  };
  const keyName = (t, mode) => nice(t) + (mode === 'major' ? ' major' : ' minor');
  const pickKey = (g, minorOK = true) => {
    const K = KEYS[g];
    if (minorOK && K.min.length && R.chance(0.4)) return { t: R.pick(K.min), mode: 'minor', k: 0 };
    return { t: R.pick(K.maj), mode: 'major', k: 0 };
  };
  const withK = key => Object.assign(key, { k: key.mode === 'major' ? MAJK[key.t] : MINK[key.t] });
  const allKeyNames = g => [...KEYS[g].maj.map(t => keyName(t, 'major')), ...KEYS[g].min.map(t => keyName(t, 'minor'))];
  // notes for a stave: accidentals only where the key signature doesn't already give them (once per bar)
  function notesIn(ps, k, d = 1, extra = {}) {
    const seen = {};
    return ps.map(p => {
      if (p === '|') { for (const x in seen) delete seen[x]; return { bar: 1 }; }
      let acc = accFor(p, k);
      const L = p[0] + p.slice(-1);
      if (acc && seen[L] === acc) acc = undefined; else if (acc) seen[L] = acc;
      return Object.assign({ p, d, acc }, extra[p] || {});
    });
  }

  /* ---------------- RHYTHM ---------------- */
  const VALUES = [
    { d: 4, n: 'semibreve', b: '4' }, { d: 2, n: 'minim', b: '2' }, { d: 1, n: 'crotchet', b: '1' },
    { d: 0.5, n: 'quaver', b: '½' }, { d: 0.25, n: 'semiquaver', b: '¼' }];
  const DEMI = { d: 0.125, n: 'demisemiquaver', b: '⅛' };
  const DOTTED = [{ d: 3, n: 'dotted minim', b: '3' }, { d: 1.5, n: 'dotted crotchet', b: '1½' }, { d: 0.75, n: 'dotted quaver', b: '¾' }];
  const valuesFor = g => g >= 3 ? [...VALUES, DEMI] : VALUES;
  function qValueName(g) {
    const v = R.pick(valuesFor(g)), rest = v.d >= 0.25 && R.chance(0.35);
    const names = valuesFor(g).map(x => x.n + (rest ? ' rest' : ''));
    return {
      prompt: rest ? 'What is this <b>rest</b> called?' : 'What is this <b>note</b> called?',
      visual: stave({ clef: 'treble', notes: [rest ? { rest: true, d: v.d } : { p: 'A4', d: v.d }], minWidth: 120, scale: 1.4 }),
      options: O(v.n + (rest ? ' rest' : ''), names), answer: v.n + (rest ? ' rest' : ''), cols: 2,
      explain: `This is a <b>${v.n}${rest ? ' rest' : ''}</b>. It lasts <b>${v.b}</b> crotchet beat${v.d === 1 ? '' : 's'}.`
    };
  }
  function qBeats(g) {
    const v = R.pick([...valuesFor(g).filter(x => x.d >= 0.25), ...DOTTED]);
    const pool = ['4', '3', '2', '1½', '1', '¾', '½', '¼'];
    return {
      prompt: `How many <b>crotchet beats</b> does a <b>${v.n}</b> last?`,
      visual: stave({ clef: 'treble', notes: [{ p: 'A4', d: v.d }], minWidth: 120, scale: 1.3 }),
      options: O(v.b, pool), answer: v.b, cols: 4,
      hints: ['A <b>dot</b> after a note adds <b>half of its value again</b>.'],
      explain: `A ${v.n} lasts <b>${v.b}</b> crotchet beat${v.d === 1 ? '' : 's'}.`
    };
  }
  function qEquiv(g) {
    const items = [['How many <b>quavers</b> make a <b>minim</b>?', '4'], ['How many <b>semiquavers</b> make a <b>crotchet</b>?', '4'],
      ['How many <b>quavers</b> make a <b>dotted crotchet</b>?', '3'], ['How many <b>crotchets</b> make a <b>semibreve</b>?', '4'],
      ['How many <b>semiquavers</b> make a <b>quaver</b>?', '2'], ['How many <b>quavers</b> make a <b>dotted minim</b>?', '6'],
      ['How many <b>semiquavers</b> make a <b>minim</b>?', '8']];
    if (g >= 3) items.push(['How many <b>demisemiquavers</b> make a <b>quaver</b>?', '4'], ['How many <b>demisemiquavers</b> make a <b>crotchet</b>?', '8'], ['How many <b>demisemiquavers</b> make a <b>semiquaver</b>?', '2']);
    const [q, a] = R.pick(items);
    return { prompt: q, options: O(a, ['2', '3', '4', '6', '8', '12', '16']), answer: a, cols: 4, explain: `The answer is <b>${a}</b>.` };
  }
  function qTie() {
    const [a, b] = R.pick([[2, 1], [2, 2], [4, 2], [1, 1], [3, 1], [1, 0.5], [2, 0.5], [1.5, 1]]);
    const fmt = x => ({ 0.5: '½', 1.5: '1½', 2.5: '2½', 3.5: '3½', 4.5: '4½' })[x] || String(x);
    const p = R.pick(['G4', 'A4', 'F4', 'D5']);
    return {
      prompt: 'These two notes are joined by a <b>tie</b>. How many crotchet beats do you hold the note for?',
      visual: stave({ clef: 'treble', notes: [{ p, d: a, tie: true }, { p, d: b }], minWidth: 170, scale: 1.3 }),
      options: O(fmt(a + b), ['1', '1½', '2', '2½', '3', '3½', '4', '5', '6'].concat(fmt(a + b))), answer: fmt(a + b), cols: 4,
      hints: ['A <b>tie</b> joins two notes of the <b>same pitch</b>. Play the first one and keep holding it for the second – add them together.'],
      explain: `${fmt(a)} + ${fmt(b)} = <b>${fmt(a + b)}</b> beats. Only the first note is played.`
    };
  }
  // bars that add up to each time signature (in crotchet beats)
  const TIMES = {
    '2/4': { t: 2, pats: [[2], [1, 1], [1, 0.5, 0.5], [0.5, 0.5, 1], [1.5, 0.5]] },
    '3/4': { t: 3, pats: [[3], [2, 1], [1, 2], [1, 1, 1], [1, 0.5, 0.5, 1]] },
    '4/4': { t: 4, pats: [[4], [2, 2], [2, 1, 1], [1, 1, 2], [3, 1], [1, 1, 1, 1]] },
    '2/2': { t: 4, pats: [[4], [2, 2], [2, 1, 1], [1, 1, 2]] },
    '3/2': { t: 6, pats: [[2, 2, 2], [4, 2], [2, 4], [2, 1, 1, 2]] },
    '4/2': { t: 8, pats: [[4, 4], [2, 2, 4], [4, 2, 2], [2, 2, 2, 2]] },
    '3/8': { t: 1.5, pats: [[1.5], [0.5, 0.5, 0.5], [1, 0.5]] },
    '6/8': { t: 3, pats: [[1.5, 1.5], [1, 0.5, 1, 0.5], [0.5, 0.5, 0.5, 1.5], [3]] },
    '9/8': { t: 4.5, pats: [[1.5, 1.5, 1.5], [1, 0.5, 1.5, 1, 0.5]] },
    '12/8': { t: 6, pats: [[1.5, 1.5, 1.5, 1.5], [3, 3], [1, 0.5, 1, 0.5, 3]] }
  };
  const TIMES_FOR = { 1: ['2/4', '3/4', '4/4'], 2: ['2/4', '3/4', '4/4', '2/2', '3/2', '4/2', '3/8'], 3: ['2/4', '3/4', '4/4', '2/2', '3/2', '4/2', '3/8', '6/8', '9/8', '12/8'] };
  const beatLenOf = s => /^(6|9|12)\/8$/.test(s) ? 1.5 : s === '3/8' ? 0.5 : s.endsWith('/2') ? 2 : 1;
  function qWhichTime(g, only) {
    const ans = R.pick(only || TIMES_FOR[g]);
    const bar = R.pick(TIMES[ans].pats);
    const others = TIMES_FOR[g].filter(s => TIMES[s].t !== TIMES[ans].t);   // never offer two that fit the same bar
    const opts = O(ans, others, Math.min(4, others.length + 1));
    const ps = ['G4', 'A4', 'B4', 'C5', 'D5'];
    return {
      prompt: 'Which <b>time signature</b> fits this bar?',
      visual: stave({ clef: 'treble', notes: [...bar.map(d => ({ p: R.pick(ps), d })), { fin: 1 }], beatLen: beatLenOf(ans), minWidth: 190, scale: 1.15 }),
      ...lettered(opts.map(tsig), ans), cols: opts.length,
      hints: ['Add up the notes in crotchet beats: quaver = ½, crotchet = 1, minim = 2, dotted crotchet = 1½.'],
      explain: `The bar adds up to ${TIMES[ans].t} crotchet beats, which fits <b>${ans}</b>.`
    };
  }
  function qTimeMeaning(g) {
    const items = [
      ['In <b>2/4</b> time, how many beats are in each bar, and what kind?', '2 crotchet beats', ['2 crotchet beats', '2 minim beats', '4 crotchet beats', '2 quaver beats']],
      ['In <b>3/4</b> time, how many beats are in each bar, and what kind?', '3 crotchet beats', ['3 crotchet beats', '3 minim beats', '4 crotchet beats', '3 quaver beats']],
      ['What does the <b>bottom number</b> of a time signature tell you?', 'What kind of note is one beat', ['What kind of note is one beat', 'How many beats are in a bar', 'How fast to play', 'How many bars there are']]];
    if (g >= 2) items.push(
      ['In <b>3/2</b> time, how many beats are in each bar, and what kind?', '3 minim beats', ['3 minim beats', '3 crotchet beats', '2 minim beats', '3 quaver beats']],
      ['In <b>2/2</b> time, how many beats are in each bar, and what kind?', '2 minim beats', ['2 minim beats', '2 crotchet beats', '4 minim beats', '2 quaver beats']],
      ['In <b>3/8</b> time, how many beats are in each bar, and what kind?', '3 quaver beats', ['3 quaver beats', '3 crotchet beats', '8 quaver beats', '3 minim beats']],
      ['A <b>triplet</b> (a little 3 over the notes) means…', 'Three notes in the time of two', ['Three notes in the time of two', 'Play the notes three times', 'Three beats in a bar', 'Play three times as fast']]);
    if (g >= 3) items.push(
      ['In <b>6/8</b> time, how many beats are in each bar, and what kind?', '2 dotted crotchet beats', ['2 dotted crotchet beats', '6 crotchet beats', '3 crotchet beats', '2 minim beats']],
      ['In <b>9/8</b> time, how many beats are in each bar, and what kind?', '3 dotted crotchet beats', ['3 dotted crotchet beats', '9 crotchet beats', '3 crotchet beats', '3 minim beats']],
      ['In <b>12/8</b> time, how many beats are in each bar, and what kind?', '4 dotted crotchet beats', ['4 dotted crotchet beats', '12 crotchet beats', '4 crotchet beats', '6 quaver beats']],
      ['Is <b>6/8</b> simple time or compound time?', 'Compound – the beats split into three', ['Compound – the beats split into three', 'Simple – the beats split into two']]);
    const [q, a, pool] = R.pick(items);
    return { prompt: q, options: R.shuffle(pool.slice()), answer: a, cols: pool.length > 2 ? 2 : 2, explain: `<b>${a}</b>.` };
  }
  function qTriplet() {
    const ps = ['G4', 'A4', 'B4'];
    const vis = stave({ clef: 'treble', time: [2, 4], notes: [{ p: 'C5', d: 1 }, ...ps.map((p, i) => ({ p, d: 1 / 3, trip: i === 0 })), { fin: 1 }], minWidth: 200, scale: 1.2 });
    const items = [['The three quavers marked <b>3</b> are a triplet. How many crotchet beats do they last altogether?', '1', ['1', '1½', '2', '3']],
      ['How many <b>triplet quavers</b> fit into one <b>minim</b>?', '6', ['3', '4', '6', '8']]];
    const [q, a, pool] = R.pick(items);
    return { prompt: q, visual: vis, options: R.shuffle(pool.slice()), answer: a, cols: 4, hints: ['A triplet fits <b>three</b> notes into the time of <b>two</b>. Three triplet quavers last as long as two ordinary quavers – one crotchet.'], explain: `The answer is <b>${a}</b>.` };
  }

  /* ---------------- PITCH ---------------- */
  const RANGE = {
    1: { treble: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5'], bass: ['E2', 'F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'] },
    2: { treble: ['A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'], bass: ['C2', 'D2', 'E2', 'F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4'] },
    3: { treble: ['F3', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6'], bass: ['A1', 'B1', 'C2', 'D2', 'E2', 'F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4'] }
  };
  function qNoteName(g) {
    const clef = clefMix(), p0 = R.pick(RANGE[g][clef]);
    if (R.chance(0.3)) {   // with a sharp, flat or natural in front of it
      const a = R.pick(['#', 'b', 'n']), p = p0[0] + (a === 'n' ? '' : a) + p0.slice(1);
      const name = nice(p0[0] + (a === 'n' ? '' : a)), L = p0[0];
      return {
        prompt: 'What is the name of this note?',
        visual: stave({ clef, notes: [{ p, d: 4, acc: a }], minWidth: 140, scale: 1.4 }),
        options: O(name, [nice(L + '#'), nice(L + 'b'), L, nice(LET[(LET.indexOf(L) + 1) % 7] + a.replace('n', '')), nice(LET[(LET.indexOf(L) + 6) % 7] + a.replace('n', ''))]), answer: name, cols: 4,
        hints: [`Name the note first (this one sits where <b>${L}</b> is in the ${clef} clef), then add the sign in front: ♯ sharp, ♭ flat, ♮ natural.`],
        explain: `This note is <b>${name}</b>${a === 'n' ? ' (a natural cancels a sharp or flat)' : ''}.`
      };
    }
    return {
      prompt: `What is the name of this note? <small>(${clef} clef)</small>`,
      visual: stave({ clef, notes: [{ p: p0, d: 4 }], minWidth: 140, scale: 1.4 }),
      options: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], answer: p0[0], cols: 7,
      hints: [clef === 'treble' ? 'Treble clef lines (bottom to top): E G B D F. Spaces: F A C E. Middle C sits on a ledger line just below the stave.' : 'Bass clef lines (bottom to top): G B D F A. Spaces: A C E G. Middle C sits on a ledger line just above the stave.'],
      explain: `This note is <b>${p0[0]}</b>.${p0 === 'C4' ? ' It is <b>middle C</b>.' : ''}`
    };
  }
  function qMiddleC() {
    const clef = clefMix();
    const cands = clef === 'treble' ? ['C4', 'C5', 'A3', 'E4'] : ['C4', 'C3', 'E4', 'A3'];
    return {
      prompt: `Which one is <b>middle C</b> in the <b>${clef} clef</b>?`,
      ...lettered(cands.map(p => ({ k: p, html: stave({ clef, notes: [{ p, d: 4 }], minWidth: 90, scale: 0.9 }) })), 'C4'), cols: 2,
      hints: ['Middle C sits on its own little <b>ledger line</b> – just below the treble clef stave, or just above the bass clef stave.'],
      explain: 'Middle C is on the ledger line between the treble and bass staves.'
    };
  }
  function qAccMeaning() {
    const it = R.pick([['♯', 'sharp', 'Raises a note by a semitone'], ['♭', 'flat', 'Lowers a note by a semitone'], ['♮', 'natural', 'Cancels a sharp or flat']]);
    return { prompt: `What does a <b>${it[1]}</b> sign (<b>${it[0]}</b>) do?`, options: R.shuffle(['Raises a note by a semitone', 'Lowers a note by a semitone', 'Cancels a sharp or flat', 'Makes a note twice as long']), answer: it[2], cols: 2, explain: `A ${it[1]} <b>${it[2].toLowerCase()}</b>.` };
  }

  /* ---------------- KEYS, SCALES, TRIADS, INTERVALS ---------------- */
  function qKeySig(g) {
    const key = withK(pickKey(g)), clef = clefMix();
    const sameMode = key.mode === 'major' ? KEYS[g].maj.map(t => keyName(t, 'major')) : KEYS[g].min.map(t => keyName(t, 'minor'));
    return {
      prompt: `Which <b>${key.mode}</b> key has this key signature?`,
      visual: stave({ clef, key: key.k, notes: [{ gap: 40 }], minWidth: 160, scale: 1.25 }),
      options: O(keyName(key.t, key.mode), sameMode), answer: keyName(key.t, key.mode), cols: 2,
      hints: [key.k > 0 ? 'Sharps: the <b>major</b> key is one semitone above the last sharp.' : key.k < 0 ? 'Flats: the <b>major</b> key is the second-to-last flat (F major has one flat, B♭).' : 'No sharps or flats: C major or A minor.',
        ...(key.mode === 'minor' ? ['Find the major key first, then go down three semitones to its <b>relative minor</b>.'] : [])],
      explain: `${key.k === 0 ? 'No sharps or flats' : Math.abs(key.k) + (key.k > 0 ? ' sharp' : ' flat') + (Math.abs(key.k) > 1 ? 's' : '')} – <b>${keyName(key.t, key.mode)}</b>.`
    };
  }
  function qRelative(g) {
    const toMinor = R.chance(0.5);
    const pairs = KEYS[g].min.map(m => [Object.keys(MAJK).find(M => MAJK[M] === MINK[m]), m]);
    const [M, m] = R.pick(pairs);
    if (toMinor) return { prompt: `What is the <b>relative minor</b> of <b>${keyName(M, 'major')}</b>?`, options: O(keyName(m, 'minor'), KEYS[3].min.map(t => keyName(t, 'minor'))), answer: keyName(m, 'minor'), cols: 2, hints: ['The relative minor starts on the <b>6th note</b> of the major scale (three semitones below the tonic). They share a key signature.'], explain: `${keyName(M, 'major')} and <b>${keyName(m, 'minor')}</b> share the same key signature.` };
    return { prompt: `What is the <b>relative major</b> of <b>${keyName(m, 'minor')}</b>?`, options: O(keyName(M, 'major'), KEYS[3].maj.map(t => keyName(t, 'major'))), answer: keyName(M, 'major'), cols: 2, hints: ['The relative major starts <b>three semitones above</b> the minor tonic. They share a key signature.'], explain: `<b>${keyName(M, 'major')}</b> and ${keyName(m, 'minor')} share the same key signature.` };
  }
  const scaleOf = (key, clef, type) => spell(key.t, octFor(key.t, clef), SCALES[key.mode === 'major' ? 'major' : (type || 'natural')]);
  function qTriad(g) {
    const key = withK(pickKey(g)), clef = clefMix(), s = scaleOf(key, clef, 'harmonic');
    const ch = [s[0], s[2], s[4]];
    return {
      prompt: 'This is a <b>tonic triad</b>. Which key is it in?',
      visual: stave({ clef, key: key.k, notes: [{ p: ch[0], chord: ch, d: 4 }, { fin: 1 }], minWidth: 160, scale: 1.25 }),
      options: O(keyName(key.t, key.mode), allKeyNames(g)), answer: keyName(key.t, key.mode), cols: 2,
      hints: ['A tonic triad is the <b>1st, 3rd and 5th</b> notes of the scale. The <b>bottom note</b> is the key note (tonic). Check the key signature too.'],
      explain: `The bottom note is ${nice(ch[0])}, so this is the tonic triad of <b>${keyName(key.t, key.mode)}</b>.`
    };
  }
  function qDegree(g) {
    const key = withK(pickKey(g)), clef = own(), s = scaleOf(key, clef, 'harmonic');
    const i = R.int(1, 6);
    return {
      prompt: `This is the scale of <b>${keyName(key.t, key.mode)}</b>. Which <b>degree</b> of the scale is the orange note?`,
      visual: stave({ clef, key: key.k, notes: notesIn(s, key.k, 1).map((n, j) => j === i ? Object.assign(n, { col: HILITE }) : n), minWidth: 300, scale: 1 }),
      options: O(ord(i + 1).replace('octave', '8th'), ['2nd', '3rd', '4th', '5th', '6th', '7th']), answer: ord(i + 1), cols: 3,
      hints: ['Count up from the key note (tonic), calling it <b>1</b>.'],
      explain: `${nice(s[i])} is the <b>${ord(i + 1)}</b> degree of ${keyName(key.t, key.mode)}.`
    };
  }
  function qWhichAcc(g) {
    const key = withK({ t: R.pick(KEYS[g].maj.filter(t => t !== 'C')), mode: 'major' });
    const list = (key.k > 0 ? SH.slice(0, key.k) : FL.slice(0, -key.k)).split('').map(L => nice(L + (key.k > 0 ? '#' : 'b')));
    const ans = list.join(' and ').replace(/ and (?=.* and )/g, ', ');
    const wrong = ['F♯', 'C♯', 'B♭', 'E♭', 'F♯ and C♯', 'B♭ and E♭', 'C♯', 'G♯', 'A♭'].filter(x => x !== ans);
    return {
      prompt: `Which note${Math.abs(key.k) > 1 ? 's' : ''} need${Math.abs(key.k) > 1 ? '' : 's'} a sharp or flat in the scale of <b>${keyName(key.t, 'major')}</b>?`,
      options: O(ans, wrong), answer: ans, cols: 2,
      hints: ['Major scales follow the pattern <b>tone, tone, semitone, tone, tone, tone, semitone</b>.'],
      explain: `${keyName(key.t, 'major')} has <b>${ans}</b>.`
    };
  }
  const QUAL = { 1: { 0: 'perfect' }, 2: { 1: 'minor', 2: 'major' }, 3: { 3: 'minor', 4: 'major' }, 4: { 5: 'perfect', 6: 'augmented' }, 5: { 7: 'perfect', 6: 'diminished' }, 6: { 8: 'minor', 9: 'major' }, 7: { 10: 'minor', 11: 'major' }, 8: { 12: 'perfect' } };
  function intervalName(lo, hi, withType) {
    const num = (LET.indexOf(hi[0]) + 7 * +hi.slice(-1)) - (LET.indexOf(lo[0]) + 7 * +lo.slice(-1)) + 1;
    const q = QUAL[num] && QUAL[num][midiOf(hi) - midiOf(lo)];
    return withType ? (num === 8 ? 'perfect octave' : `${q} ${ord(num)}`) : ord(num);
  }
  function qInterval(g, withType) {
    const key = withK(pickKey(g)), clef = clefMix(), s = scaleOf(key, clef, key.mode === 'minor' && g >= 3 ? R.pick(['harmonic', 'melodic']) : 'harmonic');
    const i = R.int(1, 7);
    const ans = intervalName(s[0], s[i], withType);
    const pool = withType ? ['major 2nd', 'minor 2nd', 'major 3rd', 'minor 3rd', 'perfect 4th', 'perfect 5th', 'major 6th', 'minor 6th', 'major 7th', 'minor 7th', 'perfect octave']
      .filter(x => x !== ans).sort((a, b) => Math.abs(parseInt(a.split(' ')[1]) - i - 1) - Math.abs(parseInt(b.split(' ')[1]) - i - 1)).slice(0, 5) : ['2nd', '3rd', '4th', '5th', '6th', '7th', 'octave'];
    return {
      prompt: `What is this <b>interval</b>? <small>(${keyName(key.t, key.mode)}; count both notes)</small>`,
      visual: stave({ clef, key: key.k, notes: notesIn([s[0], s[i]], key.k, 2), minWidth: 170, scale: 1.25 }),
      options: O(ans, pool), answer: ans, cols: 2,
      hints: withType ? ['Count the letter names for the number. Then: if the top note is in the <b>major scale</b> of the bottom note, it is <b>major</b> (2nd, 3rd, 6th, 7th) or <b>perfect</b> (4th, 5th, octave). One semitone smaller than major is <b>minor</b>.'] : ['Count every line and space from the bottom note to the top note, <b>including both</b>.'],
      explain: `From ${nice(s[0])} up to ${nice(s[i])} is a <b>${ans}</b>.`
    };
  }
  const SCALE_TYPES = { 2: ['natural', 'harmonic'], 3: ['natural', 'harmonic', 'melodic'] };
  const TYPE_TXT = { natural: 'Natural minor', harmonic: 'Harmonic minor', melodic: 'Melodic minor' };
  function qScaleType(g) {
    const key = withK({ t: R.pick(KEYS[g].min), mode: 'minor' }), clef = own(), type = R.pick(SCALE_TYPES[g]);
    const up = scaleOf(key, clef, type);
    const down = (type === 'melodic' ? scaleOf(key, clef, 'natural') : up).slice().reverse();
    const ps = g >= 3 ? [...up, '|', ...down.slice(1)] : up;
    return {
      prompt: `This is a scale of <b>${keyName(key.t, 'minor')}</b>. Which kind of minor scale is it?`,
      visual: stave({ clef, key: key.k, notes: notesIn(ps, key.k, 1), minWidth: g >= 3 ? 480 : 300, scale: 0.95 }),
      options: SCALE_TYPES[g].map(t => TYPE_TXT[t]), answer: TYPE_TXT[type], cols: SCALE_TYPES[g].length,
      hints: ['<b>Natural minor</b>: just the key signature, no extra accidentals. <b>Harmonic minor</b>: the <b>7th</b> is raised a semitone, going up and down.' + (g >= 3 ? ' <b>Melodic minor</b>: the <b>6th and 7th</b> are raised going up, then it comes down as the natural minor.' : '')],
      explain: `This is the <b>${TYPE_TXT[type].toLowerCase()}</b> scale of ${keyName(key.t, 'minor')}.`
    };
  }
  function qRaised(g) {
    const key = withK({ t: R.pick(KEYS[g].min), mode: 'minor' }), nat = spell(key.t, 4, SCALES.natural), har = spell(key.t, 4, SCALES.harmonic), mel = spell(key.t, 4, SCALES.melodic);
    if (g >= 3 && R.chance(0.5)) {
      const ans = `${nice(mel[5])} and ${nice(mel[6])}`;
      return { prompt: `In the <b>melodic minor</b> scale of <b>${keyName(key.t, 'minor')}</b> going <b>up</b>, which two notes are raised?`, options: O(ans, [`${nice(nat[5])} and ${nice(nat[6])}`, `${nice(mel[6])} only`, `${nice(mel[2])} and ${nice(mel[6])}`, `${nice(mel[4])} and ${nice(mel[5])}`]), answer: ans, cols: 2, hints: ['Melodic minor going up raises the <b>6th and 7th</b> notes by a semitone.'], explain: `Going up: <b>${ans}</b>. Coming down it uses the natural minor (${nice(nat[6])}, ${nice(nat[5])}).` };
    }
    const ans = nice(har[6]);
    return { prompt: `In the <b>harmonic minor</b> scale of <b>${keyName(key.t, 'minor')}</b>, the 7th note is raised. What is it?`, options: O(ans, [nice(nat[6]), nice(har[5]), nice(har[4]), nice(har[2])]), answer: ans, cols: 2, hints: ['Find the 7th note of the natural minor scale, then raise it by a semitone.'], explain: `The 7th note ${nice(nat[6])} is raised to <b>${ans}</b>.` };
  }
  function qNaturalVsHarmonic() {   // Grade 2: which accidental makes it harmonic?
    const key = withK({ t: R.pick(KEYS[2].min), mode: 'minor' });
    const nat = spell(key.t, 4, SCALES.natural);
    return { prompt: `What is the difference between the <b>natural</b> and <b>harmonic</b> minor scales of <b>${keyName(key.t, 'minor')}</b>?`, options: R.shuffle([`Harmonic raises the 7th note (${nice(nat[6])})`, `Harmonic raises the 6th note (${nice(nat[5])})`, `Harmonic lowers the 3rd note (${nice(nat[2])})`, 'There is no difference']), answer: `Harmonic raises the 7th note (${nice(nat[6])})`, cols: 1, explain: `The harmonic minor raises the 7th note by a semitone.` };
  }
  // Grade 3: transposition at the octave between treble and bass clef
  function qTranspose() {
    const toBass = R.chance(0.5);
    const from = toBass ? R.pick(['E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5']) : R.pick(['G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3']);
    const fromClef = toBass ? 'treble' : 'bass', toClef = toBass ? 'bass' : 'treble';
    const target = from[0] + (+from.slice(-1) + (toBass ? -1 : 1));
    const step = (p, n) => { const i = LET.indexOf(p[0]) + 7 * +p.slice(-1) + n; return LET[((i % 7) + 7) % 7] + Math.floor(i / 7); };
    const cands = [target, step(target, 1), step(target, -1), from].filter((x, i, a) => a.indexOf(x) === i).slice(0, 4);
    return {
      prompt: `Which note is this one <b>an octave ${toBass ? 'lower' : 'higher'}</b>, written in the <b>${toClef} clef</b>?`,
      visual: stave({ clef: fromClef, notes: [{ p: from, d: 4 }], minWidth: 140, scale: 1.3 }),
      ...lettered(cands.map(p => ({ k: p, html: stave({ clef: toClef, notes: [{ p, d: 4 }], minWidth: 90, scale: 0.9 }) })), target), cols: 2,
      hints: [`Name the note first (${from[0]}). Then find the ${from[0]} ${toBass ? 'one octave lower' : 'one octave higher'} – it keeps the same letter name.`],
      explain: `${from[0]} ${toBass ? 'down' : 'up'} an octave is <b>${target[0]}</b>, written in the ${toClef} clef.`
    };
  }

  /* ---------------- TERMS & SIGNS ---------------- */
  const TERMS = {
    1: [['a tempo', 'in time (go back to the original speed)'], ['accelerando (accel.)', 'gradually getting quicker'], ['adagio', 'slow'], ['allegretto', 'fairly quick'], ['allegro', 'quick, lively'],
      ['andante', 'at a walking pace'], ['cantabile', 'in a singing style'], ['crescendo (cresc.)', 'gradually getting louder'], ['da capo (D.C.)', 'repeat from the beginning'], ['decrescendo (decresc.)', 'gradually getting quieter'],
      ['diminuendo (dim.)', 'gradually getting quieter'], ['fine', 'the end'], ['forte (f)', 'loud'], ['fortissimo (ff)', 'very loud'], ['legato', 'smoothly'], ['lento', 'slow'], ['mezzo', 'half, moderately'],
      ['mezzo forte (mf)', 'moderately loud'], ['mezzo piano (mp)', 'moderately quiet'], ['moderato', 'at a moderate speed'], ['molto', 'very, much'], ['piano (p)', 'quiet'], ['pianissimo (pp)', 'very quiet'],
      ['poco', 'a little'], ['rallentando (rall.)', 'gradually getting slower'], ['ritardando (rit.)', 'gradually getting slower'], ['ritenuto (rit.)', 'held back'], ['staccato (stacc.)', 'detached']],
    2: [['a', 'at, to, by, for, in the style of'], ['al, alla', 'to the, in the manner of'], ['allargando', 'broadening (getting slower and usually louder)'], ['andantino', 'slightly faster than andante'], ['assai', 'very'],
      ['con, col', 'with'], ['dal segno (D.S.)', 'repeat from the sign'], ['dolce', 'sweetly, softly'], ['e, ed', 'and'], ['espressivo (espress.)', 'expressive'], ['fortepiano (fp)', 'loud, then immediately quiet'],
      ['giocoso', 'playful, merry'], ['grave', 'very slow, solemn'], ['grazioso', 'gracefully'], ['larghetto', 'rather slow'], ['largo', 'slow, stately'], ['ma', 'but'], ['meno', 'less'], ['mosso, moto', 'movement'],
      ['non', 'not'], ['più', 'more'], ['presto', 'very quick'], ['sempre', 'always'], ['senza', 'without'], ['simile (sim.)', 'in the same way'], ['sostenuto', 'sustained'], ['tenuto', 'held'], ['troppo', 'too much'], ['vivace, vivo', 'lively, quick']],
    3: [['agitato', 'agitated'], ['animato', 'animated, lively'], ['ben', 'well'], ['comodo', 'at a comfortable speed'], ['deciso', 'with determination'], ['delicato', 'delicately'], ['energico', 'energetic'],
      ['forza', 'force'], ['largamente', 'broadly'], ['leggiero', 'lightly'], ['maestoso', 'majestic'], ['marcato', 'emphasised, accented'], ['pesante', 'heavy'], ['prestissimo', 'as fast as possible'], ['risoluto', 'bold, strong'],
      ['ritmico', 'rhythmically'], ['rubato', 'with some freedom of time'], ['scherzando', 'playful, joking'], ['semplice', 'simple, plain'], ['sotto voce', 'in an undertone (very quietly)'], ['subito', 'suddenly'], ['tranquillo', 'calm'], ['triste', 'sad']]
  };
  const SIGNS1 = [
    () => ({ vis: N.symbol('pause', 1.2), a: 'Pause – hold the note longer', name: 'pause' }),
    () => ({ vis: N.symbol('stacc', 1.2), a: 'Staccato – short and detached', name: 'staccato' }),
    () => ({ vis: N.symbol('repeat', 1.2), a: 'Repeat sign – play the music again', name: 'repeat' }),
    () => ({ vis: N.symbol('cresc', 1.2), a: 'Crescendo – gradually getting louder', name: 'crescendo' }),
    () => ({ vis: N.symbol('dim', 1.2), a: 'Diminuendo – gradually getting quieter', name: 'diminuendo' }),
    () => ({ vis: stave({ clef: 'treble', notes: [{ p: 'G4', d: 1, accent: 1 }, { p: 'A4', d: 1, accent: 1 }], minWidth: 140 }), a: 'Accent – play the note with emphasis', name: 'accent' }),
    () => ({ vis: stave({ clef: 'treble', notes: [{ p: 'A4', d: 2, tie: true }, { p: 'A4', d: 1 }], minWidth: 140 }), a: 'Tie – hold for both notes', name: 'tie' }),
    () => ({ vis: `<div class="mm-mark">♩ = 72</div>`, a: 'Metronome mark – 72 crotchet beats a minute', name: 'metronome mark' })
  ];
  const SIGN_ANSWERS = SIGNS1.map(f => f().a);
  function qTerm(g) {
    if (g === 1 && R.chance(0.3)) {
      const s = R.pick(SIGNS1)();
      return { prompt: 'What does this sign mean?', visual: s.vis, options: O(s.a, SIGN_ANSWERS), answer: s.a, cols: 1, explain: `This is a <b>${s.name}</b>.` };
    }
    const list = R.chance(0.25) && g > 1 ? TERMS[R.int(1, g - 1)] : TERMS[g];
    const [t, m] = R.pick(list);
    if (R.chance(0.6)) return { prompt: `What does <i><b>${t}</b></i> mean?`, options: O(m, list.map(x => x[1])), answer: m, cols: 1, explain: `<i>${t}</i> means <b>${m}</b>.` };
    const pool = list.filter(x => x[1] !== m).map(x => x[0]);
    return { prompt: `Which term means <b>${m}</b>?`, options: O(t, pool), answer: t, cols: 2, explain: `<b><i>${t}</i></b> means ${m}.` };
  }

  /* ---------------- MUSIC IN CONTEXT ---------------- */
  // a short made-up melody, then one question about it (key, a note name, an interval, a dynamic, major or minor)
  function qContext(g) {
    const key = withK(pickKey(g)), clef = own();
    const time = R.pick(g >= 3 ? ['2/4', '3/4', '4/4', '6/8'] : ['2/4', '3/4', '4/4']);
    const sc = scaleOf(key, clef, 'harmonic');
    const T = TIMES[time], bars = [];
    for (let b = 0; b < 4; b++) bars.push(b === 3 ? [T.t] : R.pick(T.pats.filter(p => p.length > 1)));
    let deg = R.pick([0, 2, 4]);
    const ps = [], ds = [];
    bars.forEach((bar, bi) => {
      bar.forEach((d, ni) => {
        if (bi === 3) deg = R.pick([0, 7]);
        else if (ps.length) deg = Math.max(0, Math.min(7, deg + R.pick([-2, -1, -1, 1, 1, 2, 0])));
        ps.push(sc[deg]); ds.push(d);
      });
      if (bi < 3) { ps.push('|'); ds.push(null); }
    });
    const dyn = R.pick(['p', 'mp', 'mf', 'f']);
    let notes = notesIn(ps, key.k).map((n, i) => n.bar ? n : Object.assign(n, { d: ds[i] }));
    notes[0].dyn = dyn;
    notes.push({ fin: 1 });
    const idx = notes.map((n, i) => n.p ? i : -1).filter(i => i >= 0);
    const types = ['key', 'name', 'interval', 'dyn'].concat(g >= 2 ? ['mode'] : []);
    const type = R.pick(types);
    const DYN = { p: 'quiet', mp: 'moderately quiet', mf: 'moderately loud', f: 'loud' };
    let q;
    if (type === 'key') q = { prompt: 'Which <b>key</b> is this melody in?', options: O(keyName(key.t, key.mode), allKeyNames(g)), answer: keyName(key.t, key.mode), cols: 2, hints: ['Look at the key signature, then at the last note – melodies usually end on the key note.' + (g >= 2 ? ' A raised 7th note (an extra sharp or natural) means a minor key.' : '')] };
    else if (type === 'name') { const i = R.pick(idx); notes[i].col = HILITE; const nm = nice(notes[i].p); q = { prompt: 'What is the name of the <b>orange</b> note?', options: O(nm, ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'F♯', 'B♭', 'C♯', 'E♭', 'G♯'].concat(nm)), answer: nm, cols: 4, hints: ['Remember to check the <b>key signature</b> – it changes some notes for the whole piece.'] }; }
    else if (type === 'interval') {
      let a = R.int(0, idx.length - 2), b = a + 1;
      while (b < idx.length - 1 && notes[idx[b]].p === notes[idx[a]].p) b++;
      const lo = [notes[idx[a]].p, notes[idx[b]].p].sort((x, y) => midiOf(x) - midiOf(y));
      notes[idx[a]].col = HILITE; notes[idx[b]].col = HILITE;
      const ans = lo[0] === lo[1] ? 'unison' : intervalName(lo[0], lo[1], false);
      q = { prompt: 'What is the <b>interval</b> between the two <b>orange</b> notes? <small>(number only)</small>', options: O(ans, ['unison', '2nd', '3rd', '4th', '5th', '6th', '7th', 'octave']), answer: ans, cols: 4, hints: ['Count the letter names from the lower note to the higher one, including both.'] };
    }
    else if (type === 'dyn') q = { prompt: `What does the <b><i>${dyn}</i></b> at the start mean?`, options: O(DYN[dyn], Object.values(DYN).concat(['very loud', 'very quiet'])), answer: DYN[dyn], cols: 2 };
    else q = { prompt: 'Is this melody in a <b>major</b> or a <b>minor</b> key?', options: ['Major', 'Minor'], answer: key.mode === 'major' ? 'Major' : 'Minor', cols: 2, hints: ['In a minor key the 7th note is usually raised with an accidental (a sharp or a natural).'] };
    q.visual = stave({ clef, key: key.k, time: time.split('/').map(Number), beatLen: beatLenOf(time), notes, minWidth: 460, scale: 0.95 });
    q.explain = q.explain || `The answer is <b>${q.answer}</b>.`;
    return q;
  }

  /* ---------------- the trails ---------------- */
  const mix = list => () => R.pick(list)();
  const G1R = [() => qValueName(1), () => qBeats(1), () => qEquiv(1), qTie, () => qWhichTime(1), () => qTimeMeaning(1)];
  const G1P = [() => qNoteName(1), () => qNoteName(1), qMiddleC, qAccMeaning];
  const G1K = [() => qKeySig(1), () => qTriad(1), () => qDegree(1), () => qWhichAcc(1), () => qInterval(1, false)];
  const G2R = [() => qWhichTime(2, ['2/2', '3/2', '4/2', '3/8']), () => qWhichTime(2), () => qTimeMeaning(2), qTriplet, () => qBeats(2)];
  const G2K = [() => qNoteName(2), () => qKeySig(2), () => qKeySig(2), () => qRelative(2), () => qTriad(2), () => qScaleType(2), () => qRaised(2), qNaturalVsHarmonic, () => qInterval(2, false), () => qDegree(2)];
  const G3R = [() => qWhichTime(3, ['6/8', '9/8', '12/8']), () => qWhichTime(3), () => qTimeMeaning(3), () => qValueName(3), () => qEquiv(3)];
  const G3K = [() => qKeySig(3), () => qKeySig(3), () => qRelative(3), () => qTriad(3), () => qScaleType(3), () => qRaised(3)];
  const G3I = [() => qInterval(3, true), () => qInterval(3, true), qTranspose, () => qNoteName(3)];
  const T = (id, g, title, e, gearName, desc, syl, gen) => ({ id, title, kind: 'theory', abrsm: g, gear: { e, n: gearName }, desc, sqa: `ABRSM Grade ${g} theory: ${syl}`, gen });
  const TRAILS = {
    1: [T('ab1-rhythm', 1, 'ABRSM Grade 1: Rhythm', '📏', 'Grade 1 rhythm ruler', 'Note and rest values, ties, dots and 2/4, 3/4, 4/4 time.', 'note and rest values from semibreve to semiquaver, ties, dots, simple time signatures', mix(G1R)),
      T('ab1-pitch', 1, 'ABRSM Grade 1: Pitch', '🔍', 'Grade 1 magnifying glass', 'Notes in treble and bass clef, middle C, sharps, flats and naturals.', 'treble and bass clef, middle C, sharps, flats and naturals', mix(G1P))],
    2: [T('ab1-keys', 1, 'ABRSM Grade 1: Keys & scales', '🗝️', 'Grade 1 key ring', 'C, G, D and F major: key signatures, tonic triads, scale degrees and intervals.', 'C, G, D, F major scales and key signatures, tonic triads, degrees, intervals above the tonic (number)', mix(G1K)),
      T('ab1-terms', 1, 'ABRSM Grade 1: Terms & signs', '📖', 'Grade 1 phrase book', 'The Italian terms and signs for Grade 1.', 'Grade 1 terms and signs', () => qTerm(1)),
      T('ab1-test', 1, 'ABRSM Grade 1: Practice test', '📝', 'Grade 1 certificate', 'A mix of everything, plus questions about a short melody.', 'mixed questions and music in context', mix([...G1R, ...G1P, ...G1K, () => qTerm(1), () => qContext(1), () => qContext(1), () => qContext(1)]))],
    3: [T('ab2-rhythm', 2, 'ABRSM Grade 2: Rhythm', '⏳', 'Grade 2 hourglass', '2/2, 3/2, 4/2 and 3/8 time, and triplets.', '2/2, 3/2, 4/2, 3/8, triplets', mix(G2R)),
      T('ab2-keys', 2, 'ABRSM Grade 2: Keys & scales', '🗺️', 'Grade 2 route map', 'Two ledger lines, B♭ and E♭ major, A, E and D minor – natural and harmonic.', 'ledger lines, B♭ and E♭ major, A, E, D minor (natural and harmonic), relative keys, tonic triads, intervals', mix(G2K)),
      T('ab2-terms', 2, 'ABRSM Grade 2: Terms & signs', '📚', 'Grade 2 phrase book', 'The Italian terms for Grade 2.', 'Grade 2 terms', () => qTerm(2)),
      T('ab2-test', 2, 'ABRSM Grade 2: Practice test', '🏅', 'Grade 2 certificate', 'A mix of everything, plus questions about a short melody.', 'mixed questions and music in context', mix([...G2R, ...G2K, () => qTerm(2), () => qContext(2), () => qContext(2), () => qContext(2)]))],
    4: [T('ab3-rhythm', 3, 'ABRSM Grade 3: Rhythm', '🕰️', 'Grade 3 pocket watch', '6/8, 9/8 and 12/8 time, and demisemiquavers.', 'compound time 6/8, 9/8, 12/8; demisemiquavers', mix(G3R)),
      T('ab3-keys', 3, 'ABRSM Grade 3: Keys & scales', '🧭', 'Grade 3 brass compass', 'Keys up to 4 sharps or flats – natural, harmonic and melodic minor.', 'major and minor keys up to 4 sharps or flats; natural, harmonic and melodic minor; tonic triads', mix(G3K)),
      T('ab3-intervals', 3, 'ABRSM Grade 3: Intervals & transposing', '🔁', 'Grade 3 relay baton', 'Major, minor and perfect intervals, and moving notes between treble and bass clef.', 'intervals (number and type); transposition at the octave between treble and bass clef', mix(G3I)),
      T('ab3-terms', 3, 'ABRSM Grade 3: Terms & signs', '📜', 'Grade 3 scroll', 'The Italian terms for Grade 3.', 'Grade 3 terms', () => qTerm(3)),
      T('ab3-test', 3, 'ABRSM Grade 3: Practice test', '🏆', 'Grade 3 certificate', 'A mix of everything, plus questions about a short melody.', 'mixed questions and music in context', mix([...G3R, ...G3K, ...G3I, () => qTerm(3), () => qContext(3), () => qContext(3), () => qContext(3)]))]
  };
  // add them to each level's side trails
  Content.LEVELS.forEach(L => (TRAILS[L.n] || []).forEach(s => { s.level = L.n; s.index = L.extras.length; s.extra = true; L.extras.push(s); }));
  return { TRAILS, kit: { spell, accFor, notesIn, midiOf, nice, SCALES, MAJK, MINK, KEYS, octFor, intervalName, TERMS }, _test: { qValueName, qBeats, qEquiv, qTie, qWhichTime, qTimeMeaning, qTriplet, qNoteName, qMiddleC, qAccMeaning, qKeySig, qRelative, qTriad, qDegree, qWhichAcc, qInterval, qScaleType, qRaised, qNaturalVsHarmonic, qTranspose, qTerm, qContext, spell, accFor, intervalName } };
})();
