/* =====================================================================
   Musical Mountain Climb — fingering pop-ups (inline SVG, no images)
   Pitches are WRITTEN pitch, as the pupil sees them in their own book
   (trumpet, clarinet and horn read transposed; trombone and tuba read
   concert pitch in bass clef). Only standard beginner fingerings are given.
   To correct a fingering, change the tables below.
   ===================================================================== */
const Fingering = (() => {
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = p => { const m = /^([A-G])(#|b)?(-?\d)$/.exec(p); return m ? 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null; };
  const table = (from, list) => { const t = {}; list.forEach((v, i) => { if (v !== null) t[midi(from) + i] = v; }); return t; };

  /* ---- valve brass: '0' = open, '12' = valves 1 and 2 ---- */
  // Trumpet (B♭), written F♯3 – C6
  const TRUMPET = table('F#3', ['123', '13', '23', '12', '1', '2',            // F♯3 G3 G♯3 A3 B♭3 B3
    '0', '123', '13', '23', '12', '1', '2', '0', '23', '12', '1', '2',         // C4 … B4
    '0', '12', '1', '2', '0', '1', '2', '0', '23', '12', '1', '2', '0']);      // C5 … C6
  // Horn in F (single horn, or the F side of a double horn), written F♯3 – C5
  const HORN = table('F#3', ['2', '0', '23', '12', '1', '2',                   // F♯3 G3 G♯3 A3 B♭3 B3
    '0', '12', '1', '2', '0', '1', '2', '0', '23', '12', '1', '2', '0']);      // C4 … C5
  // B♭ side of a double horn (thumb valve pressed), still reading horn in F. Its open notes are written C4, F4, A4, C5.
  const HORN_BB = table('F#3', ['123', '13', '23', '12', '1', '2',             // F♯3 G3 G♯3 A3 B♭3 B3
    '0', '23', '12', '1', '2', '0', '12', '1', '2', '0', '1', '2', '0']);       // C4 … C5
  // Tubas read concert pitch. Their fingerings follow the trumpet's, a set distance away:
  // B♭ (BB♭) tuba concert X = trumpet written X + 2 octaves and a tone; E♭ (EE♭) tuba concert X = trumpet written X + 21 semitones.
  const tuba = shift => m => TRUMPET[m + shift];

  /* ---- trombone slide positions, concert pitch E2 – F4 ---- */
  const TROMBONE = table('E2', [7, 6, 5, 4, 3, 2, 1,                           // E2 F2 F♯2 G2 A♭2 A2 B♭2
    7, 6, 5, 4, 3, 2, 1, 5, 4, 3, 2, 1, 4,                                     // B2 C3 C♯3 D3 E♭3 E3 F3 F♯3 G3 A♭3 A3 B♭3 B3
    3, 2, 1, 3, 2, 1]);                                                        // C4 C♯4 D4 E♭4 E4 F4

  /* ---- woodwind: the keys and holes pressed down ---- */
  // Flute: T = left thumb, L1–L3 / R1–R3 fingers, Gs = left little finger (G♯ key), Eb = right little finger (E♭ key)
  const FLUTE = table('D4', [
    'T L1 L2 L3 R1 R2 R3', 'T L1 L2 L3 R1 R2 R3 Eb', 'T L1 L2 L3 R1 R2 Eb', 'T L1 L2 L3 R1 Eb', 'T L1 L2 L3 R3 Eb',   // D4 E♭4 E4 F4 F♯4
    'T L1 L2 L3 Eb', 'T L1 L2 L3 Gs Eb', 'T L1 L2 Eb', null, 'T L1 Eb', 'L1 Eb', null,                                // G4 G♯4 A4 (B♭4) B4 C5 (C♯5)
    'T L2 L3 R1 R2 R3', 'T L2 L3 R1 R2 R3 Eb', 'T L1 L2 L3 R1 R2 Eb', 'T L1 L2 L3 R1 Eb', 'T L1 L2 L3 R3 Eb', 'T L1 L2 L3 Eb']); // D5 … G5
  // Saxophone (alto and tenor finger the same): Oct = octave key (left thumb)
  const SAX = table('D4', [
    'L1 L2 L3 R1 R2 R3', null, 'L1 L2 L3 R1 R2', 'L1 L2 L3 R1', 'L1 L2 L3 R2', 'L1 L2 L3', null, 'L1 L2', null, 'L1', 'L2', null,   // D4 … C♯5
    'Oct L1 L2 L3 R1 R2 R3', null, 'Oct L1 L2 L3 R1 R2', 'Oct L1 L2 L3 R1', 'Oct L1 L2 L3 R2', 'Oct L1 L2 L3', null, 'Oct L1 L2', null, 'Oct L1', 'Oct L2']); // D5 … C6
  // Clarinet: T = thumb hole, Reg = register key, A = A key, Gs = G♯ key
  const CLARINET = table('G3', [
    'T L1 L2 L3 R1 R2 R3', null, 'T L1 L2 L3 R1 R2', null, 'T L1 L2 L3 R1',   // G3 (G♯3) A3 (B♭3) B3
    'T L1 L2 L3', null, 'T L1 L2', null, 'T L1', 'T', 'L1', '', 'Gs', 'A', 'Reg A']);   // C4 (C♯4) D4 (E♭4) E4 F4 F♯4 G4 G♯4 A4 B♭4

  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  const nameOf = p => p.replace(/-?\d+$/, '').replace('b', '♭').replace('#', '♯');

  /* ---- which instruments each book family can show ---- */
  const INST = {
    flute: { name: 'Flute', get: m => FLUTE[m], draw: (f) => wood(f, 'flute') },
    sax: { name: 'Saxophone', get: m => SAX[m], draw: (f) => wood(f, 'sax') },
    clarinet: { name: 'Clarinet', get: m => CLARINET[m], draw: (f) => wood(f, 'clarinet') },
    trumpet: { name: 'Trumpet', get: m => TRUMPET[m], draw: valves },
    horn: { name: 'F horn', get: m => HORN[m], draw: valves },
    hornBb: { name: 'B♭ horn (thumb)', get: m => HORN_BB[m], draw: f => valves(f, true) },
    trombone: { name: 'Trombone', get: m => TROMBONE[m], draw: slide },
    tubaEb: { name: 'E♭ tuba', get: tuba(21), draw: valves },
    tubaBb: { name: 'B♭ tuba', get: tuba(26), draw: valves },
    tuned: { name: 'Glockenspiel / xylophone', get: m => (m >= 60 && m <= 84 ? m : undefined), draw: bars }
  };
  const FAMILY = { woodwind: ['flute', 'sax'], brass: ['trumpet'], clarinet: ['clarinet'], horn: ['horn', 'hornBb'], low: ['trombone', 'tubaEb', 'tubaBb'], tuned: ['tuned'] };
  const MY = { 'my-flute': 'flute', 'my-sax': 'sax', 'my-clarinet': 'clarinet', 'my-trumpet': 'trumpet', 'my-horn': 'horn', 'my-trombone': 'trombone', 'my-tuba': 'tubaEb', 'my-tuned': 'tuned' };

  /* ---------------- the diagrams ---------------- */
  const DARK = '#1f2a44', LIGHT = '#fff', LINE = '#1f2a44';
  const dot = (x, y, r, on, lab) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${on ? DARK : LIGHT}" stroke="${LINE}" stroke-width="2"/>` +
    (lab ? `<text x="${x}" y="${y + 4}" font-size="${r > 10 ? 13 : 10}" font-weight="700" text-anchor="middle" fill="${on ? LIGHT : DARK}">${lab}</text>` : '');
  const key = (x, y, w, h, on, lab) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" fill="${on ? DARK : LIGHT}" stroke="${LINE}" stroke-width="2"/>` +
    (lab ? `<text x="${x}" y="${y + 3.5}" font-size="9" font-weight="700" text-anchor="middle" fill="${on ? LIGHT : DARK}">${lab}</text>` : '');
  const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">${body}</svg>`;

  function valves(f, thumb) {
    const on = n => f.includes(String(n)), x0 = thumb ? 62 : 30;
    const pic = (thumb ? dot(22, 28, 14, true, 'T') + `<text x="22" y="54" font-size="9" text-anchor="middle" fill="${DARK}">thumb</text>` : '') +
      [1, 2, 3].map(n => dot(x0 + (n - 1) * 45, 28, 18, on(n), n)).join('');
    const v = f === '0' ? '' : 'valve' + (f.length > 1 ? 's ' : ' ') + f.split('').join(' + ');
    return { pic: svg(thumb ? 182 : 150, 58, pic),
      words: thumb ? 'Press the thumb valve' + (v ? ' + ' + v : ' only') : v ? 'Press ' + v : 'Open – no valves' };
  }
  function slide(pos) {
    let s = `<line x1="14" y1="30" x2="196" y2="30" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>`;
    for (let k = 1; k <= 7; k++) {
      const x = 14 + (k - 1) * 30.3;
      s += `<line x1="${x}" y1="22" x2="${x}" y2="38" stroke="${LINE}" stroke-width="2"/>` + dot(x, 30, k === pos ? 12 : 0.1, k === pos, k === pos ? k : '') +
        (k === pos ? '' : `<text x="${x}" y="54" font-size="11" text-anchor="middle" fill="${DARK}">${k}</text>`);
    }
    return { pic: svg(210, 60, s + `<text x="14" y="12" font-size="10" fill="${DARK}">near you</text><text x="196" y="12" font-size="10" text-anchor="end" fill="${DARK}">far out</text>`),
      words: `Slide position ${pos}` };
  }
  // woodwind: a column of holes, left hand at the top; little side keys drawn as small ovals
  function wood(f, kind) {
    const on = k => f.split(' ').includes(k);
    let s = '';
    const col = 70, ys = { L1: 40, L2: 70, L3: 100, R1: 146, R2: 176, R3: 206 };
    s += `<rect x="${col - 13}" y="26" width="26" height="210" rx="13" fill="#f1f3f5" stroke="${LINE}" stroke-width="1.5"/>`;
    Object.entries(ys).forEach(([k, y]) => { s += dot(col, y, 11, on(k), k.slice(1)); });
    s += `<text x="${col + 32}" y="74" font-size="11" fill="${DARK}">left</text><text x="${col + 32}" y="180" font-size="11" fill="${DARK}">right</text>`;
    s += `<line x1="${col - 16}" y1="123" x2="${col + 16}" y2="123" stroke="${LINE}" stroke-dasharray="3 3"/>`;
    if (kind === 'flute') {
      s += key(col - 38, 40, 22, 14, on('T'), 'T') + `<text x="${col - 38}" y="62" font-size="9" text-anchor="middle" fill="${DARK}">thumb</text>`;
      s += key(col + 26, 108, 18, 12, on('Gs'), 'G♯') + key(col + 26, 216, 18, 12, on('Eb'), 'E♭');
      s += `<text x="${col + 38}" y="220" font-size="9" fill="${DARK}">little</text><text x="${col + 38}" y="231" font-size="9" fill="${DARK}">finger</text>`;
    } else if (kind === 'clarinet') {
      s += key(col - 38, 46, 22, 22, on('T'), 'T') + key(col - 38, 22, 22, 12, on('Reg'), 'Reg') + `<text x="${col - 38}" y="70" font-size="9" text-anchor="middle" fill="${DARK}">thumb</text>`;
      s += key(col, 13, 22, 12, on('A'), 'A') + key(col + 26, 22, 20, 12, on('Gs'), 'G♯');
    } else {   // saxophone
      s += key(col - 38, 40, 22, 14, on('Oct'), '8ve') + `<text x="${col - 38}" y="62" font-size="9" text-anchor="middle" fill="${DARK}">thumb</text>`;
    }
    const n = f.split(' ').filter(Boolean);
    const say = { T: 'thumb', Reg: 'register key', A: 'A key', Gs: 'G♯ key', Eb: 'E♭ key (little finger)', Oct: 'octave key' };
    const fingers = h => n.filter(k => k[0] === h && /\d/.test(k[1])).map(k => k[1]).join(', ');
    const parts = [];
    if (n.includes('T')) parts.push('thumb'); if (n.includes('Oct')) parts.push('octave key');
    if (fingers('L')) parts.push('left ' + fingers('L')); if (fingers('R')) parts.push('right ' + fingers('R'));
    ['Gs', 'A', 'Reg', 'Eb'].forEach(k => { if (n.includes(k)) parts.push(say[k]); });
    return { pic: svg(160, 240, s), words: parts.length ? 'Press: ' + parts.join(' · ') : 'Open – no fingers down' };
  }
  // tuned percussion: the white bars C4–C6 with the black (sharp/flat) bars above, the note highlighted
  function bars(m) {
    let s = '', x = 6;
    const W = 13, white = [0, 2, 4, 5, 7, 9, 11];
    const pos = {};
    for (let n = 60; n <= 84; n++) if (white.includes(n % 12)) { pos[n] = x; x += W + 2; }
    Object.entries(pos).forEach(([n, px]) => { const hit = +n === m, h = 64 - (+n - 60) * 0.9; s += `<rect x="${px}" y="${30}" width="${W}" height="${h}" rx="2" fill="${hit ? '#fab005' : LIGHT}" stroke="${LINE}" stroke-width="1.3"/>`; });
    for (let n = 61; n <= 83; n++) if (!white.includes(n % 12)) { const px = pos[n - 1] + W / 2 + 1, hit = n === m, h = 44 - (n - 60) * 0.7; s += `<rect x="${px}" y="${2}" width="${W - 1}" height="${h * 0.55}" rx="2" fill="${hit ? '#fab005' : DARK}" stroke="${LINE}" stroke-width="1.2"/>`; }
    return { pic: svg(x + 4, 100, s), words: 'Find the bar in yellow' + (white.includes(m % 12) ? '' : ' – it is in the top row') };
  }

  /* ---------------- the pop-up ---------------- */
  let pinned = false, pop = null, cur = null, A = null, fam = null;
  const pick = () => {
    const opts = FAMILY[fam] || [];
    const saved = ((A && A.S.fingerPick) || {})[fam], mine = A && MY[A.S.myInst];
    return opts.includes(saved) ? saved : opts.includes(mine) ? mine : opts[0];
  };
  function html(p) {
    const id = pick(), I = INST[id], m = midi(p), f = I && I.get(m);
    const opts = FAMILY[fam] || [];
    const chips = opts.length > 1 ? `<div class="fp-chips">${opts.map(o => `<button type="button" data-fp="${o}" class="${o === id ? 'on' : ''}">${INST[o].name}</button>`).join('')}</div>` : '';
    if (f === undefined || f === null) return `${chips}<b class="fp-note">${nameOf(p)}</b><p class="fp-words">Ask your teacher about this note.</p>`;
    const d = I.draw(f);
    return `${chips}<div class="fp-head"><b class="fp-note">${nameOf(p)}</b> <span>${I.name}</span></div><div class="fp-pic">${d.pic}</div><p class="fp-words">${d.words}</p>${pinned ? '<button type="button" class="fp-close" aria-label="Close">×</button>' : ''}`;
  }
  function show(el, pin) {
    if (!pop) { pop = document.createElement('div'); pop.id = 'fing-pop'; pop.setAttribute('role', 'dialog'); document.body.appendChild(pop);
      pop.addEventListener('click', ev => {
        const c = ev.target.closest('[data-fp]');
        if (c) { A.S.fingerPick = Object.assign({}, A.S.fingerPick, { [fam]: c.dataset.fp }); A.save(); pop.innerHTML = html(cur.dataset.p); place(cur); }
        else if (ev.target.closest('.fp-close')) hide(true);
        ev.stopPropagation();
      }); }
    cur = el; pinned = pin; pop.innerHTML = html(el.dataset.p); pop.hidden = false; place(el);
    document.querySelectorAll('.fh.fh-on').forEach(x => x.classList.remove('fh-on')); el.classList.add('fh-on');
  }
  function place(el) {
    const r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    let x = r.left + r.width / 2 - pw / 2, y = r.top - ph - 10;
    if (y < 8) y = r.bottom + 10;
    x = Math.max(8, Math.min(window.innerWidth - pw - 8, x));
    pop.style.left = (x + window.scrollX) + 'px'; pop.style.top = (y + window.scrollY) + 'px';
  }
  function hide(force) {
    if (!pop || (pinned && !force)) return;
    pop.hidden = true; pinned = false; if (cur) cur.classList.remove('fh-on'); cur = null;
  }
  let bound = false;
  // Turn the pop-ups on for the notes inside `root` (a book page). family = the book's family key (brass, woodwind …).
  function bind(root, family, api) {
    A = api; fam = family; hide(true);
    if (bound) return; bound = true;
    document.addEventListener('pointerover', ev => { if (ev.pointerType !== 'mouse' || pinned) return; const n = ev.target.closest('.fh'); if (n) show(n, false); });
    document.addEventListener('pointerout', ev => { if (ev.pointerType !== 'mouse' || pinned) return; const n = ev.target.closest('.fh'); if (n && !n.contains(ev.relatedTarget)) hide(); });
    document.addEventListener('click', ev => {
      const n = ev.target.closest('.fh');
      if (n) { if (pinned && cur === n) hide(true); else show(n, true); return; }
      if (pop && !pop.contains(ev.target)) hide(true);
    });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape') hide(true); });
    window.addEventListener('hashchange', () => hide(true));
  }
  const has = family => !!FAMILY[family];
  return { bind, hide, has, midi, INST, FAMILY, _names: NAMES };
})();
