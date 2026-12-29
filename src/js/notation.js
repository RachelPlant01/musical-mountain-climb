/* =====================================================================
   Musical Mountain Climb — notation drawing (inline SVG, no images)
   Pitches are written like "C4", "F#4", "Bb3" (C4 = middle C).
   Durations are in crotchet beats: 4 semibreve, 3 dotted minim, 2 minim,
   1.5 dotted crotchet, 1 crotchet, .75 dotted quaver, .5 quaver, .25 semiquaver.
   ===================================================================== */
const Notation = (() => {
  const LI = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const LETTERS = 'CDEFGAB';
  const BOTTOM = { treble: 30, bass: 18 };   // diatonic index of the bottom line (E4 / G2)
  const LINE_Y = [40, 50, 60, 70, 80];       // staff lines, top to bottom
  const MID_Y = 60;
  const INK = 'currentColor';

  function parse(p) {
    const m = /^([A-G])(#|b|n)?(-?\d)$/.exec(p);
    if (!m) throw new Error('Bad pitch ' + p);
    return { L: m[1], acc: m[2] || '', oct: +m[3] };
  }
  const diat = p => { const q = parse(p); return q.oct * 7 + LI[q.L]; };
  const midi = p => { const q = parse(p); return 12 * (q.oct + 1) + SEMI[q.L] + (q.acc === '#' ? 1 : q.acc === 'b' ? -1 : 0); };
  const fromDiat = i => LETTERS[((i % 7) + 7) % 7] + Math.floor(i / 7);
  const letter = p => parse(p).L;

  function yOf(idx, clef) { return 80 - (idx - BOTTOM[clef]) * 5; }

  /* ---------- small glyph helpers ---------- */
  // Note heads. Hollow heads (minims, semibreves) have a thin outline and a big white hole,
  // so they still look hollow when the music is drawn small on a phone. Sizes are in HEADS.
  const HEADS = { minim: { rx: 7.2, ry: 5.4, hx: 6.0, hy: 4.2, tilt: -15, hole: -15 }, semibreve: { rx: 8.6, ry: 5.8, hx: 6.0, hy: 4.1, hole: 25 } };
  // an ellipse as a list of points (rotated), for drawing a head with a see-through hole
  const ring = (x, y, rx, ry, deg) => {
    const r = deg * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r), pts = [];
    for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * Math.PI, ex = rx * Math.cos(a), ey = ry * Math.sin(a); pts.push((x + ex * c - ey * sn).toFixed(2) + ' ' + (y + ex * sn + ey * c).toFixed(2)); }
    return 'M' + pts.join(' L') + 'Z';
  };
  function head(x, y, d, col) {
    if (d >= 2) {   // the hole is cut out (not painted white), so stave lines run through it
      const H = d >= 4 ? HEADS.semibreve : HEADS.minim;
      return `<path d="${ring(x, y, H.rx, H.ry, H.tilt || 0)} ${ring(x, y, H.hx, H.hy, H.hole)}" fill="${col}" fill-rule="evenodd"/>`;
    }
    return `<ellipse cx="${x}" cy="${y}" rx="6.4" ry="4.5" transform="rotate(-20 ${x} ${y})" fill="${col}" stroke="${col}" stroke-width="1"/>`;
  }
  function flag(sx, sy, up, n, col) {
    let s = '';
    for (let k = 0; k < n; k++) {
      const o = k * 7;
      s += up
        ? `<path d="M${sx - 0.8} ${sy + o} c0 6 11 9 10 22 c1 -8 -4 -12 -10 -13z" fill="${col}"/>`
        : `<path d="M${sx - 0.8} ${sy - o} c0 -6 11 -9 10 -22 c1 8 -4 12 -10 13z" fill="${col}"/>`;
    }
    return s;
  }
  function restGlyph(x, d, col) {
    const base = d >= 4 ? 4 : d >= 2 ? 2 : d >= 1 ? 1 : d >= 0.5 ? 0.5 : 0.25;
    let s = '';
    if (base === 4) s = `<rect x="${x - 7}" y="50" width="14" height="5.5" fill="${col}"/>`;
    else if (base === 2) s = `<rect x="${x - 7}" y="54.5" width="14" height="5.5" fill="${col}"/>`;
    else if (base === 1) s = `<path d="M${x - 3} ${44} l7 8 l-5.5 6.5 l6.5 7.5 c-5 -2 -8.5 0.5 -5 5.5 c-7 -4 -6 -11 0.5 -9.5 l-6.5 -7 l5.5 -6 z" fill="${col}"/>`;
    else {
      const n = base === 0.5 ? 1 : 2;
      for (let k = 0; k < n; k++) {
        const yy = 55 + k * 8;
        s += `<circle cx="${x - 3 - k * 2}" cy="${yy}" r="2.7" fill="${col}"/>`;
        s += `<path d="M${x - 3 - k * 2} ${yy + 2} Q${x + 1 - k * 2} ${yy + 2} ${x + 5 - k * 2} ${yy - 3}" stroke="${col}" stroke-width="1.8" fill="none"/>`;
      }
      s += `<line x1="${x + 5}" y1="${52}" x2="${x - 2 - n * 2}" y2="${74 + (n - 1) * 6}" stroke="${col}" stroke-width="1.8"/>`;
    }
    const dotted = [3, 1.5, 0.75].includes(d);
    if (dotted) s += `<circle cx="${x + 11}" cy="55" r="2.2" fill="${col}"/>`;
    return s;
  }
  function accGlyph(x, y, acc, col) {
    const st = `stroke="${col}" fill="none" stroke-linecap="butt"`;
    if (acc === '#') return `<g ${st}><line x1="${x - 2.6}" y1="${y - 10}" x2="${x - 2.6}" y2="${y + 11}" stroke-width="1.4"/><line x1="${x + 2.6}" y1="${y - 11}" x2="${x + 2.6}" y2="${y + 10}" stroke-width="1.4"/><line x1="${x - 6}" y1="${y - 2}" x2="${x + 6}" y2="${y - 5.5}" stroke-width="3"/><line x1="${x - 6}" y1="${y + 5.5}" x2="${x + 6}" y2="${y + 2}" stroke-width="3"/></g>`;
    if (acc === 'n') return `<g stroke="${col}" fill="none"><line x1="${x - 2.6}" y1="${y - 12}" x2="${x - 2.6}" y2="${y + 5}" stroke-width="1.3"/><line x1="${x + 2.6}" y1="${y - 5}" x2="${x + 2.6}" y2="${y + 12}" stroke-width="1.3"/><line x1="${x - 2.6}" y1="${y - 1.5}" x2="${x + 2.6}" y2="${y - 4}" stroke-width="3"/><line x1="${x - 2.6}" y1="${y + 4}" x2="${x + 2.6}" y2="${y + 1.5}" stroke-width="3"/></g>`;
    if (acc === 'b') return `<g><line x1="${x - 3.5}" y1="${y - 15}" x2="${x - 3.5}" y2="${y + 5}" stroke="${col}" stroke-width="1.5"/><path d="M${x - 3.5} ${y + 5} C${x + 7} ${y - 1} ${x + 6} ${y - 8} ${x - 3.5} ${y - 2.5}" stroke="${col}" stroke-width="2.2" fill="none"/></g>`;
    return `<g ${st}><line x1="${x - 3}" y1="${y - 11}" x2="${x - 3}" y2="${y + 5}" stroke-width="1.4"/><line x1="${x + 3}" y1="${y - 5}" x2="${x + 3}" y2="${y + 11}" stroke-width="1.4"/><line x1="${x - 3}" y1="${y - 2}" x2="${x + 3}" y2="${y - 4}" stroke-width="3"/><line x1="${x - 3}" y1="${y + 5}" x2="${x + 3}" y2="${y + 3}" stroke-width="3"/></g>`;
  }
  function clefGlyph(clef) {
    if (clef === 'treble') return `<text x="6" y="88" font-size="66" class="clef" fill="${INK}">𝄞</text>`;
    if (clef === 'bass') return `<text x="7" y="75" font-size="40" class="clef" fill="${INK}">𝄢</text>`;
    return '';
  }

  const SHARP_POS = [38, 35, 39, 36, 33, 37, 34];
  const FLAT_POS = [34, 37, 33, 36, 32, 35, 31];
  function keySig(x, n, clef) {
    let s = '';
    const shift = clef === 'bass' ? -14 : 0;
    const list = n > 0 ? SHARP_POS : FLAT_POS;
    for (let i = 0; i < Math.abs(n); i++) {
      const y = yOf(list[i] + shift, clef);
      s += accGlyph(x + 6 + i * 11, y, n > 0 ? '#' : 'b', INK);
    }
    return s;
  }
  function timeSig(x, ts, perc) {
    if (ts === 'C') return `<text x="${x + 8}" y="68" font-size="30" font-weight="700" text-anchor="middle" class="ts" fill="${INK}">C</text>`;
    const top = 58, bot = 78;
    return `<text x="${x + 8}" y="${top}" font-size="22" font-weight="800" text-anchor="middle" class="ts" fill="${INK}">${ts[0]}</text>` +
           `<text x="${x + 8}" y="${bot}" font-size="22" font-weight="800" text-anchor="middle" class="ts" fill="${INK}">${ts[1]}</text>`;
  }

  /* ---------- main stave renderer ----------
     o.clef: 'treble' | 'bass' | 'perc' (rhythm: a full five-line stave with a percussion clef, notes on the middle line)
     o.key: number of sharps (+) or flats (-)
     o.time: [4,4] etc.
     o.notes: [{p:'C4', d:1, rest, acc, chord:['C4','E4','G4'], col, label, missing, stacc}]
              or barline objects {bar:1} {dbl:1} {fin:1} {repEnd:1} {repStart:1} {gap:n}
     o.beatLen: beat length for beaming (1 simple, 1.5 compound)
     o.scale: size multiplier
  */
  function staff(o = {}) {
    const clef = o.clef || 'treble';
    const perc = clef === 'perc';
    const items = o.notes || [];
    let x = perc ? 40 : 54;
    let pre = '';
    if (!perc && o.key) { pre += keySig(x, o.key, clef); x += Math.abs(o.key) * 11 + 8; }
    if (o.time) { pre += timeSig(x, o.time, perc); x += 26; }
    x += o.time || o.key ? 14 : 22;

    const beatLen = o.beatLen || (o.time && o.time[1] === 8 ? 1.5 : 1);
    const laid = [];
    let pos = 0;
    items.forEach(it => {
      if (it.bar || it.dbl || it.fin || it.repEnd || it.repStart || it.gap) {
        laid.push(Object.assign({}, it, { x }));
        x += it.gap ? it.gap : it.repStart ? 22 : 14;
        if (it.bar || it.dbl) pos = Math.ceil(pos - 1e-6);
        return;
      }
      const d = it.d || 1;
      const accW = it.acc ? 12 : 0;
      x += accW;
      const w = it.w || o.spacing || Math.round(22 + 18 * Math.sqrt(d) + (it.label ? 6 : 0));
      laid.push(Object.assign({}, it, { x, d, start: pos }));
      x += w;
      pos += d;
    });
    const width = Math.max(o.minWidth || 0, x + 10);

    // beaming: consecutive non-rest notes shorter than a crotchet inside one beat
    let groups = [], cur = [];
    const flush = () => { if (cur.length >= 2) groups.push(cur); else if (cur.length === 1) cur[0].single = true; cur = []; };
    laid.forEach((it, i) => {
      const isShort = it.d && !it.rest && !it.missing && it.d < 1 && !it.noBeam;
      if (!isShort) { flush(); return; }
      if (cur.length && Math.floor(cur[0].start / beatLen + 1e-6) !== Math.floor(it.start / beatLen + 1e-6)) flush();
      cur.push(it);
    });
    flush();
    groups.forEach((g, gi) => g.forEach(n => n.group = gi));

    const mid = perc ? 0 : BOTTOM[clef] + 4;
    const posY = p => perc ? MID_Y : yOf(diat(p), clef);
    const stemUp = it => {
      if (perc) return true;
      if (it.stem) return it.stem === 'up';
      const ps = it.chord || [it.p];
      const avg = ps.reduce((a, p) => a + diat(p), 0) / ps.length;
      return avg < mid;
    };

    let body = '';
    // staff lines
    // always the full stave of five lines and four spaces (rhythms too)
    LINE_Y.forEach(y => body += `<line x1="4" y1="${y}" x2="${width - 4}" y2="${y}" stroke="${INK}" stroke-width="1.1"/>`);
    if (perc) body += `<rect x="16" y="50" width="4.5" height="20" fill="${INK}"/><rect x="24" y="50" width="4.5" height="20" fill="${INK}"/>`;   // percussion (neutral) clef
    else body += clefGlyph(clef);
    body += pre;

    // group stems/beams (drawn first so heads sit on top)
    groups.forEach(g => {
      const up = (() => {
        if (perc) return true;
        const avg = g.reduce((a, n) => a + diat(n.p), 0) / g.length;
        return avg < mid;
      })();
      const ys = g.map(n => posY(n.p));
      const beamY = up ? Math.min(...ys) - 32 : Math.max(...ys) + 32;
      const sx = n => up ? n.x + 5.6 : n.x - 5.6;
      const col = g[0].col || INK;
      g.forEach((n, i) => {
        body += `<line x1="${sx(n)}" y1="${posY(n.p)}" x2="${sx(n)}" y2="${beamY}" stroke="${n.col || INK}" stroke-width="1.6"/>`;
        n.drawnStem = true;
      });
      const x1 = sx(g[0]) - 0.8, x2 = sx(g[g.length - 1]) + 0.8;
      body += `<rect x="${x1}" y="${up ? beamY : beamY - 5}" width="${x2 - x1}" height="5" fill="${col}"/>`;
      if (g.every(n => Math.abs(n.d - 1 / 3) < 0.02)) body += `<text x="${(x1 + x2) / 2}" y="${up ? beamY - 4 : beamY + 15}" font-size="13" font-weight="800" font-style="italic" text-anchor="middle" fill="${col}">3</text>`;
      // secondary beams for semiquavers
      const sy = up ? beamY + 8 : beamY - 13;
      g.forEach((n, i) => {
        if (n.d > 0.25 + 1e-6) return;
        const nxt = g[i + 1], prv = g[i - 1];
        if (nxt && nxt.d <= 0.25 + 1e-6) body += `<rect x="${sx(n) - 0.8}" y="${sy}" width="${sx(nxt) - sx(n) + 1.6}" height="5" fill="${col}"/>`;
        else if (!(prv && prv.d <= 0.25 + 1e-6)) {
          const toRight = !!nxt;
          const xs = toRight ? sx(n) - 0.8 : sx(n) - 9;
          body += `<rect x="${xs}" y="${sy}" width="${9.8}" height="5" fill="${col}"/>`;
        }
      });
    });

    laid.forEach(it => {
      const col = it.col || INK;
      if (it.bar) { body += `<line x1="${it.x - 6}" y1="40" x2="${it.x - 6}" y2="80" stroke="${INK}" stroke-width="1.3"/>`; return; }
      if (it.dbl) { body += `<line x1="${it.x - 8}" y1="40" x2="${it.x - 8}" y2="80" stroke="${INK}" stroke-width="1.3"/><line x1="${it.x - 4}" y1="40" x2="${it.x - 4}" y2="80" stroke="${INK}" stroke-width="1.3"/>`; return; }
      if (it.fin) { body += `<line x1="${it.x - 9}" y1="40" x2="${it.x - 9}" y2="80" stroke="${INK}" stroke-width="1.3"/><rect x="${it.x - 6}" y="40" width="4.5" height="40" fill="${INK}"/>`; if (it.dc) body += `<text x="${it.x - 2}" y="30" font-size="14" font-family="Georgia,'Times New Roman',serif" font-style="italic" font-weight="700" text-anchor="end" fill="${INK}" class="dc">D.C.</text>`; return; }
      if (it.repEnd) { body += `<circle cx="${it.x - 16}" cy="55" r="2.4" fill="${INK}"/><circle cx="${it.x - 16}" cy="65" r="2.4" fill="${INK}"/><line x1="${it.x - 11}" y1="40" x2="${it.x - 11}" y2="80" stroke="${INK}" stroke-width="1.3"/><rect x="${it.x - 8}" y="40" width="4.5" height="40" fill="${INK}"/>`; return; }
      if (it.repStart) { body += `<rect x="${it.x - 6}" y="40" width="4.5" height="40" fill="${INK}"/><line x1="${it.x + 1}" y1="40" x2="${it.x + 1}" y2="80" stroke="${INK}" stroke-width="1.3"/><circle cx="${it.x + 6}" cy="55" r="2.4" fill="${INK}"/><circle cx="${it.x + 6}" cy="65" r="2.4" fill="${INK}"/>`; return; }
      if (it.gap) return;

      if (it.missing) {
        body += `<rect x="${it.x - 11}" y="38" width="24" height="44" rx="5" fill="none" stroke="var(--accent,#d9480f)" stroke-width="2" stroke-dasharray="4 3"/>` +
                `<text x="${it.x + 1}" y="67" font-size="18" font-weight="800" text-anchor="middle" fill="var(--accent,#d9480f)">?</text>`;
        if (it.label) body += `<text x="${it.x}" y="112" font-size="12" text-anchor="middle" fill="var(--muted,#555)" class="lbl">${it.label}</text>`;
        return;
      }
      if (it.rest) {
        body += restGlyph(it.x, it.d, col);
        if (it.label) body += `<text x="${it.x}" y="112" font-size="12" text-anchor="middle" fill="var(--muted,#555)" class="lbl">${it.label}</text>`;
        return;
      }
      const ps = it.chord || [it.p];
      const up = stemUp(it);
      const ysAll = ps.map(posY);
      // ledger lines
      if (!perc) {
        const b = BOTTOM[clef], t = b + 8;
        ps.forEach(p => {
          const idx = diat(p);
          for (let k = b - 2; k >= idx; k -= 2) body += `<line x1="${it.x - 11}" y1="${yOf(k, clef)}" x2="${it.x + 11}" y2="${yOf(k, clef)}" stroke="${INK}" stroke-width="1.2"/>`;
          for (let k = t + 2; k <= idx; k += 2) body += `<line x1="${it.x - 11}" y1="${yOf(k, clef)}" x2="${it.x + 11}" y2="${yOf(k, clef)}" stroke="${INK}" stroke-width="1.2"/>`;
        });
      }
      // stem
      if (it.d < 4 && !it.drawnStem) {
        const sx = up ? it.x + 5.6 : it.x - 5.6;
        const yTop = Math.min(...ysAll), yBot = Math.max(...ysAll);
        const y1 = up ? yBot : yTop;
        const y2 = up ? yTop - 34 : yBot + 34;
        body += `<line x1="${sx}" y1="${y1}" x2="${sx}" y2="${y2}" stroke="${col}" stroke-width="1.6"/>`;
        if (it.d < 1) body += flag(sx, y2, up, it.d <= 0.125 + 1e-6 ? 3 : it.d <= 0.25 + 1e-6 ? 2 : 1, col);
      }
      ps.forEach((p, k) => {
        const y = ysAll[k];
        body += o.finger && !perc && !it.chord && !it.ghost
          ? `<g class="fh" data-p="${p}"><circle cx="${it.x}" cy="${y}" r="12" fill="transparent" pointer-events="all"/>${head(it.x, y, it.d, col)}</g>`
          : head(it.x, y, it.d, col);
        const acc = it.chord ? null : it.acc;
        if (acc) body += accGlyph(it.x - 17, y, acc, col);
        if ([3, 1.5, 0.75].includes(it.d)) {
          const onLine = perc ? true : ((diat(p) - BOTTOM[clef]) % 2 === 0);
          body += `<circle cx="${it.x + 11}" cy="${onLine ? y - 4 : y}" r="2.3" fill="${col}"/>`;
        }
      });
      it._y = ysAll[0]; it._up = up;
      if (it.stacc) body += `<circle cx="${it.x}" cy="${up ? Math.max(...ysAll) + 10 : Math.min(...ysAll) - 10}" r="2.1" fill="${col}"/>`;
      if (it.accent) body += `<path d="M${it.x - 7} ${up ? Math.max(...ysAll) + 9 : Math.min(...ysAll) - 15} l14 3.5 l-14 3.5" stroke="${col}" stroke-width="1.6" fill="none"/>`;
      if (it.dyn) body += `<text x="${it.x - 4}" y="${it.label ? 101 : 108}" font-size="17" font-family="Georgia,'Times New Roman',serif" font-style="italic" font-weight="700" text-anchor="middle" fill="${INK}" class="dyn">${it.dyn}</text>`;
      if (it.label) body += `<text x="${it.x}" y="112" font-size="12" text-anchor="middle" fill="var(--muted,#555)" class="lbl">${it.label}</text>`;
    });

    // triplets: a small 3 above the middle of three notes (trip:true on the first)
    items.forEach((it, i) => {
      if (!it.trip || it._y == null) return;
      const g = items.slice(i, i + 3).filter(n => n._y != null);
      if (g.length < 3) return;
      const mid = (g[0].x + g[2].x) / 2, top = Math.min(...g.map(n => n._y)) - 44;
      body += `<text x="${mid}" y="${Math.max(12, top)}" font-size="13" font-style="italic" font-weight="700" text-anchor="middle" fill="${INK}">3</text>`;
    });
    // ties: a curve from a note (tie:true) to the next note, or on to the end of the line if it carries over
    laid.forEach((it, i) => {
      if (!it.tie || it._y == null) return;
      const nx = laid.slice(i + 1).find(n => n._y != null);
      const x1 = it.x + 7, x2 = nx ? nx.x - 7 : width - 6, dy = it._up ? 9 : -9, y = it._y + (it._up ? 4 : -4);
      body += `<path d="M${x1} ${y} Q${(x1 + x2) / 2} ${y + dy} ${x2} ${y}" stroke="${INK}" stroke-width="1.4" fill="none"/>`;
    });
    // slurs: a curve from a note marked slurS to the next note marked slurE (or the end of the line)
    laid.forEach((it, i) => {
      if (!it.slurS || it._y == null) return;
      const rest = laid.slice(i + 1), j = rest.findIndex(n => n.slurE && n._y != null), end = j >= 0 ? rest[j] : null;
      const span = [it].concat(j >= 0 ? rest.slice(0, j + 1) : rest).filter(n => n._y != null);
      const stems = span.filter(n => !(n.d >= 4)), below = stems.length > 0 && stems.every(n => n._up);   // semibreves have no stem, so they don't decide           // stems all up: the slur goes under the note heads, otherwise over them
      // where the curve meets each note: under the head, over the head, or (over a stem that points up) at the stem tip
      const pt = n => below ? [n.x, n._y + 9] : (n._up && !(n.d >= 4) ? [n.x + 7, n._y - 36] : [n.x, n._y - 9]);
      const [x1, y1] = pt(it), [x2, y2] = end ? pt(end) : [width - 6, pt(it)[1]];
      const tops = span.map(n => pt(n)[1]);
      const yc = below ? Math.max(...tops) + 14 : Math.min(...tops) - 14;
      body += `<path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${yc} ${x2} ${y2}" stroke="${INK}" stroke-width="1.5" fill="none"/>`;
    });
    const sc = o.scale || 1;
    const tri = items.some(it => it.d && Math.abs(it.d - 1 / 3) < 0.02);
    const top = perc ? 12 : -8, h = perc ? 110 : 130;
    return `<svg class="stave" viewBox="0 ${top} ${width} ${h}" width="${Math.round(width * sc)}" height="${Math.round(h * sc)}" role="img" aria-label="${o.aria || 'music notation'}">${body}</svg>`;
  }

  /* ---------- signs & symbols ---------- */
  function symbol(name, sc = 1) {
    const w = 120, h = 60;
    let s = '';
    const serif = `font-family="Georgia,'Times New Roman',serif" font-style="italic" font-weight="700"`;
    const dyn = { p: 'p', f: 'f', mp: 'mp', mf: 'mf', pp: 'pp', ff: 'ff', sfz: 'sfz' };
    if (dyn[name]) s = `<text x="60" y="42" font-size="36" text-anchor="middle" ${serif} fill="${INK}">${dyn[name]}</text>`;
    else if (name === 'cresc') s = `<path d="M15 30 L105 16 M15 30 L105 44" stroke="${INK}" stroke-width="2.4" fill="none"/>`;
    else if (name === 'dim') s = `<path d="M15 16 L105 30 M15 44 L105 30" stroke="${INK}" stroke-width="2.4" fill="none"/>`;
    else if (name === 'pause') s = `<path d="M38 42 A22 22 0 0 1 82 42" stroke="${INK}" stroke-width="3" fill="none"/><circle cx="60" cy="37" r="3.6" fill="${INK}"/>`;
    else if (name === 'repeat') return staff({ clef: 'treble', notes: [{ p: 'G4', d: 1 }, { p: 'A4', d: 1 }, { repEnd: 1 }], minWidth: 150, scale: sc * 0.85 });
    else if (name === 'double') return staff({ clef: 'treble', notes: [{ p: 'E4', d: 2 }, { p: 'C4', d: 2 }, { dbl: 1 }], minWidth: 150, scale: sc * 0.85 });
    else if (name === 'final') return staff({ clef: 'treble', notes: [{ p: 'D4', d: 2 }, { p: 'C4', d: 2 }, { fin: 1 }], minWidth: 150, scale: sc * 0.85 });
    else if (name === 'stacc') return staff({ clef: 'treble', notes: [{ p: 'G4', d: 1, stacc: 1 }, { p: 'A4', d: 1, stacc: 1 }, { p: 'B4', d: 1, stacc: 1 }], minWidth: 150, scale: sc * 0.85 });
    else if (name === 'slur') {
      const sv = staff({ clef: 'treble', notes: [{ p: 'E4', d: 1 }, { p: 'F4', d: 1 }, { p: 'G4', d: 1 }], minWidth: 150, scale: sc * 0.85 });
      return sv.replace('</svg>', `<path d="M60 92 Q96 108 132 92" stroke="${INK}" stroke-width="2" fill="none"/></svg>`);
    }
    else if (name === 'accent') return staff({ clef: 'treble', notes: [{ p: 'G4', d: 1, accent: 1 }, { p: 'G4', d: 1, accent: 1 }], minWidth: 130, scale: sc * 0.85 });
    else if (name === 'firstsecond') {
      return `<svg class="stave" viewBox="0 0 220 70" width="${220 * sc}" height="${70 * sc}"><path d="M10 26 V12 H100" stroke="${INK}" stroke-width="1.6" fill="none"/><text x="16" y="25" font-size="13" font-weight="700" fill="${INK}">1.</text><path d="M115 26 V12 H205" stroke="${INK}" stroke-width="1.6" fill="none"/><text x="121" y="25" font-size="13" font-weight="700" fill="${INK}">2.</text>${[36, 44, 52, 60, 68].map(y => `<line x1="4" y1="${y}" x2="216" y2="${y}" stroke="${INK}" stroke-width="1"/>`).join('')}<rect x="98" y="36" width="4" height="32" fill="${INK}"/><circle cx="91" cy="48" r="2.2" fill="${INK}"/><circle cx="91" cy="56" r="2.2" fill="${INK}"/></svg>`;
    }
    return `<svg class="sym" viewBox="0 0 ${w} ${h}" width="${w * sc}" height="${h * sc}">${s}</svg>`;
  }

  /* ---------- piano keyboard (for tones & semitones) ---------- */
  function keyboard(o = {}) {
    const from = o.from || 60, to = o.to || 76;   // midi range (start on C or F ideally)
    const hl = o.highlight || {};                  // {midi: colour}
    const labels = o.labels || {};                 // {midi: text}
    const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
    const W = 26, H = 96, BW = 16, BH = 60;
    let whites = [], blacks = [];
    let wx = 0;
    for (let m = from; m <= to; m++) {
      if (!isBlack(m)) { whites.push({ m, x: wx }); wx += W; }
      else blacks.push({ m, x: wx - BW / 2 });
    }
    let s = '';
    whites.forEach(k => {
      s += `<rect x="${k.x + 1}" y="1" width="${W - 2}" height="${H}" rx="3" fill="${hl[k.m] || '#fff'}" stroke="#333" stroke-width="1.2"/>`;
      if (labels[k.m]) s += `<text x="${k.x + W / 2}" y="${H - 8}" font-size="12" font-weight="800" text-anchor="middle" fill="#222">${labels[k.m]}</text>`;
    });
    blacks.forEach(k => {
      s += `<rect x="${k.x + 1}" y="1" width="${BW}" height="${BH}" rx="2" fill="${hl[k.m] || '#222'}" stroke="#111" stroke-width="1"/>`;
      if (labels[k.m]) s += `<text x="${k.x + 1 + BW / 2}" y="${BH - 6}" font-size="10" font-weight="800" text-anchor="middle" fill="${hl[k.m] ? '#111' : '#fff'}">${labels[k.m]}</text>`;
    });
    return `<svg class="keys" viewBox="0 0 ${wx + 2} ${H + 3}" width="${(wx + 2) * (o.scale || 1)}" height="${(H + 3) * (o.scale || 1)}">${s}</svg>`;
  }

  return { staff, symbol, keyboard, parse, diat, midi, fromDiat, letter, BOTTOM, LETTERS, HEADS };
})();
