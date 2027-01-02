/* =====================================================================
   Musical Mountain Climb — tutor cards for the ABRSM theory side trails
   Same 👀 Watch · ✋ Try · ✅ Check format as the Level 1 cards, almost no words.
     Grade 1: short notes, ties & dots, simple time, clefs & middle C, sharps/flats/naturals,
              major scales & key signatures, terms
     Grade 2: 2/2 3/2 4/2 3/8, triplets, minor keys (natural & harmonic, relatives), terms
     Grade 3: compound time, demisemiquavers, keys to 4 sharps/flats & melodic minor,
              intervals, terms
   ===================================================================== */
(() => {
  const K = Tutor.kit, N = K.N, A = ABRSM.kit;
  const { later, clearTimers, unlock, stars3, qRow, opts, shuffle, pickOne, ownClef, staveSVG, nameOf } = K;
  const BPM = 72, beatMs = 60000 / BPM, PITCH = 72;
  const COLV = { 6: '#5f3dc4', 4: '#7048e8', 3: '#e8590c', 2: '#1971c2', 1.5: '#f08c00', 1: '#2f9e44', 0.75: '#5c940d', 0.5: '#c2255c', 0.25: '#0c8599', 0.125: '#495057' };
  const colOf = d => COLV[Math.round(d * 1000) / 1000] || '#1f2a44';
  const OK_C = '#2f9e44', NO_C = '#e03131', HI = '#e8590c';
  const tick = (t, acc, vol = 0.25) => { try { Sound.tick(t, acc, vol); } catch (e) { /* ignore */ } };
  const seq = (notes, bpm = BPM) => { unlock(); try { Sound.seq(notes, bpm); } catch (e) { /* ignore */ } };
  const tsig = (top, bot, cls = '') => `<span class="tw-ts ${cls}"><b>${top}</b><b>${bot}</b></span>`;
  const starBump = (v, st) => { st.stars++; const s = v.querySelector('.tw-stars'); if (s) { s.innerHTML = stars3(st.stars); if (st.stars >= 3) s.classList.add('done'); } };
  const wobble = el => { el.classList.add('over'); later(() => el.classList.remove('over'), 600); };
  const buzz = () => seq([{ m: 55, d: 0.6, vol: 0.3 }], 140);

  /* ---------------- rhythm pictures and lanes ---------------- */
  // a cell is one picture: { notes:[{d, rest, tie, trip}], d: total length in crotchets, n: lights }
  const cell = (notes, o = {}) => { notes = Array.isArray(notes) ? notes : [notes]; const d = o.d || notes.reduce((a, x) => a + x.d, 0); return Object.assign({ notes, d, n: o.n || Math.max(1, notes.length) }, o); };
  const nt = (d, o = {}) => Object.assign({ d }, o);
  const rpic = (notes, scale = 1, col, o = {}) => N.staff(Object.assign({ clef: 'perc', notes: notes.map(x => Object.assign({ col: col || '#1f2a44' }, x)), minWidth: 54, scale }, o));
  const cellHTML = (c, o = {}) => `<div class="tw-cell ${c.notes.every(x => x.rest) ? 'rest' : ''}" style="flex:${c.d} 1 0;--c:${c.col || colOf(c.d)}">${rpic(c.notes, o.scale || 0.95, c.col || colOf(c.d), { beatLen: o.beatLen })}<div class="bl">${'<i></i>'.repeat(c.n)}</div></div>`;
  // sounds for the notes in cells (ties join notes together)
  function soundOf(cells, m = PITCH) {
    const out = [];
    cells.forEach(c => c.notes.forEach(x => {
      const last = out[out.length - 1];
      if (last && last.tie) { last.d += x.d; last.tie = x.tie; return; }
      out.push({ m: x.rest ? null : m, d: x.d, tie: x.tie });
    }));
    return out.map(x => ({ m: x.m, d: x.d }));
  }
  // play cells in time: ticks on each beat (beat = crotchets per beat), lights run across each cell
  function playLane(els, cells, then, o = {}) {
    unlock();
    const bpm = o.bpm || BPM, bm = 60000 / bpm, beat = o.beat || 1, per = o.per || 99;
    const total = cells.reduce((a, c) => a + c.d, 0);
    for (let b = 0, k = 0; b < total - 1e-6; b += beat, k++) tick(b * bm / 1000, k % per === 0);
    seq(soundOf(cells, o.m), bpm);
    let t = 0;
    cells.forEach((c, i) => {
      const el = els[i]; if (!el) return;
      later(() => { el.classList.add('on'); el.querySelectorAll('.bl i').forEach((li, k) => later(() => li.classList.add('lit'), k * c.d * bm / c.n)); }, t);
      t += c.d * bm;
      later(() => el.classList.remove('on'), t - 60);
    });
    if (o.onBeat) for (let b = 0, k = 0; b < total - 1e-6; b += beat, k++) { const kk = k; later(() => o.onBeat(kk), b * bm); }
    later(() => { els.forEach(e => e && e.querySelectorAll('.lit').forEach(i => i.classList.remove('lit'))); if (then) then(); }, t + 150);
    return t;
  }

  // Watch: rows of cells, each with its own ▶, and ▶ ▶ ▶ for all of them
  function rowsCard(base, rows, o = {}) {
    return Object.assign(base, {
      watch: () => `${o.top ? o.top() : ''}<div class="tw-watch">${rows.map((r, i) => `<div class="tw-line"><span class="tw-eq">${r.eq == null ? (i ? '=' : '') : r.eq}</span><div class="tw-lane" data-row="${i}">${r.cells.map(c => cellHTML(c, { beatLen: r.beatLen })).join(r.join || '')}</div><button class="btn tw-play" data-play="${i}" aria-label="Play">▶</button></div>`).join('')}</div>
        <div class="tw-go"><button class="btn primary big" id="tw-all" aria-label="Play all">▶ ▶ ▶</button></div>`,
      bindWatch: v => {
        const run = (i, then) => { const r = rows[i]; return playLane([...v.querySelectorAll(`[data-row="${i}"] .tw-cell`)], r.cells, then, { beat: r.beat || 1, per: r.per, bpm: r.bpm || o.bpm }); };
        v.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { clearTimers(); run(+b.dataset.play); });
        v.querySelector('#tw-all').onclick = () => { clearTimers(); const go = i => { if (i < rows.length) run(i, () => later(() => go(i + 1), 400)); }; go(0); };
        if (o.bindTop) o.bindTop(v);
      }
    });
  }

  // Try: fill a bar from a palette (notes, rests or groups); too much wobbles, exactly full glows and plays
  function fillBar(cap, top, bot, items, o = {}) {
    const st = { bar: [], stars: 0 };
    const used = () => st.bar.reduce((a, c) => a + c.d, 0);
    const html = () => `<div class="tw-try"><div class="tw-stars">${stars3(st.stars)}</div>
      <div class="tw-jar">${tsig(top, bot)}<div class="tw-lane bar" id="ab-bar"></div></div>
      <div class="tw-pal" style="--n:${items.length}">${items.map((c, i) => `<button class="tw-pick" data-add="${i}" style="--c:${colOf(c.d)}" aria-label="${c.d}">${rpic(c.notes, 1, colOf(c.d))}</button>`).join('')}</div>
      <div class="tw-go"><button class="btn" id="ab-undo" aria-label="Undo">↶</button> <button class="btn" id="ab-clear" aria-label="Start again">↺</button></div></div>`;
    const draw = v => { v.querySelector('#ab-bar').innerHTML = st.bar.map(c => cellHTML(c)).join('') + (cap - used() > 1e-6 ? `<span class="slot" style="flex:${cap - used()} 1 0"></span>` : ''); };
    const bind = v => {
      draw(v);
      v.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
        const el = v.querySelector('#ab-bar'); if (el.classList.contains('busy')) return;
        const c = items[+b.dataset.add]; st.bar.push(c); draw(v);
        const u = used();
        if (u > cap + 1e-6) { el.classList.add('over', 'busy'); buzz(); later(() => { el.classList.remove('over', 'busy'); st.bar.pop(); draw(v); }, 800); }
        else if (Math.abs(u - cap) < 1e-6) {
          el.classList.add('full', 'busy');
          const t = playLane([...el.querySelectorAll('.tw-cell')], st.bar, null, { beat: o.beat || 1, per: o.per || 99 });
          later(() => { el.classList.remove('full', 'busy'); st.bar = []; starBump(v, st); draw(v); }, t + 400);
        } else seq(soundOf([c]), BPM);
      });
      v.querySelector('#ab-undo').onclick = () => { if (!v.querySelector('#ab-bar.busy')) { st.bar.pop(); draw(v); } };
      v.querySelector('#ab-clear').onclick = () => { if (!v.querySelector('#ab-bar.busy')) { st.bar = []; draw(v); } };
    };
    return { html, bind, reset: () => { st.bar = []; st.stars = 0; } };
  }

  /* ---------------- time signatures: bar lines ---------------- */
  const TIMES = {
    '2/4': [[1, 1], [2], [0.5, 0.5, 1], [1, 0.5, 0.5]],
    '3/4': [[1, 1, 1], [2, 1], [1, 2], [3]],
    '4/4': [[1, 1, 1, 1], [2, 2], [2, 1, 1], [3, 1], [4]],
    '2/2': [[2, 2], [4], [1, 1, 2]],
    '3/2': [[2, 2, 2], [4, 2], [2, 4], [1, 1, 2, 2]],
    '4/2': [[2, 2, 2, 2], [4, 4], [4, 2, 2]],
    '3/8': [[0.5, 0.5, 0.5], [1, 0.5], [0.5, 1], [1.5]],
    '6/8': [[1.5, 1.5], [1, 0.5, 1.5], [0.5, 0.5, 0.5, 1.5], [1.5, 1, 0.5], [3]],
    '9/8': [[1.5, 1.5, 1.5], [1, 0.5, 1.5, 1.5], [3, 1.5]],
    '12/8': [[1.5, 1.5, 1.5, 1.5], [3, 3], [1, 0.5, 1.5, 3]]
  };
  const tInfo = ts => {
    const [top, bot] = ts.split('/').map(Number), len = top * 4 / bot, comp = bot === 8 && top % 3 === 0 && top > 3;
    return { ts, top, bot, len, comp, beat: comp ? 1.5 : 4 / bot, per: comp ? top / 3 : top };
  };
  const barPic = (ds, comp, scale = 0.9) => rpic([...ds.map(d => nt(d)), { fin: 1 }], scale, null, { minWidth: 150, beatLen: comp ? 1.5 : 1 });
  // Watch: lines of music in a time signature: beats tick (louder on 1), bar lines, the time signature pulses on beat 1
  function timeLine(ts, bars, i) {
    const t = tInfo(ts);
    return `<div class="tb-line" data-line="${i}" data-ts="${ts}">${tsig(t.top, t.bot, 'tb-ts')}${bars.map((b, bi) => `<div class="tb-bar ab">${b.map(d => cellHTML(cell(nt(d), { n: Math.max(1, Math.round(d / t.beat)) }), { beatLen: t.comp ? 1.5 : 1 })).join('')}</div><span class="tb-barline ${bi === bars.length - 1 ? 'end' : ''}"></span>`).join('')}</div>`;
  }
  function timeWatch(demos, legend) {
    return {
      watch: () => `${legend ? legend() : ''}<div class="tw-watch">${demos.map((ex, i) => `<div class="tw-line tb"><div class="tb-wrap">${timeLine(ex.ts, ex.bars, i)}</div><button class="btn tw-play" data-play="${i}" aria-label="Play">▶</button></div>`).join('')}</div>
        <div class="tw-go"><button class="btn primary big" id="tw-all" aria-label="Play all">▶ ▶ ▶</button></div>`,
      bindWatch: v => {
        const run = (i, then) => {
          const ex = demos[i], t = tInfo(ex.ts), line = v.querySelector(`[data-line="${i}"]`), ts = line.querySelector('.tb-ts');
          const cells = ex.bars.flat().map(d => cell(nt(d), { n: Math.max(1, Math.round(d / t.beat)) }));
          return playLane([...line.querySelectorAll('.tw-cell')], cells, then, { beat: t.beat, per: t.per, onBeat: k => { if (k % t.per === 0) { ts.classList.remove('pulse'); void ts.offsetWidth; ts.classList.add('pulse'); } } });
        };
        v.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { clearTimers(); run(+b.dataset.play); });
        v.querySelector('#tw-all').onclick = () => { clearTimers(); const go = i => { if (i < demos.length) run(i, () => later(() => go(i + 1), 500)); }; go(0); };
      }
    };
  }
  // Try: tap between the notes to put in the bar lines, then ✓
  function barlineTry(list) {
    const st = { t: null, notes: [], marks: new Set(), stars: 0 };
    const fresh = () => {
      st.t = tInfo(pickOne(list)); st.notes = []; st.marks = new Set();
      const nb = st.t.len >= 6 ? 2 : 3;
      for (let b = 0; b < nb; b++) st.notes.push(...pickOne(TIMES[st.t.ts].filter(p => p.length > 1)));
    };
    const html = () => `<div class="tw-try"><div class="tw-stars">${stars3(st.stars)}</div><div class="tb-puzzle" id="ab-puz"></div>
      <div class="tw-go"><button class="btn primary big" id="ab-ok" aria-label="Check">✓</button> <button class="btn" id="ab-new" aria-label="New">↺</button></div></div>`;
    const draw = v => {
      const unit = 4 / st.t.bot, cnt = K.countBadges(st.notes, st.marks, st.t.top, unit), hand = !st.tapped && st.stars === 0 ? K.firstLineSpot(st.notes, st.t.len) : -1;
      v.querySelector('#ab-puz').innerHTML = tsig(st.t.top, st.t.bot, 'tb-ts') + K.groupBars(st.notes, st.t.len, (d, i) => `<div class="tw-cell" style="--c:${colOf(d)};width:${Math.max(44, d * 40)}px;flex:0 1 auto;min-width:40px">${cnt[i]}${rpic([nt(d)], 0.85, colOf(d))}<div class="bl">${'<i></i>'.repeat(Math.max(1, Math.round(d / st.t.beat)))}</div></div>` +
        (i < st.notes.length - 1 ? `<button class="tb-gap ${st.marks.has(i) ? 'on' : ''} ${i === hand ? 'hint' : ''}" data-gap="${i}" aria-label="Bar line"></button>` : '<span class="tb-barline end"></span>'));
      v.querySelectorAll('[data-gap]').forEach(g => g.onclick = () => { st.tapped = true; const i = +g.dataset.gap; if (st.marks.has(i)) st.marks.delete(i); else st.marks.add(i); K.blip(st.marks.has(i) ? 84 : 77, 0.25, 200); draw(v); });
    };
    const bind = v => {
      if (!st.notes.length) fresh();
      draw(v);
      v.querySelector('#ab-new').onclick = () => { fresh(); draw(v); };
      v.querySelector('#ab-ok').onclick = () => {
        const puz = v.querySelector('#ab-puz'); if (puz.classList.contains('full')) return;
        let sum = 0; const need = new Set();
        st.notes.forEach((d, i) => { sum += d; if (Math.abs(sum / st.t.len - Math.round(sum / st.t.len)) < 1e-6 && i < st.notes.length - 1) need.add(i); });
        const ok = need.size === st.marks.size && [...need].every(i => st.marks.has(i));
        if (!ok) { wobble(puz); buzz(); return; }
        puz.classList.add('full');
        const cells = st.notes.map(d => cell(nt(d), { n: Math.max(1, Math.round(d / st.t.beat)) }));
        const t = playLane([...puz.querySelectorAll('.tw-cell')], cells, null, { beat: st.t.beat, per: st.t.per });
        later(() => { puz.classList.remove('full'); starBump(v, st); fresh(); draw(v); }, t + 400);
      };
    };
    return { html, bind, reset: () => { st.stars = 0; st.notes = []; st.tapped = false; } };
  }
  // Check: which time signature fits this bar? (choices never share a bar length, so only one fits)
  function qWhichTime(list) {
    const t = tInfo(pickOne(list));
    const others = shuffle(Object.keys(TIMES).filter(x => Math.abs(tInfo(x).len - t.len) > 1e-6)).slice(0, 2);
    const ch = shuffle([t.ts, ...others]);
    return { html: qRow(barPic(pickOne(TIMES[t.ts]), t.comp), '?') + opts(ch.map(x => [x, tsig(...x.split('/'), 'big')])), ans: t.ts };
  }

  /* ---------------- keyboard ---------------- */
  const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
  const LETTERS = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'];
  function kbd(from, to, o = {}) {
    const W = 26, H = 96, BW = 16, BH = 60; let wx = 0, wh = '', bl = '';
    for (let m = from; m <= to; m++) {
      if (!isBlack(m)) {
        wh += `<rect class="tk w ${o.hl && o.hl[m] ? 'pre' : ''}" data-m="${m}" x="${wx + 1}" y="1" width="${W - 2}" height="${H}" rx="3" style="${o.hl && o.hl[m] ? `fill:${o.hl[m]}` : ''}"/>`;
        if (o.labels === 'all' || (o.labels === 'C' && m % 12 === 0)) wh += `<text x="${wx + W / 2}" y="${H - 8}" class="tkl" text-anchor="middle">${LETTERS[m % 12]}</text>`;
        wx += W;
      } else bl += `<rect class="tk b" data-m="${m}" x="${wx - BW / 2 + 1}" y="1" width="${BW}" height="${BH}" rx="2" style="${o.hl && o.hl[m] ? `fill:${o.hl[m]}` : ''}"/>`;
    }
    return `<svg class="tw-kbd ${o.small ? 'small' : ''}" viewBox="0 0 ${wx + 2} ${H + 3}" width="${o.small ? (wx + 2) * 0.55 : wx + 2}">${wh}${bl}</svg>`;
  }
  const lightKey = (v, m, cls = 'on', ms) => { const k = v.querySelector(`.tk[data-m="${m}"]`); if (k) { k.classList.add(cls); if (ms) later(() => k.classList.remove(cls), ms); } return k; };
  const clearKeys = (v, cls = 'on') => v.querySelectorAll('.tk.' + cls).forEach(k => k.classList.remove(cls));
  const midiOfP = A.midiOf;
  // play a list of pitches one by one, lighting their keys
  function playKeys(v, ps, o = {}) {
    clearTimers(); unlock(); clearKeys(v);
    const gap = o.gap || 520, ms = ps.map(p => typeof p === 'number' ? p : midiOfP(p));
    seq(ms.map(m => ({ m, d: 1 })), 60000 / gap);
    ms.forEach((m, j) => later(() => { if (!o.keep) clearKeys(v); lightKey(v, m); if (o.each) o.each(j); }, j * gap));
    later(() => { if (!o.stay) clearKeys(v); if (o.then) o.then(); }, ms.length * gap + 200);
  }
  const range = clef => clef === 'bass' ? [36, 64] : [60, 84];

  /* ---------------- scales ---------------- */
  const scaleOf = (tonic, mode, clef, down) => {
    const oct = A.octFor(tonic, clef), up = A.spell(tonic, oct, A.SCALES[mode]);
    if (!down) return up;
    const dn = A.spell(tonic, oct, mode === 'melodic' ? A.SCALES.natural : A.SCALES[mode]).slice().reverse();
    return [...up, ...dn.slice(1)];
  };
  const keyK = (tonic, mode) => mode === 'major' ? A.MAJK[tonic] : A.MINK[tonic];
  const scaleStaff = (ps, k, clef, o = {}) => {
    // within the bar, a note that was sharpened or flattened earlier needs a natural sign when it comes back down (melodic minor)
    const shown = {};
    const notes = A.notesIn(ps, k, 1).map((x, i) => {
      const spot = x.p[0] + x.p.slice(-1);
      if (!x.acc && shown[spot] && shown[spot] !== 'n') x.acc = 'n';
      if (x.acc) shown[spot] = x.acc;
      return Object.assign(x, o.cols && o.cols[i] ? { col: o.cols[i] } : {});
    });
    return N.staff({ clef, key: k, notes, minWidth: 300, scale: o.scale || 0.95 });
  };
  const sigStaff = (k, clef, scale = 1.2) => N.staff({ clef, key: k, notes: [{ gap: 30 }], minWidth: 120, scale });
  const TS_MAJ = ['T', 'T', 'S', 'T', 'T', 'T', 'S'];
  // put each T / S (tone / semitone) under the stave exactly halfway between the two notes it joins, with a little bracket
  function withSteps(svg, steps, degs) {
    const xs = [...svg.matchAll(/<ellipse cx="([\d.]+)"/g)].map(m => +m[1]);
    const vb = svg.match(/viewBox="0 ([\d.-]+) ([\d.]+) ([\d.]+)"/); if (!vb || xs.length < steps.length + 1) return svg;
    const top = +vb[1], w = +vb[2], h = +vb[3], add = degs ? 48 : 30, y = top + h + 18;
    const nums = degs ? xs.slice(0, degs.length).map((x, i) => `<text class="ab-deg" x="${x}" y="${y + 26}" text-anchor="middle" font-size="12" font-weight="700">${degs[i]}</text>`).join('') : '';
    const marks = steps.map((st, j) => {
      const a = xs[j] + 4, b = xs[j + 1] - 4, mid = (xs[j] + xs[j + 1]) / 2, cls = st === 1 ? 'semi' : st === 3 ? 'aug' : '';
      return `<g class="ab-stp ${cls}" data-st="${j}"><path d="M${a} ${y - 14} v4 H${b} v-4" fill="none" stroke-width="1.6"/><text x="${mid}" y="${y + 6}" text-anchor="middle" font-size="13" font-weight="800">${st === 1 ? 'S' : st === 2 ? 'T' : 'T½'}</text></g>`;
    }).join('');
    return svg.replace(/viewBox="0 ([\d.-]+) ([\d.]+) ([\d.]+)" width="(\d+)" height="(\d+)"/, (m0, t, ww, hh, W, H) => `viewBox="0 ${t} ${ww} ${+hh + add}" width="${W}" height="${Math.round(+H * (+hh + add) / +hh)}"`).replace('</svg>', marks + nums + '</svg>');
  }

  // Try: build a scale by tapping its notes upwards on the keyboard
  function scaleTry(pool) {   // pool: [[tonic, mode]]
    const st = { stars: 0, key: null, got: [] };
    const html = () => `<div class="tw-try"><div class="tw-stars">${stars3(st.stars)}</div><div class="ab-target" id="sc-t"></div><div class="ab-staff" id="sc-s"></div><div class="ab-kbd" id="sc-k"></div><div class="tw-go"><button class="btn" id="sc-new" aria-label="New">↺</button></div></div>`;
    const fresh = () => { st.key = pickOne(pool); st.got = []; };
    const draw = v => {
      const clef = ownClef(), [t, mode] = st.key, k = keyK(t, mode), ps = scaleOf(t, mode, clef);
      v.querySelector('#sc-t').innerHTML = `<span class="tw-big-letter">${A.nice(t)}${mode === 'major' ? '' : '<small>m</small>'}</span>${mode === 'harmonic' ? '<span class="ab-tag">↑7</span>' : mode === 'melodic' ? '<span class="ab-tag">↑6 ↑7</span>' : ''}`;
      v.querySelector('#sc-s').innerHTML = st.got.length ? scaleStaff(ps.slice(0, st.got.length), k, clef) : sigStaff(k, clef, 1);
      const [lo, hi] = range(clef), hl = {}; st.got.forEach(m => hl[m] = OK_C); if (!st.got.length) hl[midiOfP(ps[0])] = '#ffe066';
      v.querySelector('#sc-k').innerHTML = kbd(lo, hi, { labels: 'C', hl });
      v.querySelectorAll('#sc-k .tk').forEach(el => el.onclick = () => {
        if (st.busy) return;
        const m = +el.dataset.m, want = midiOfP(ps[st.got.length]);
        if (m !== want) { seq([{ m, d: 0.4 }], 160); el.classList.add('no'); later(() => el.classList.remove('no'), 400); return; }
        st.got.push(m); seq([{ m, d: 0.6 }], 140); draw(v);
        if (st.got.length === ps.length) {
          st.busy = true; v.querySelector('#sc-s').classList.add('full');
          later(() => playKeys(v, ps, { keep: true, stay: true, gap: 380, then: () => { st.busy = false; starBump(v, st); fresh(); draw(v); } }), 400);
        }
      });
    };
    const bind = v => { if (!st.key) fresh(); draw(v); v.querySelector('#sc-new').onclick = () => { fresh(); draw(v); }; };
    return { html, bind, reset: () => { st.stars = 0; st.key = null; st.busy = false; } };
  }

  /* ---------------- check helpers ---------------- */
  const letterOpts = (ans, pool, n = 4) => shuffle([ans, ...shuffle(pool.filter(x => x !== ans)).slice(0, n - 1)]);
  const bigL = t => `<b class="tw-letter">${A.nice(t)}</b>`;
  const minL = t => `<b class="tw-letter">${A.nice(t)}<small>m</small></b>`;

  /* ======================= GRADE 1: RHYTHM ======================= */
  const g1Short = rowsCard({ stage: 'ab1-rhythm', icon: () => rpic([nt(0.25), nt(0.25)], 0.5) }, [
    { cells: [cell(nt(1), { n: 4 })] },
    { cells: [cell(nt(0.5), { n: 2 }), cell(nt(0.5), { n: 2 })] },
    { cells: [0, 1, 2, 3].map(() => cell(nt(0.25))) },
    { cells: [cell(nt(0.5), { n: 2 }), cell(nt(0.25)), cell(nt(0.25))] }
  ]);
  const g1ShortFill = fillBar(2, 2, 4, [cell(nt(1), { n: 4 }), cell(nt(0.5), { n: 2 }), cell(nt(0.25)), cell(nt(0.5, { rest: true }), { n: 2 }), cell(nt(0.25, { rest: true }))]);
  Object.assign(g1Short, {
    fill: g1ShortFill, tryHTML: () => g1ShortFill.html(), bindTry: v => g1ShortFill.bind(v),
    questions: () => shuffle([{ t: 'count', d: pickOne([1, 2]) }, { t: 'count', d: pickOne([1, 0.5]) }, { t: 'group', g: pickOne(['qq', 'ssss']) }, { t: 'group', g: pickOne(['qq', 'ssss', 'qqqq']) }]),
    render: q => {
      if (q.t === 'count') return { html: qRow(rpic([nt(q.d)], 1.5), `= ? × ${rpic([nt(0.25)], 0.7)}`) + opts([2, 4, 8].map(n => [n, `<b class="tw-letter">${n}</b>`])), ans: q.d / 0.25 };
      const g = { qq: [0.5, 0.5], ssss: [0.25, 0.25, 0.25, 0.25], qqqq: [0.5, 0.5, 0.5, 0.5] }[q.g], tot = g.reduce((a, b) => a + b, 0);
      return { html: qRow(rpic(g.map(d => nt(d)), 1.3), '= ?') + opts([2, 1, 0.5].map(d => [d, rpic([nt(d)], 1.1)])), ans: tot };
    }
  });

  const tieRow = (a, b) => ({ cells: [cell([nt(a, { tie: true }), nt(b)], { n: Math.round((a + b) / (a + b >= 2 ? 1 : 0.5)) }), cell(nt(a + b), { n: Math.round((a + b) / (a + b >= 2 ? 1 : 0.5)) })], join: '<span class="tw-pair">=</span>', eq: '' });
  const g1Ties = rowsCard({ stage: 'ab1-rhythm', icon: () => rpic([nt(1.5)], 0.5) }, [tieRow(2, 1), tieRow(1, 0.5), tieRow(1, 1)]);
  const tieTry = (() => {
    const st = { stars: 0, tgt: null };
    const POOL = [[3, 2], [1.5, 1], [2, 1], [0.75, 0.5], [4, 2]];
    const html = () => `<div class="tw-try"><div class="tw-stars">${stars3(st.stars)}</div><div class="tw-q" id="tt-q"></div>
      <div class="tw-pal" style="--n:4">${[2, 1, 0.5, 0.25].map(d => `<button class="tw-pick" data-tie="${d}" style="--c:${colOf(d)}" aria-label="${d}">${rpic([nt(d)], 1.1, colOf(d))}</button>`).join('')}</div></div>`;
    const draw = (v, add) => {
      const [tot, base] = st.tgt;
      v.querySelector('#tt-q').innerHTML = `${rpic([nt(tot)], 1.5, colOf(tot))}<span class="tw-arrow">=</span>${rpic(add ? [nt(base, { tie: true }), nt(add)] : [nt(base, { tie: true }), { gap: 30 }], 1.5)}`;
    };
    const bind = v => {
      if (!st.tgt) st.tgt = pickOne(POOL);
      draw(v);
      v.querySelectorAll('[data-tie]').forEach(b => b.onclick = () => {
        if (st.busy) return;
        const d = +b.dataset.tie, [tot, base] = st.tgt;
        draw(v, d);
        if (Math.abs(base + d - tot) > 1e-6) { wobble(v.querySelector('#tt-q')); buzz(); later(() => draw(v), 700); return; }
        st.busy = true; v.querySelector('#tt-q').classList.add('full');
        seq([{ m: PITCH, d: tot }, { m: null, d: 0.5 }, { m: PITCH, d: tot }], BPM);
        later(() => { st.busy = false; starBump(v, st); let n; do { n = pickOne(POOL); } while (n === st.tgt); st.tgt = n; draw(v); }, (tot * 2 + 0.5) * beatMs + 300);
      });
    };
    return { html, bind, reset: () => { st.stars = 0; st.tgt = null; st.busy = false; } };
  })();
  Object.assign(g1Ties, {
    fill: tieTry, tryHTML: () => tieTry.html(), bindTry: v => tieTry.bind(v),
    questions: () => shuffle([0, 1, 2, 3].map(() => pickOne([[3, 2, 1], [1.5, 1, 0.5], [0.75, 0.5, 0.25]]))),
    render: ([tot, a, b]) => {
      const wrong = shuffle([[a, a], [a, a * 2], [b, b]].filter(([x, y]) => Math.abs(x + y - tot) > 1e-6)).slice(0, 2);
      const ch = shuffle([[a, b], ...wrong]);
      return { html: qRow(rpic([nt(tot)], 1.6), '= ?') + opts(ch.map(([x, y]) => [`${x}+${y}`, rpic([nt(x, { tie: true }), nt(y)], 1)])), ans: `${a}+${b}` };
    }
  });

  const g1TimeTry = barlineTry(['2/4', '3/4', '4/4']);
  const g1Time = Object.assign({ stage: 'ab1-rhythm', icon: () => '<span class="tw-mini-ts"><b>2</b><b>4</b></span>', fill: g1TimeTry },
    timeWatch([{ ts: '2/4', bars: [[1, 1], [0.5, 0.5, 1], [2]] }, { ts: '3/4', bars: [[1, 1, 1], [2, 1]] }, { ts: '4/4', bars: [[1, 1, 2], [4]] }]),
    { tryHTML: () => g1TimeTry.html(), bindTry: v => g1TimeTry.bind(v), questions: () => [0, 1, 2, 3].map(() => ({})), render: () => qWhichTime(['2/4', '3/4', '4/4']) });

  /* ======================= GRADE 1: PITCH ======================= */
  // clefs: middle C sits between the two staves; both clefs climb with their letters
  const clefSt = { stars: 0, target: null, clef: 'treble', busy: false };
  const g1Clefs = {
    stage: 'ab1-pitch', icon: () => '<span class="tw-mini-clef clef">𝄞𝄢</span>',
    watch: () => {
      // one grand stave: treble above, bass below, and a single middle C on the ledger line they share
      const lines = (y0) => [0, 1, 2, 3, 4].map(k => `<line x1="22" y1="${y0 + k * 10}" x2="236" y2="${y0 + k * 10}" stroke="#1f2a44" stroke-width="1.2"/>`).join('');
      const grand = `<svg class="tw-stave ab-grand-svg" viewBox="0 4 240 152" role="img" style="overflow:visible" aria-label="Middle C between treble and bass clef">
        <path d="M14 20 Q2 50 12 80 Q2 110 14 140" fill="none" stroke="#1f2a44" stroke-width="3"/><line x1="22" y1="20" x2="22" y2="140" stroke="#1f2a44" stroke-width="1.5"/><line x1="236" y1="20" x2="236" y2="140" stroke="#1f2a44" stroke-width="1.2"/>
        ${lines(20)}${lines(100)}
        <text x="24" y="68" font-size="66" class="clef" fill="#1f2a44">𝄞</text><text x="25" y="135" font-size="40" class="clef" fill="#1f2a44">𝄢</text>
        <line x1="146" y1="80" x2="174" y2="80" stroke="#1f2a44" stroke-width="1.4"/>
        <ellipse class="mc" cx="160" cy="80" rx="6.6" ry="4.6" transform="rotate(-20 160 80)" fill="${HI}"/>
        <text x="184" y="85" font-size="15" font-weight="800" fill="${HI}">C</text>
        <path d="M160 72 V62 M156 66 l4 -5 l4 5 M160 88 V98 M156 94 l4 5 l4 -5" stroke="${HI}" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;
      const runs = ['treble', 'bass'].map(c => { const b = N.BOTTOM[c]; return `<div class="ab-run" data-clef="${c}">${staveSVG(c, Array.from({ length: 10 }, (_, k) => ({ idx: b + k, x: 62 + k * 22, k, cls: 'wh', col: k % 2 ? '#e8590c' : '#1971c2' })), { w: 292, top: 8, h: 98 })}<div class="tw-letters">${Array.from({ length: 10 }, (_, k) => `<span data-l="${k}" style="--c:${k % 2 ? '#e8590c' : '#1971c2'}">${nameOf(b + k)}</span>`).join('')}</div><button class="btn tw-play" data-climb="${c}" aria-label="Play">▶</button></div>`; }).join('');
      return `<div class="tw-watch"><div class="ab-midc"><div class="ab-grand">${grand}</div><button class="btn tw-play" id="mc-play" aria-label="Middle C">▶ C</button></div>${runs}</div>`;
    },
    bindWatch: v => {
      v.querySelector('#mc-play').onclick = () => { clearTimers(); seq([{ m: 60, d: 2 }]); v.querySelectorAll('.mc').forEach(e => { e.classList.add('lit'); later(() => e.classList.remove('lit'), 1500); }); };
      v.querySelectorAll('[data-climb]').forEach(btn => btn.onclick = () => {
        clearTimers(); const c = btn.dataset.climb, b = N.BOTTOM[c], box = v.querySelector(`[data-clef="${c}"]`), gap = 420;
        seq(Array.from({ length: 10 }, (_, k) => ({ m: K.midiOf(b + k), d: 1 })), 60000 / gap);
        for (let k = 0; k < 10; k++) later(() => { box.querySelectorAll('.lit').forEach(e => e.classList.remove('lit')); box.querySelector(`.wh[data-h="${k}"]`).classList.add('lit'); box.querySelector(`[data-l="${k}"]`).classList.add('lit'); }, k * gap);
        later(() => box.querySelectorAll('.lit').forEach(e => e.classList.remove('lit')), 10 * gap);
      });
    },
    // Try: the clef swaps each time – find the letter on that clef
    tryHTML: () => `<div class="tw-try"><div class="tw-stars">${stars3(clefSt.stars)}</div><div class="tw-target"><span class="tw-big-letter" id="cl-t"></span><span class="tw-arrow">→</span><span class="tw-qm">👆</span></div><div class="tw-explore" id="cl-box"></div><div class="tw-tapped" id="cl-tap"></div></div>`,
    bindTry: v => {
      const RNG = { treble: [27, 40], bass: [15, 29] };
      const fresh = () => { clefSt.clef = clefSt.clef === 'treble' ? 'bass' : 'treble'; const [lo, hi] = RNG[clefSt.clef]; clefSt.target = nameOf(lo + Math.floor(Math.random() * (hi - lo + 1))); };
      const draw = head => {
        v.querySelector('#cl-t').textContent = clefSt.target;
        v.querySelector('#cl-box').innerHTML = staveSVG(clefSt.clef, head ? [head] : [], { w: 200, zones: RNG[clefSt.clef], top: 14, h: 94 });
        v.querySelectorAll('.sz').forEach(z => z.onclick = () => {
          if (clefSt.busy) return;
          const idx = +z.dataset.z, name = nameOf(idx), ok = name === clefSt.target;
          K.blip(K.midiOf(idx), 1, 90); draw({ idx, x: 120, col: ok ? OK_C : NO_C });
          const t = v.querySelector('#cl-tap'); t.textContent = name; t.className = 'tw-tapped ' + (ok ? 'ok' : 'no');
          if (ok) { clefSt.busy = true; starBump(v, clefSt); later(() => { clefSt.busy = false; fresh(); draw(); t.textContent = ''; }, 1100); }
        });
      };
      if (!clefSt.target) fresh();
      draw();
    },
    reset: () => { clefSt.stars = 0; clefSt.target = null; clefSt.busy = false; },
    questions: () => [0, 1, 2, 3].map((_, i) => ({ clef: i % 2 ? 'bass' : 'treble' })),
    render: q => {
      const b = N.BOTTOM[q.clef], idx = pickOne([...Array.from({ length: 9 }, (_, k) => b + k), b - 2, b - 1, b + 9, b + 10]);
      return { html: qRow(staveSVG(q.clef, [{ idx, x: 130 }], { w: 200, top: 10, h: 98 }), '?') + opts('CDEFGAB'.split('').map(L => [L, `<b class="tw-letter">${L}</b>`]), 7), ans: nameOf(idx) };
    }
  };

  // sharps, flats and naturals on the keyboard
  const ACC = { '#': '♯', b: '♭', n: '♮' };
  const accStaff = (p, acc, clef, col) => N.staff({ clef, notes: [{ p, d: 2, acc, col }], minWidth: 110, scale: 1.25 });
  const accSt = { stars: 0, q: null, busy: false };
  const accPool = clef => {
    const o = clef === 'bass' ? 3 : 4;
    return [['F', '#'], ['C', '#'], ['G', '#'], ['B', 'b'], ['E', 'b'], ['A', 'b'], ['D', '#'], ['G', 'b'], ['F', 'n'], ['B', 'n']].map(([L, a]) => ({ p: L + (a === 'n' ? '' : a) + o, L, a, o }));
  };
  const g1Acc = {
    stage: 'ab1-pitch', icon: () => '<b class="tw-letter">♯♭♮</b>',
    watch: () => `<div class="tw-watch"><div class="ab-acc-row"><div class="ab-staff" id="ac-s"></div><div class="ab-arrow" id="ac-a"></div></div><div class="ab-kbd" id="ac-k">${kbd(...(ownClef() === 'bass' ? [48, 60] : [60, 72]), { labels: 'all' })}</div></div>
      <div class="tw-go">${['#', 'b', 'n'].map(a => `<button class="btn big" data-acc="${a}" aria-label="${a}"><b class="tw-letter">${ACC[a]}</b> ▶</button>`).join(' ')}</div>`,
    bindWatch: v => {
      const clef = ownClef(), o = clef === 'bass' ? 3 : 4;
      const DEMO = { '#': [['F' + o, null], ['F#' + o, '#'], '→'], b: [['B' + o, null], ['Bb' + o, 'b'], '←'], n: [['F#' + o, '#'], ['F' + o, 'n'], '←'] };
      v.querySelector('#ac-s').innerHTML = accStaff('F' + o, null, clef);
      v.querySelectorAll('[data-acc]').forEach(btn => btn.onclick = () => {
        clearTimers(); clearKeys(v);
        const [[p1, a1], [p2, a2], arrow] = DEMO[btn.dataset.acc];
        v.querySelector('#ac-s').innerHTML = accStaff(p1, a1 || undefined, clef); v.querySelector('#ac-a').textContent = '';
        seq([{ m: midiOfP(p1), d: 1 }, { m: null, d: 0.4 }, { m: midiOfP(p2), d: 1.5 }], 70);
        lightKey(v, midiOfP(p1));
        later(() => { clearKeys(v); lightKey(v, midiOfP(p2)); v.querySelector('#ac-s').innerHTML = accStaff(p2, a2, clef, HI); v.querySelector('#ac-a').textContent = arrow; }, 1.4 * 60000 / 70);
      });
    },
    tryHTML: () => `<div class="tw-try"><div class="tw-stars">${stars3(accSt.stars)}</div><div class="ab-staff" id="at-s"></div><div class="ab-kbd" id="at-k"></div></div>`,
    bindTry: v => {
      const clef = ownClef(), [lo, hi] = clef === 'bass' ? [48, 60] : [60, 72];
      const fresh = () => { accSt.q = pickOne(accPool(clef)); };
      const draw = () => {
        const q = accSt.q;
        v.querySelector('#at-s').innerHTML = accStaff(q.p, q.a, clef);
        v.querySelector('#at-k').innerHTML = kbd(lo, hi, { labels: 'C' });
        v.querySelectorAll('#at-k .tk').forEach(el => el.onclick = () => {
          if (accSt.busy) return;
          const m = +el.dataset.m, ok = m === midiOfP(q.p);
          seq([{ m, d: 1 }], 110);
          el.classList.add(ok ? 'ok' : 'no');
          if (!ok) { later(() => el.classList.remove('no'), 500); return; }
          accSt.busy = true; starBump(v, accSt);
          later(() => { accSt.busy = false; let n; do { n = pickOne(accPool(clef)); } while (n.p === q.p); accSt.q = n; draw(); }, 1000);
        });
      };
      if (!accSt.q) fresh();
      draw();
    },
    reset: () => { accSt.stars = 0; accSt.q = null; accSt.busy = false; },
    questions: () => [0, 1, 2, 3].map(() => pickOne(accPool(ownClef()))),
    render: q => {
      const clef = ownClef(), [lo, hi] = clef === 'bass' ? [48, 60] : [60, 72], right = midiOfP(q.p);
      const ch = shuffle([...new Set([right, right + 1, right - 1].filter(m => m >= lo && m <= hi))]).slice(0, 3);
      if (!ch.includes(right)) ch[0] = right;
      return { html: qRow(accStaff(q.p, q.a, clef), '?') + opts(shuffle(ch).map(m => [m, kbd(lo, hi, { small: true, hl: { [m]: HI } })]), 1), ans: right };
    }
  };

  /* ======================= GRADE 1 & 2 & 3: KEYS ======================= */
  // Watch: a scale climbs the keyboard; tones and semitones light up underneath
  // what a semitone and a tone are, on a little keyboard (and the 3-semitone step in harmonic minor)
  const STEP_DEMO = { S: [[60, 61], [66, 67], [64, 65], [71, 72]], T: [[60, 62], [64, 66], [70, 72]], A: [[65, 68]] };
  // the step pattern of a scale, with the semitones picked out: e.g. major = semitones between 3–4 and 7–8
  const patRow = (name, pat) => {
    const semis = pat.map((x, i) => x === 'S' ? `${i + 1}–${i + 2}` : null).filter(Boolean);
    return `<div class="ab-pat"><b>${name}</b><span class="ab-pat-line">${pat.map((x, i) => `<em>${i + 1}</em><u class="${x === 'S' ? 'semi' : x === 'T½' ? 'aug' : ''}">${x}</u>`).join('')}<em>8</em></span><small>S between <b>${semis.join('</b> and <b>')}</b></small></div>`;
  };
  const stepExplainer = aug => `<div class="ab-stepx">
      <div class="ab-kbd" id="sx-k">${kbd(60, 72, { labels: 'all' })}</div>
      <div class="ab-stepx-rows">
        <button class="ab-sx semi" data-sx="S"><b>S</b><span>semitone = the very next key, black or white, up or down<br><small>e.g. C→C♯ · F♯→G · E→F · B→C (E–F and B–C have no black key between)</small></span><i>▶</i></button>
        <button class="ab-sx" data-sx="T"><b>T</b><span>tone = 2 semitones<br><small>e.g. C→D · E→F♯ · B♭→C (skip one key)</small></span><i>▶</i></button>
        ${aug ? '<button class="ab-sx aug" data-sx="A"><b>T½</b><span>tone and a half = 3 semitones<br><small>F→G♯ in A harmonic minor</small></span><i>▶</i></button>' : ''}
        ${patRow('major', TS_MAJ)}${aug ? patRow('natural minor', ['T', 'S', 'T', 'T', 'S', 'T', 'T']) + patRow('harmonic minor', ['T', 'S', 'T', 'T', 'S', 'T½', 'S']) : ''}
      </div></div>`;
  function bindStepExplainer(v) {
    v.querySelectorAll('[data-sx]').forEach(b => b.onclick = () => {
      clearTimers(); unlock(); const box = v.querySelector('#sx-k');
      box.querySelectorAll('.tk').forEach(k => k.classList.remove('on', 'ok', 'pass'));
      v.querySelectorAll('.ab-sx.on').forEach(e => e.classList.remove('on')); b.classList.add('on');
      const pairs = STEP_DEMO[b.dataset.sx], gap = 600; let t = 0; const notes = [];
      pairs.forEach(([a, c]) => {
        notes.push({ m: a, d: 1 }, { m: c, d: 1 }, { m: null, d: 0.6 });
        const t0 = t;
        later(() => { box.querySelectorAll('.tk').forEach(k => k.classList.remove('on', 'ok', 'pass')); box.querySelector(`.tk[data-m="${a}"]`).classList.add('on'); }, t0);
        later(() => { for (let m = a + 1; m < c; m++) box.querySelector(`.tk[data-m="${m}"]`).classList.add('pass'); box.querySelector(`.tk[data-m="${c}"]`).classList.add('ok'); }, t0 + gap);
        t += 2.6 * gap;
      });
      seq(notes, 60000 / gap);
      later(() => { box.querySelectorAll('.tk').forEach(k => k.classList.remove('on', 'ok', 'pass')); b.classList.remove('on'); }, t + 300);
    });
  }
  function scaleWatch(keys, o = {}) {   // keys: [[tonic, mode, label]]
    return {
      watch: () => `${o.explain ? stepExplainer(o.aug) : ''}<div class="tw-watch"><div class="ab-staff" id="sw-s"></div><div class="ab-kbd" id="sw-k"></div><div class="ab-ts" id="sw-ts"></div></div>
        <div class="tw-go ab-keys">${keys.map(([t, mode, lab], i) => `<button class="btn big" data-sc="${i}" aria-label="${t} ${mode}"><b>${lab || A.nice(t)}</b> ▶</button>`).join(' ')}</div>`,
      bindWatch: v => {
        if (o.explain) bindStepExplainer(v);
        const clef = ownClef(), [lo, hi] = range(clef);
        const show = i => {
          const [t, mode] = keys[i], down = mode === 'melodic', ps = scaleOf(t, mode, clef, down), k = keyK(t, mode);
          const ms = ps.map(midiOfP), steps = ms.slice(1).map((m, j) => Math.abs(m - ms[j]));
          v.querySelector('#sw-s').innerHTML = withSteps(scaleStaff(ps, k, clef, { scale: down ? 0.8 : 0.95 }), steps, ps.map((_, i) => i < 8 ? i + 1 : 15 - i));
          v.querySelector('#sw-k').innerHTML = kbd(lo, hi, { labels: 'C' });
          v.querySelector('#sw-ts').innerHTML = '';
          return ps;
        };
        show(0);
        v.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => {
          const ps = show(+b.dataset.sc);
          playKeys(v, ps, { gap: 480, each: j => { v.querySelectorAll('.ab-stp.lit').forEach(e => e.classList.remove('lit')); const s = v.querySelector(`.ab-stp[data-st="${j - 1}"]`); if (s) s.classList.add('lit'); } });
        });
      }
    };
  }
  const triadStaff = (t, mode, clef) => { const ps = scaleOf(t, mode === 'major' ? 'major' : 'natural', clef), k = keyK(t, mode); return N.staff({ clef, key: k, notes: [{ p: ps[0], d: 2, chord: [ps[0], ps[2], ps[4]], acc: A.accFor(ps[0], k) }], minWidth: 120, scale: 1.2 }); };

  const g1Keys = Object.assign({ stage: 'ab1-keys', icon: () => '<b class="tw-letter">♯</b>' }, scaleWatch([['C', 'major'], ['G', 'major'], ['D', 'major'], ['F', 'major']], { explain: true }));
  const g1KeysTry = scaleTry([['C', 'major'], ['G', 'major'], ['D', 'major'], ['F', 'major']]);
  Object.assign(g1Keys, {
    fill: g1KeysTry, tryHTML: () => g1KeysTry.html(), bindTry: v => g1KeysTry.bind(v),
    questions: () => shuffle([{ t: 'sig' }, { t: 'sig' }, { t: 'triad' }, { t: 'triad' }]).map(q => Object.assign(q, { key: pickOne(['C', 'G', 'D', 'F']) })),
    render: q => {
      const clef = ownClef(), vis = q.t === 'sig' ? sigStaff(A.MAJK[q.key], clef) : triadStaff(q.key, 'major', clef);
      return { html: qRow(vis, '?') + opts(['C', 'G', 'D', 'F'].map(t => [t, bigL(t)])), ans: q.key };
    }
  });

  // Grade 2: minor keys share a key signature with their relative major
  const PAIRS2 = [['C', 'A'], ['G', 'E'], ['F', 'D']];
  const g2Minor = Object.assign({ stage: 'ab2-keys', icon: () => '<b class="tw-letter">A<small>m</small></b>' },
    scaleWatch([['C', 'major'], ['A', 'natural', 'A<small>m</small>'], ['A', 'harmonic', 'A<small>m</small> ↑7'], ['G', 'major'], ['E', 'harmonic', 'E<small>m</small> ↑7'], ['F', 'major'], ['D', 'harmonic', 'D<small>m</small> ↑7']], { explain: true, aug: true }));
  const g2MinorTry = scaleTry([['A', 'harmonic'], ['E', 'harmonic'], ['D', 'harmonic'], ['Bb', 'major'], ['Eb', 'major']]);
  Object.assign(g2Minor, {
    fill: g2MinorTry, tryHTML: () => g2MinorTry.html(), bindTry: v => g2MinorTry.bind(v),
    questions: () => shuffle([{ t: 'rel' }, { t: 'rel' }, { t: 'sig' }, { t: 'sig' }]),
    render: q => {
      const clef = ownClef();
      if (q.t === 'rel') { const [maj, min] = pickOne(PAIRS2); return { html: qRow(`${sigStaff(A.MAJK[maj], clef, 1)}${bigL(maj)}`, '⇄ ?') + opts(letterOpts(min, ['A', 'E', 'D', 'B', 'G']).map(t => [t, minL(t)])), ans: min }; }
      const t = pickOne(['Bb', 'Eb', 'F', 'G', 'D']);
      return { html: qRow(sigStaff(A.MAJK[t], clef), '?') + opts(letterOpts(t, ['C', 'G', 'D', 'F', 'Bb', 'Eb']).map(x => [x, bigL(x)])), ans: t };
    }
  });

  // Grade 3: the order of sharps and flats; melodic minor goes up one way and down another
  const g3Keys = {
    stage: 'ab3-keys', icon: () => '<b class="tw-letter">♯♯♯</b>',
    watch: () => `<div class="tw-watch"><div class="ab-sigrow"><div class="ab-staff" id="k3-s"></div><div class="ab-keyname" id="k3-n"></div></div></div>
      <div class="tw-go"><button class="btn big" data-ord="1" aria-label="Sharps"><b class="tw-letter">♯</b> ▶</button> <button class="btn big" data-ord="-1" aria-label="Flats"><b class="tw-letter">♭</b> ▶</button></div>
      <div class="tw-watch"><div class="ab-staff" id="sw-s"></div><div class="ab-kbd" id="sw-k"></div><div class="ab-ts" id="sw-ts"></div></div>
      <div class="tw-go ab-keys"><button class="btn big" data-sc="0" aria-label="Melodic minor"><b>A<small>m</small> ↑6 ↑7 ↓</b> ▶</button></div>`,
    bindWatch: v => {
      const clef = ownClef();
      const MAJ = { 1: 'G', 2: 'D', 3: 'A', 4: 'E', '-1': 'F', '-2': 'Bb', '-3': 'Eb', '-4': 'Ab' }, MIN = { 1: 'E', 2: 'B', 3: 'F#', 4: 'C#', '-1': 'D', '-2': 'G', '-3': 'C', '-4': 'F' };
      const showK = k => { v.querySelector('#k3-s').innerHTML = sigStaff(k, clef, 1.1); v.querySelector('#k3-n').innerHTML = k ? `${bigL(MAJ[k])} <span class="ab-or">⇄</span> ${minL(MIN[k])}` : `${bigL('C')} <span class="ab-or">⇄</span> ${minL('A')}`; };
      showK(0);
      v.querySelectorAll('[data-ord]').forEach(b => b.onclick = () => {
        clearTimers(); const s = +b.dataset.ord;
        [1, 2, 3, 4].forEach((n, i) => later(() => {
          showK(n * s); const tonic = MAJ[n * s], ps = scaleOf(tonic, 'major', clef);
          seq([{ m: midiOfP(ps[0]), d: 1.2, chord: [midiOfP(ps[2]), midiOfP(ps[4])] }], 70);
        }, i * 1500));
      });
      const sw = scaleWatch([['A', 'melodic']]); sw.bindWatch(v);
    },
    // Try: a key signature appears – tap the major key's home note
    tryHTML: () => `<div class="tw-try"><div class="tw-stars">${stars3(k3St.stars)}</div><div class="tw-q"><div class="ab-staff" id="k3t-s"></div><span class="tw-arrow">→</span><span class="tw-qm">🏠 👆</span></div><div class="ab-kbd" id="k3t-k"></div><div class="tw-tapped" id="k3t-n"></div></div>`,
    bindTry: v => {
      const clef = ownClef(), [lo, hi] = range(clef), MAJS = ['G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab'];
      const draw = () => {
        v.querySelector('#k3t-s').innerHTML = sigStaff(A.MAJK[k3St.key], clef, 1.1);
        v.querySelector('#k3t-k').innerHTML = kbd(lo, hi, { labels: 'C' });
        v.querySelectorAll('#k3t-k .tk').forEach(el => el.onclick = () => {
          if (k3St.busy) return;
          const m = +el.dataset.m, ok = ((m - midiOfP(k3St.key + '4')) % 12 + 12) % 12 === 0;
          el.classList.add(ok ? 'ok' : 'no');
          if (!ok) { seq([{ m, d: 0.5 }], 140); later(() => el.classList.remove('no'), 500); return; }
          k3St.busy = true; v.querySelector('#k3t-n').innerHTML = bigL(k3St.key);
          const ps = A.spell(k3St.key, 4, A.SCALES.major).map(midiOfP).map(x => x + (m - midiOfP(k3St.key + '4')));
          seq([{ m: ps[0], d: 1, chord: [ps[2], ps[4]] }], 80);
          later(() => { k3St.busy = false; starBump(v, k3St); let n; do { n = pickOne(MAJS); } while (n === k3St.key); k3St.key = n; v.querySelector('#k3t-n').innerHTML = ''; draw(); }, 1200);
        });
      };
      if (!k3St.key) k3St.key = pickOne(MAJS);
      draw();
    },
    reset: () => { k3St.stars = 0; k3St.key = null; k3St.busy = false; },
    questions: () => shuffle([{ t: 'maj' }, { t: 'maj' }, { t: 'min' }, { t: 'min' }]),
    render: q => {
      const clef = ownClef(), k = pickOne([1, 2, 3, 4, -1, -2, -3, -4]);
      const MAJ = { 1: 'G', 2: 'D', 3: 'A', 4: 'E', '-1': 'F', '-2': 'Bb', '-3': 'Eb', '-4': 'Ab' }, MIN = { 1: 'E', 2: 'B', 3: 'F#', 4: 'C#', '-1': 'D', '-2': 'G', '-3': 'C', '-4': 'F' };
      if (q.t === 'maj') return { html: qRow(sigStaff(k, clef), '?') + opts(letterOpts(MAJ[k], Object.values(MAJ)).map(t => [t, bigL(t)])), ans: MAJ[k] };
      return { html: qRow(sigStaff(k, clef), '?') + opts(letterOpts(MIN[k], Object.values(MIN)).map(t => [t, minL(t)])), ans: MIN[k] };
    }
  };
  const k3St = { stars: 0, key: null, busy: false };

  /* ======================= GRADE 2: RHYTHM ======================= */
  const legendG2 = () => `<div class="ab-legend">${[[4, 1], [2, 2], [8, 0.5]].map(([b, d]) => `<span class="ab-leg">${tsig('?', b)}<span class="tw-arrow">=</span>${rpic([nt(d)], 0.8, colOf(d))}</span>`).join('')}</div>`;
  const g2Time = Object.assign({ stage: 'ab2-rhythm', icon: () => '<span class="tw-mini-ts"><b>3</b><b>2</b></span>' },
    timeWatch([{ ts: '2/2', bars: [[2, 2], [4]] }, { ts: '3/2', bars: [[2, 2, 2], [4, 2]] }, { ts: '4/2', bars: [[2, 2, 2, 2]] }, { ts: '3/8', bars: [[0.5, 0.5, 0.5], [1, 0.5], [1.5]] }], legendG2));
  const g2TimeTry = barlineTry(['2/2', '3/2', '4/2', '3/8']);
  Object.assign(g2Time, {
    fill: g2TimeTry, tryHTML: () => g2TimeTry.html(), bindTry: v => g2TimeTry.bind(v),
    questions: () => shuffle([{ t: 'which' }, { t: 'which' }, { t: 'bottom' }, { t: 'bottom' }]),
    render: q => {
      if (q.t === 'which') return qWhichTime(['2/2', '3/2', '4/2', '3/8', '2/4', '3/4']);
      const [b, d] = pickOne([[4, 1], [2, 2], [8, 0.5]]);
      return { html: qRow(tsig('?', b, 'big'), '= ?') + opts([1, 2, 0.5].map(x => [x, rpic([nt(x)], 1.1)])), ans: d };
    }
  });

  const T3 = (o = {}) => [nt(1 / 3, Object.assign({ trip: true }, o)), nt(1 / 3), nt(1 / 3)];
  const g2Trip = rowsCard({ stage: 'ab2-rhythm', icon: () => '<b class="tw-letter">³</b>' }, [
    { cells: [cell(nt(1)), cell(nt(1))] },
    { cells: [cell([nt(0.5), nt(0.5)]), cell([nt(0.5), nt(0.5)])] },
    { cells: [cell(T3(), { d: 1 }), cell(T3(), { d: 1 })] },
    { cells: [cell(T3(), { d: 1 }), cell([nt(0.5), nt(0.5)]), cell(nt(1)), cell(T3(), { d: 1 })] }
  ]);
  const g2TripFill = fillBar(2, 2, 4, [cell(nt(1)), cell([nt(0.5), nt(0.5)]), cell(T3(), { d: 1 }), cell(nt(2))]);
  Object.assign(g2Trip, {
    fill: g2TripFill, tryHTML: () => g2TripFill.html(), bindTry: v => g2TripFill.bind(v),
    questions: () => shuffle([{ g: 'trip' }, { g: 'trip' }, { g: 'three' }, { g: 'two' }]),
    render: q => {
      const g = q.g === 'trip' ? T3() : q.g === 'three' ? [nt(0.5), nt(0.5), nt(0.5)] : [nt(0.5), nt(0.5)];
      const ans = q.g === 'three' ? 1.5 : 1;
      return { html: qRow(rpic(g, 1.4, null, { beatLen: q.g === 'three' ? 1.5 : 1 }), '= ?') + opts([1, 1.5, 2].map(d => [d, rpic([nt(d)], 1.1)])), ans };
    }
  });

  /* ======================= GRADE 3: RHYTHM ======================= */
  const legendG3 = () => `<div class="ab-legend">${[[6, 2], [9, 3], [12, 4]].map(([t, n]) => `<span class="ab-leg">${tsig(t, 8)}<span class="tw-arrow">=</span><b class="tw-letter">${n}×</b>${rpic([nt(1.5)], 0.75, colOf(1.5))}</span>`).join('')}</div>`;
  const g3Comp = Object.assign({ stage: 'ab3-rhythm', icon: () => '<span class="tw-mini-ts"><b>6</b><b>8</b></span>' },
    timeWatch([{ ts: '6/8', bars: [[0.5, 0.5, 0.5, 0.5, 0.5, 0.5], [1.5, 1.5], [1, 0.5, 1.5]] }, { ts: '9/8', bars: [[1.5, 1.5, 1.5], [3, 1.5]] }, { ts: '12/8', bars: [[1.5, 1.5, 1.5, 1.5], [3, 3]] }], legendG3));
  const g3CompTry = barlineTry(['6/8', '9/8', '12/8']);
  Object.assign(g3Comp, {
    fill: g3CompTry, tryHTML: () => g3CompTry.html(), bindTry: v => g3CompTry.bind(v),
    questions: () => shuffle([{ t: 'which' }, { t: 'which' }, { t: 'beats' }, { t: 'beats' }]),
    render: q => {
      if (q.t === 'which') return qWhichTime(['6/8', '9/8', '12/8', '2/4']);
      const [t, n] = pickOne([[6, 2], [9, 3], [12, 4]]);
      return { html: qRow(tsig(t, 8, 'big'), `? × ${rpic([nt(1.5)], 0.8)}`) + opts([2, 3, 4].map(x => [x, `<span class="tw-dots">${'●'.repeat(x)}</span>`])), ans: n };
    }
  });
  const g3Demi = rowsCard({ stage: 'ab3-rhythm', icon: () => rpic([nt(0.125), nt(0.125)], 0.5) }, [
    { cells: [cell(nt(0.5), { n: 4 })] },
    { cells: [cell(nt(0.25), { n: 2 }), cell(nt(0.25), { n: 2 })] },
    { cells: [0, 1, 2, 3].map(() => cell(nt(0.125))) },
    { cells: [cell(nt(0.25), { n: 2 }), cell(nt(0.125)), cell(nt(0.125))] }
  ], { bpm: 40 });
  const g3DemiFill = fillBar(1, 1, 4, [cell(nt(0.5), { n: 4 }), cell(nt(0.25), { n: 2 }), cell(nt(0.125)), cell(nt(0.75), { n: 6 })]);
  Object.assign(g3Demi, {
    fill: g3DemiFill, tryHTML: () => g3DemiFill.html(), bindTry: v => g3DemiFill.bind(v),
    questions: () => shuffle([0, 1, 2, 3].map(() => pickOne([[0.25, 2], [0.5, 4], [1, 8]]))),
    render: ([d, n]) => ({ html: qRow(rpic([nt(d)], 1.5), `= ? × ${rpic([nt(0.125)], 0.7)}`) + opts([2, 4, 8].map(x => [x, `<b class="tw-letter">${x}</b>`])), ans: n })
  });

  /* ======================= GRADE 3: INTERVALS ======================= */
  const IV = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
  const ivStaff = (lo, hi, clef, col) => N.staff({ clef, notes: [{ p: lo, d: 2 }, { p: hi, d: 2, col: col || HI }, { p: lo, d: 2, chord: [lo, hi], col: col || HI }], minWidth: 200, scale: 1.1 });
  const shiftOct = (p, clef) => clef === 'bass' ? p.replace(/(\d)$/, m => +m - 2) : p;
  const ivSt = { stars: 0, q: null, busy: false };
  const g3Int = {
    stage: 'ab3-intervals', icon: () => '<b class="tw-letter">5<small>th</small></b>',
    watch: () => `<div class="tw-watch"><div class="ab-staff" id="iv-s"></div><div class="tw-letters" id="iv-l"></div><div class="ab-kbd" id="iv-k"></div></div>
      <div class="tw-go ab-keys">${[2, 3, 4, 5, 6, 7, 8].map(n => `<button class="btn big ${[4, 5, 8].includes(n) ? 'perf' : ''}" data-iv="${n}" aria-label="${n}"><b>${n}</b></button>`).join('')}</div>
      <div class="tw-go ab-keys"><button class="btn" data-mm="E4" aria-label="major 3rd"><b>3</b> 😀</button><button class="btn" data-mm="Eb4" aria-label="minor 3rd"><b>♭3</b> 😢</button><button class="btn" data-mm="A4" aria-label="major 6th"><b>6</b> 😀</button><button class="btn" data-mm="Ab4" aria-label="minor 6th"><b>♭6</b> 😢</button></div>`,
    bindWatch: v => {
      const clef = ownClef(), [lo, hi] = clef === 'bass' ? [36, 50] : [60, 74];
      const show = (top, n, quiet) => {
        const a = shiftOct('C4', clef), b = shiftOct(top, clef);
        v.querySelector('#iv-s').innerHTML = ivStaff(a, b, clef);
        v.querySelector('#iv-l').innerHTML = IV.slice(0, n).map((p, k) => `<span data-l="${k}" style="--c:${k === 0 || k === n - 1 ? HI : '#868e96'}">${k + 1}<small>${p[0]}</small></span>`).join('');
        v.querySelector('#iv-k').innerHTML = kbd(lo, hi, { labels: 'C' });
        if (quiet) return;
        clearTimers(); const ma = midiOfP(a), mb = midiOfP(b);
        seq([{ m: ma, d: 1 }, { m: mb, d: 1 }, { m: ma, d: 2, chord: [mb] }], 80);
        lightKey(v, ma); later(() => lightKey(v, mb), 750);
        IV.slice(0, n).forEach((_, k) => later(() => { const e = v.querySelector(`#iv-l [data-l="${k}"]`); if (e) e.classList.add('lit'); }, k * 180));
      };
      v.querySelectorAll('[data-iv]').forEach(b => b.onclick = () => { const n = +b.dataset.iv; show(IV[n - 1], n); });
      v.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => show(b.dataset.mm, b.dataset.mm[0] === 'E' ? 3 : 6));
      show('G4', 5, true);
    },
    // Try: a starting note and a number – tap the top note
    tryHTML: () => `<div class="tw-try"><div class="tw-stars">${stars3(ivSt.stars)}</div><div class="tw-q"><div class="ab-staff" id="it-s"></div><span class="tw-arrow">+</span><b class="tw-big-letter" id="it-n"></b></div><div class="ab-kbd" id="it-k"></div></div>`,
    bindTry: v => {
      const clef = ownClef(), [lo, hi] = clef === 'bass' ? [36, 55] : [60, 79];
      const STARTS = ['C4', 'D4', 'F4', 'G4'];
      const fresh = () => { ivSt.q = { s: pickOne(STARTS), n: pickOne([2, 3, 4, 5, 6, 7, 8]) }; };
      const draw = () => {
        const s = shiftOct(ivSt.q.s, clef);
        v.querySelector('#it-s').innerHTML = N.staff({ clef, notes: [{ p: s, d: 2 }], minWidth: 100, scale: 1.1 });
        v.querySelector('#it-n').textContent = ivSt.q.n;
        v.querySelector('#it-k').innerHTML = kbd(lo, hi, { labels: 'C', hl: { [midiOfP(s)]: '#ffe066' } });
        v.querySelectorAll('#it-k .tk').forEach(el => el.onclick = () => {
          if (ivSt.busy) return;
          const m = +el.dataset.m, d = N.diat(s) + ivSt.q.n - 1, want = N.midi(N.fromDiat(d));
          if (m !== want) { seq([{ m, d: 0.5 }], 140); el.classList.add('no'); later(() => el.classList.remove('no'), 500); return; }
          ivSt.busy = true; el.classList.add('ok');
          v.querySelector('#it-s').innerHTML = ivStaff(s, N.fromDiat(d), clef, OK_C);
          seq([{ m: midiOfP(s), d: 1 }, { m, d: 1 }, { m: midiOfP(s), d: 1.5, chord: [m] }], 90);
          later(() => { ivSt.busy = false; starBump(v, ivSt); fresh(); draw(); }, 2600);
        });
      };
      if (!ivSt.q) fresh();
      draw();
    },
    reset: () => { ivSt.stars = 0; ivSt.q = null; ivSt.busy = false; },
    questions: () => [0, 1, 2, 3].map(() => ({ s: pickOne(['C4', 'D4', 'E4', 'F4', 'G4']), n: pickOne([2, 3, 4, 5, 6, 7, 8]) })),
    render: q => {
      const clef = ownClef(), s = shiftOct(q.s, clef), top = N.fromDiat(N.diat(s) + q.n - 1);
      return { html: qRow(ivStaff(s, top, clef), '?') + opts([2, 3, 4, 5, 6, 7, 8].map(n => [n, `<b class="tw-letter">${n}</b>`]), 7), ans: q.n };
    }
  };

  /* ======================= TERMS (one card per grade) ======================= */
  const tune = (bpm, o = {}) => [0, 2, 4, 5, 7, 5, 4, 2].slice(0, o.n || 6).map((s, i) => ({ m: 67 + s, d: o.d ? o.d(i) : 1, vol: o.vol ? o.vol(i) : 0.45, stacc: o.stacc }));
  // play on a real wind instrument: the pupil's own (if it's a wind instrument), otherwise a clarinet
  const WIND = { 'my-flute': ['flute', 72], 'my-clarinet': ['clarinet', 67], 'my-sax': ['alto_sax', 67], 'my-trumpet': ['trumpet', 67], 'my-horn': ['french_horn', 60], 'my-trombone': ['trombone', 53], 'my-tuba': ['tuba', 41] };
  function windPlay(make, bpm) {
    const [inst, base] = WIND[Content.cfg.myInst] || ['clarinet', 67];
    unlock(); clearTimers();
    try { Sound.load(inst).then(ok => Sound.parts([make(base)], bpm, ok ? { inst } : {})); } catch (e) { /* ignore */ }
  }

  // demonstrations that play exactly what the picture shows, on a real wind instrument, lighting each note as it sounds
  const DEMOS = {
    stacc: { notes: [['G4', 1, { stacc: 1 }], ['A4', 1, { stacc: 1 }], ['B4', 1, { stacc: 1 }]] },
    slur: { notes: [['E4', 1], ['F4', 1], ['G4', 1]], slur: true },
    accent: { notes: [['G4', 1], ['G4', 1, { accent: 1 }], ['G4', 1], ['G4', 1, { accent: 1 }]] },
    repeat: { notes: [['G4', 1], ['A4', 1]], repeat: true }
  };
  function demoPic(key, hi = -1) {
    const D = DEMOS[key];
    const notes = D.notes.map(([p, d, o], i) => Object.assign({ p, d }, o || {}, i === hi ? { col: HI } : {}));
    if (D.repeat) notes.push({ repEnd: 1 });
    const sv = N.staff({ clef: 'treble', notes, minWidth: D.notes.length > 3 ? 180 : 150, scale: 1 });
    return D.slur ? sv.replace('</svg>', `<path d="M60 92 Q96 108 132 92" stroke="${hi >= 0 ? HI : '#1f2a44'}" stroke-width="2" fill="none"/></svg>`) : sv;
  }
  const TREBLE_WIND = { 'my-flute': 'flute', 'my-clarinet': 'clarinet', 'my-sax': 'alto_sax', 'my-trumpet': 'trumpet', 'my-horn': 'french_horn', 'my-trombone': 'trombone', 'my-tuba': 'trombone' };
  function windDemo(key, el) {
    const D = DEMOS[key], inst = TREBLE_WIND[Content.cfg.myInst] || 'clarinet', bpm = 92, beat = 60 / bpm;
    const order = D.repeat ? [...D.notes.keys(), ...D.notes.keys()] : [...D.notes.keys()];   // a repeat plays it twice
    const art = el && el.querySelector('.ab-art');
    unlock(); clearTimers();
    const go = ok => {
      let t = 0;
      order.forEach((i, k) => {
        const [p, d, o = {}] = D.notes[i], m = midiOfP(p), len = d * beat;
        const dur = o.stacc ? Math.min(len * 0.32, 0.2) : D.slur ? len + 0.06 : len * 0.9;
        const vol = o.accent ? 0.95 : D.slur ? 0.5 : 0.42;
        if (!(ok && Sound.sample(inst, m, t, dur, vol * 1.6, { attack: o.accent ? 0.004 : D.slur && k ? 0.06 : 0.015, release: D.slur ? 0.12 : 0.06 }))) Sound.tone(m, t, dur, { vol });
        if (art) later(() => { art.innerHTML = demoPic(key, i); }, t * 1000 + 50);
        t += len;
      });
      if (art) later(() => { art.innerHTML = demoPic(key); }, t * 1000 + 200);
    };
    try { Sound.load(inst).then(go, () => go(false)); } catch (e) { go(false); }
  }
  const VOL = { pp: 0.06, p: 0.13, mp: 0.24, mf: 0.36, f: 0.55, ff: 0.85 };
  const bars = n => `<span class="ab-vol">${[1, 2, 3, 4, 5, 6].map(k => `<i class="${k <= n ? 'on' : ''}" style="height:${4 + k * 4}px"></i>`).join('')}</span>`;
  // a speedometer for each tempo: the needle goes from 🐢 (slow) round to 🐇 (fast), with the metronome speed underneath
  const speedo = bpm => {
    const f = Math.min(1, Math.max(0, (bpm - 36) / (212 - 36))), a = Math.PI * (1 - f), x = 40 + 27 * Math.cos(a), y = 38 - 27 * Math.sin(a);
    const col = `hsl(${Math.round(210 - f * 210)},75%,45%)`;
    return `<svg class="ab-speedo" viewBox="0 0 80 58" width="84" height="61" aria-label="♩ = ${bpm}"><defs><linearGradient id="sg" x1="0" x2="1"><stop offset="0" stop-color="#4dabf7"/><stop offset=".5" stop-color="#ffd43b"/><stop offset="1" stop-color="#ff6b6b"/></linearGradient></defs>` +
      `<path d="M8 38 A32 32 0 0 1 72 38" fill="none" stroke="url(#sg)" stroke-width="7" stroke-linecap="round"/>` +
      `<line x1="40" y1="38" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/><circle cx="40" cy="38" r="4" fill="#1f2a44"/>` +
      `<text x="2" y="56" font-size="11">🐢</text><text x="64" y="56" font-size="11">🐇</text><text x="40" y="56" font-size="13" font-weight="800" text-anchor="middle" fill="#1f2a44">♩=${bpm}</text></svg>`;
  };
  // each effect: term, grade it first appears, group for Check, icon (meaning), and how it sounds
  const FX = [
    ...[['pianissimo (pp)', 'pp', 1], ['piano (p)', 'p', 2], ['mezzo piano (mp)', 'mp', 3], ['mezzo forte (mf)', 'mf', 4], ['forte (f)', 'f', 5], ['fortissimo (ff)', 'ff', 6]].map(([t, k, n]) => ({ t, g: 1, grp: 'dyn', icon: bars(n), play: () => seq([{ m: 72, d: 1.5, vol: VOL[k] }, { m: 76, d: 1.5, vol: VOL[k] }], 80) })),
    ...[['grave', 2, 1, 40], ['largo', 2, 1, 46], ['lento', 1, 1, 52], ['adagio', 1, 1, 58], ['larghetto', 2, 1, 64], ['andante', 1, 2, 76], ['andantino', 2, 2, 84], ['moderato', 1, 3, 96], ['allegretto', 1, 3, 108], ['allegro', 1, 4, 132], ['vivace', 2, 5, 152], ['presto', 2, 5, 172], ['prestissimo', 3, 6, 208]]
      .map(([t, g, sp, bpm]) => ({ t, g, grp: 'tempo', icon: speedo(bpm), sp, bpm, play: () => { for (let i = 0; i < 6; i++) tick(i * 60 / bpm, i % 3 === 0, 0.2); seq(tune(bpm), bpm); } })),
    { t: 'crescendo (cresc.)', g: 1, grp: 'change', icon: N.symbol('cresc', 0.6), play: () => seq(tune(110, { n: 8, vol: i => 0.05 + i * 0.1 }), 110) },
    { t: 'diminuendo (dim.)', g: 1, grp: 'change', icon: N.symbol('dim', 0.6), play: () => seq(tune(110, { n: 8, vol: i => 0.8 - i * 0.1 }), 110) },
    { t: 'accelerando (accel.)', g: 1, grp: 'change', icon: '<span class="ab-ico">🐢➜🏃</span>', play: () => seq(tune(100, { n: 8, d: i => 1.5 - i * 0.15 }), 100) },
    { t: 'rallentando / ritardando (rall. / rit.)', g: 1, grp: 'change', icon: '<span class="ab-ico">🏃➜🐢</span>', play: () => seq(tune(100, { n: 8, d: i => 0.45 + i * 0.15 }), 100) },
    { t: 'a tempo', g: 1, grp: 'change', icon: '<span class="ab-ico">🐢↩️🏃</span>', play: () => seq(tune(100, { n: 8, d: i => i < 4 ? 0.5 + i * 0.35 : 0.5 }), 100) },
    { t: 'allargando', g: 2, grp: 'change', icon: `<span class="ab-ico">🐢${bars(6)}</span>`, play: () => seq(tune(100, { n: 8, d: i => 0.5 + i * 0.13, vol: i => 0.2 + i * 0.09 }), 100) },
    // signs: pause, accent and repeat (Grade 1), tenuto (Grade 2)
    { t: 'pause (fermata)', g: 1, grp: 'sign', icon: `<span class="ab-art">${N.symbol('pause', 0.9)}</span>`, play: () => windPlay(b => [{ m: b, d: 0.5 }, { m: b + 2, d: 0.5 }, { m: b + 4, d: 0.5 }, { m: b + 5, d: 4.5 }], 90) },   // three quick notes, then a long held pause – and nothing after
    { t: 'accent', g: 1, grp: 'sign', icon: `<span class="ab-art">${demoPic('accent')}</span>`, play: el => windDemo('accent', el) },
    { t: 'repeat sign', g: 1, grp: 'sign', icon: `<span class="ab-art">${demoPic('repeat')}</span>`, play: el => windDemo('repeat', el) },
    { t: 'tenuto', g: 2, grp: 'sign', icon: '<span class="ab-ico">— — —</span>', play: () => windPlay(b => [0, 2, 4, 5].map(x => ({ m: b + x, d: 1, vol: 0.6 })), 90) },
    { t: 'staccato (stacc.)', g: 1, grp: 'touch', icon: `<span class="ab-art">${demoPic('stacc')}</span>`, play: el => windDemo('stacc', el) },
    { t: 'legato', g: 1, grp: 'touch', icon: `<span class="ab-art">${demoPic('slur')}</span>`, play: el => windDemo('slur', el) },
    { t: 'fortepiano (fp)', g: 2, grp: 'change', icon: `<span class="ab-ico">${bars(6)}➜${bars(1)}</span>`, play: () => seq([{ m: 72, d: 0.4, vol: 0.85 }, { m: 72, d: 2, vol: 0.1 }], 80) },
    { t: 'subito piano', g: 3, grp: 'change', icon: '<span class="ab-ico">🔊⚡🔈</span>', play: () => seq(tune(110, { n: 8, vol: i => i < 4 ? 0.7 : 0.08 }), 110) },
    { t: 'marcato', g: 3, grp: 'touch', icon: '<span class="ab-ico">&gt; &gt; &gt;</span>', play: () => windPlay(b => [0, 2, 4, 5, 4, 2].map(x => ({ m: b + x, d: 1, vol: 0.9, stacc: true })), 100) },
    { t: 'leggiero', g: 3, grp: 'touch', icon: '<span class="ab-ico">🪶</span>', play: () => windPlay(b => [0, 2, 4, 5, 7, 5, 4, 2].map(x => ({ m: b + 12 + x, d: 0.5, vol: 0.15, stacc: true })), 130) },
  ];
  const fxFor = g => FX.filter(f => f.g <= g);
  const short = t => t.replace(/ \(.*\)$/, '');
  // the English meaning, taken from the ABRSM terms lists (so it matches the terms trails word for word)
  const MEANING = {}; Object.values(A.TERMS).flat().forEach(([t, m]) => { MEANING[t] = m; MEANING[short(t)] = m; t.split(/,\s*/).forEach(x => { if (!MEANING[x]) MEANING[x] = m; }); });
  const meaning = t => MEANING[t] || MEANING[short(t)] || '';
  function termsCard(g) {
    const st = { stars: 0, fx: null, busy: false };
    const groups = [['dyn', '🔊'], ['tempo', '⏱'], ['change', '↗'], ['touch', '•'], ['sign', '🎼']];
    return {
      stage: `ab${g}-terms`, icon: () => '<b class="tw-letter"><i>mf</i></b>',
      watch: () => `<div class="tw-watch ab-terms">${groups.map(([grp, ic]) => `<div class="ab-tgroup"><span class="ab-tg">${ic}</span>${fxFor(g).filter(f => f.grp === grp).map(f => `<button class="ab-term ${f.g === g ? 'new' : ''}" data-fx="${FX.indexOf(f)}"><span class="ab-tm">${f.icon}</span><i>${short(f.t)}</i>${(f.grp === 'dyn' || f.grp === 'tempo') && meaning(f.t) ? `<small class="ab-en">${meaning(f.t)}</small>` : ''}<span class="ab-play" aria-hidden="true">▶</span></button>`).join('')}</div>`).join('')}</div>`,
      bindWatch: v => v.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => { clearTimers(); v.querySelectorAll('.ab-term.on').forEach(e => e.classList.remove('on')); b.classList.add('on'); unlock(); FX[+b.dataset.fx].play(b); later(() => b.classList.remove('on'), 4000); }),
      // Try: listen, then pick the term that matches what you heard
      tryHTML: () => `<div class="tw-try"><div class="tw-stars">${stars3(st.stars)}</div><div class="tw-go"><button class="btn primary big" id="tm-play" aria-label="Listen">👂 ▶</button></div><div class="tw-opts" id="tm-o" style="--cols:2"></div></div>`,
      bindTry: v => {
        const fresh = () => {
          const pool = fxFor(g); st.fx = pickOne(pool);
          const same = pool.filter(f => f.grp === st.fx.grp && f !== st.fx && f.icon !== st.fx.icon && (f.grp !== 'tempo' || Math.abs(f.bpm - st.fx.bpm) >= 20));
          const ch = shuffle([st.fx, ...shuffle(same).slice(0, 3)]);
          v.querySelector('#tm-o').innerHTML = ch.map(f => `<button class="tw-opt" data-pick="${FX.indexOf(f)}"><i>${short(f.t)}</i></button>`).join('');
          v.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
            if (st.busy) return;
            const ok = FX[+b.dataset.pick] === st.fx; b.classList.add(ok ? 'right' : 'wrong');
            if (!ok) { buzz(); return; }
            st.busy = true; starBump(v, st); later(() => { st.busy = false; fresh(); later(() => { unlock(); st.fx.play(); }, 300); }, 900);
          });
        };
        v.querySelector('#tm-play').onclick = () => { clearTimers(); unlock(); st.fx.play(); };
        fresh();
      },
      reset: () => { st.stars = 0; st.busy = false; },
      questions: () => shuffle(fxFor(g)).slice(0, 4),
      render: f => {
        const far = (a, b) => a.grp !== 'tempo' || Math.abs(a.bpm - b.bpm) >= 20;   // tempo choices are never too close to tell apart
        const pool = fxFor(g).filter(x => x.grp === f.grp && x !== f && x.icon !== f.icon && far(x, f));
        const uniq = []; shuffle(pool).forEach(x => { if (!uniq.some(u => u.icon === x.icon || !far(u, x))) uniq.push(x); });
        const ch = shuffle([f, ...uniq.slice(0, 2)]);
        return { html: qRow(`<b class="tw-term"><i>${short(f.t)}</i></b>`, '?') + opts(ch.map(x => [FX.indexOf(x), `<span class="ab-tm">${x.icon}</span>`])), ans: FX.indexOf(f) };
      }
    };
  }

  /* ---------------- register them ---------------- */
  [['g1-short', g1Short], ['g1-ties', g1Ties], ['g1-time', g1Time], ['g1-clefs', g1Clefs], ['g1-acc', g1Acc], ['g1-keys', g1Keys], ['g1-terms', termsCard(1)],
    ['g2-time', g2Time], ['g2-trip', g2Trip], ['g2-minor', g2Minor], ['g2-terms', termsCard(2)],
    ['g3-comp', g3Comp], ['g3-demi', g3Demi], ['g3-keys', g3Keys], ['g3-int', g3Int], ['g3-terms', termsCard(3)]]
    .forEach(([k, c]) => Tutor.add(k, c));
})();
