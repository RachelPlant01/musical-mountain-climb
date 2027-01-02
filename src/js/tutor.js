/* =====================================================================
   Musical Mountain Climb — theory tutor cards: 👀 Watch · ✋ Try · ✅ Check
   Almost no words: pictures, colours, beat lights and sound do the teaching.
   Level 1 cards: note values, rests, bar lines & time signatures, the stave.
   ===================================================================== */
const Tutor = (() => {
  const N = Notation;
  const COL = { 4: '#7048e8', 3: '#e8590c', 2: '#1971c2', 1: '#2f9e44' };   // one colour per note value, everywhere
  const LINE_C = '#1971c2', SPACE_C = '#e8590c', LOW_C = '#2f9e44';
  const PITCH = 72, BPM = 76;
  const pic = (d, scale = 1.1, col, rest) => N.staff({ clef: 'perc', notes: [rest ? { d, rest: true, col: col || '#1f2a44' } : { d, col: col || '#1f2a44' }], minWidth: 58, scale });
  const dots = n => '●'.repeat(n);
  const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const pickOne = a => a[Math.floor(Math.random() * a.length)];
  const ownClef = () => (Content.cfg && Content.cfg.clef === 'bass') ? 'bass' : 'treble';
  const tsigHTML = (t, cls = '') => `<span class="tw-ts ${cls}"><b>${t}</b><b>4</b></span>`;
  let timers = [];
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; try { Sound.stop(); } catch (e) { /* no sound */ } };
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const unlock = () => { try { Sound.unlock(); } catch (e) { /* ignore */ } };
  const blip = (m, d = 0.5, bpm = 140) => { unlock(); try { Sound.seq([{ m, d }], bpm); } catch (e) { /* ignore */ } };
  // bar-line puzzle hints: a running beat count on every note (counted in the time signature's bottom-number notes),
  // yellow when a bar is full but has no bar line yet, green when a bar line closes it, red when a bar has too many;
  // and a tapping hand on the first bar-line spot until the pupil taps a line for the first time
  const fmtCount = v => Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : (Math.floor(v) || '') + '½';
  function countBadges(notes, marks, top, unit) {
    let cum = 0;
    return notes.map((d, i) => {
      cum += d / unit;
      const closed = marks.has(i) || i === notes.length - 1;
      const cls = cum > top + 1e-6 ? 'over' : Math.abs(cum - top) < 1e-6 ? (closed ? 'full' : 'at') : '';
      const out = `<span class="tb-count ${cls}">${fmtCount(cum)}</span>`;
      if (marks.has(i)) cum = 0;
      return out;
    });
  }
  // keep each real bar together so a phone screen only wraps onto a new line at the end of a bar (like printed music)
  function groupBars(notes, len, piece) {
    let out = '', sum = 0, open = false;
    notes.forEach((d, i) => {
      if (!open) { out += '<span class="tb-grp">'; open = true; }
      out += piece(d, i); sum += d;
      if (Math.abs(sum / len - Math.round(sum / len)) < 1e-6 || i === notes.length - 1) { out += '</span>'; open = false; }
    });
    return out;
  }
  function firstLineSpot(notes, len) { let sum = 0; for (let i = 0; i < notes.length - 1; i++) { sum += notes[i]; if (Math.abs(sum - len) < 1e-6) return i; } return -1; }
  const stars3 = n => n > 3 ? `⭐ × ${n}` : '⭐'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));   // practice never stops: after 3 the stars keep counting

  // play blocks in time: notes sound, rests are silent; every beat ticks and lights up
  function playCells(cells, onEnd, o = {}) {
    unlock();
    const beat = 60 / BPM * 1000;
    const total = cells.reduce((a, c) => a + c.d, 0), per = o.per || 4;
    for (let b = 0; b < total; b++) { try { Sound.tick(b * 60 / BPM, b % per === 0, 0.25); } catch (e) { /* ignore */ } }
    try { Sound.seq(cells.map(c => ({ m: c.rest ? null : (c.m || PITCH), d: c.d })), BPM); } catch (e) { /* ignore */ }
    let t = 0;
    cells.forEach(c => {
      later(() => { c.el.classList.add('on'); c.el.querySelectorAll('.bl i').forEach((i, k) => later(() => i.classList.add('lit'), k * beat)); }, t);
      t += c.d * beat;
      later(() => c.el.classList.remove('on'), t - 60);
    });
    if (o.onBeat) for (let b = 0; b < total; b++) later(() => o.onBeat(b), b * beat);
    later(() => { cells.forEach(c => c.el.querySelectorAll('.lit').forEach(i => i.classList.remove('lit'))); if (onEnd) onEnd(); }, t + 150);
    return t;
  }
  const block = (d, rest) => `<div class="tw-cell ${rest ? 'rest' : ''}" style="grid-column:span ${d};--c:${COL[d] || COL[1]}">${pic(d, 1, COL[d] || COL[1], rest)}<div class="bl">${'<i></i>'.repeat(d)}</div></div>`;

  /* ======================= shared: fill a 4/4 bar ======================= */
  function filler(items) {   // items: [{d, rest}]
    const st = { bar: [], stars: 0 };
    const html = () => `<div class="tw-try">
      <div class="tw-stars">${stars3(st.stars)}</div>
      <div class="tw-jar">${tsigHTML(4)}<div class="tw-bar" id="tw-bar"></div></div>
      <div class="tw-pal" style="--n:${items.length}">${items.map((it, i) => `<button class="tw-pick ${it.rest ? 'rest' : ''}" data-add="${i}" style="--c:${COL[it.d]}" aria-label="${it.d}">${pic(it.d, 1.1, COL[it.d], it.rest)}<small>${it.rest ? '🤫' : ''}${dots(it.d)}</small></button>`).join('')}</div>
      <div class="tw-go"><button class="btn" id="tw-undo" aria-label="Undo">↶</button> <button class="btn" id="tw-clear" aria-label="Start again">↺</button></div></div>`;
    const draw = v => {
      const used = st.bar.reduce((a, it) => a + it.d, 0);
      v.querySelector('#tw-bar').innerHTML = st.bar.map(it => block(it.d, it.rest)).join('') + '<span class="slot"></span>'.repeat(Math.max(0, 4 - used));
    };
    const bind = v => {
      draw(v);
      v.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
        const el = v.querySelector('#tw-bar');
        if (el.classList.contains('busy')) return;
        const it = items[+b.dataset.add], used = st.bar.reduce((a, x) => a + x.d, 0);
        if (!it.rest) blip(PITCH, Math.min(it.d, 1.5));
        st.bar.push(it); draw(v);
        if (used + it.d > 4) {   // too much: the bar wobbles and spills
          el.classList.add('over', 'busy');
          later(() => { el.classList.remove('over', 'busy'); st.bar.pop(); draw(v); }, 800);
        } else if (used + it.d === 4) {   // exactly full: it glows and plays
          el.classList.add('full', 'busy');
          const cells = [...el.children].filter(c => c.classList.contains('tw-cell')).map((c, k) => ({ el: c, d: st.bar[k].d, rest: st.bar[k].rest }));
          const t = playCells(cells);
          later(() => {
            el.classList.remove('full', 'busy'); st.stars = st.stars + 1; st.bar = [];
            const s = v.querySelector('.tw-stars'); s.innerHTML = stars3(st.stars); if (st.stars >= 3) s.classList.add('done');
            draw(v);
          }, t + 400);
        }
      });
      v.querySelector('#tw-undo').onclick = () => { if (!v.querySelector('#tw-bar.busy')) { st.bar.pop(); draw(v); } };
      v.querySelector('#tw-clear').onclick = () => { if (!v.querySelector('#tw-bar.busy')) { st.bar = []; draw(v); } };
    };
    return { html, bind, reset: () => { st.bar = []; st.stars = 0; } };
  }

  // Watch rows: each row plays on its own, or all of them in turn
  function bindRows(v, rows) {
    const run = (i, then) => {
      const row = v.querySelector(`[data-row="${i}"]`);
      const els = [...row.querySelectorAll('.tw-cell')];
      return playCells(els.map((el, k) => ({ el, d: rows[i][k].d, rest: rows[i][k].rest })), then);
    };
    v.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { clearTimers(); run(+b.dataset.play); });
    v.querySelector('#tw-all').onclick = () => { clearTimers(); const go = i => { if (i < rows.length) run(i, () => later(() => go(i + 1), 350)); }; go(0); };
  }

  /* ======================= check: shared question pieces ======================= */
  const qRow = (left, right) => `<div class="tw-q">${left}<span class="tw-arrow">→</span><span class="tw-qm">${right}</span></div>`;
  const opts = (list, cols) => `<div class="tw-opts" style="--cols:${cols || list.length}">${list.map(([k, h]) => `<button class="tw-opt" data-ans="${k}" aria-label="${k}">${h}</button>`).join('')}</div>`;

  /* ======================= CARD 1: note values ======================= */
  const VAL_ROWS = [[4], [2, 2], [1, 1, 1, 1], [3, 1]].map(r => r.map(d => ({ d })));
  const valuesFill = filler([{ d: 4 }, { d: 3 }, { d: 2 }, { d: 1 }]);
  const values = {
    stage: 'l1-values', icon: () => pic(1, 0.5, COL[1]), fill: valuesFill,
    watch: () => `<div class="tw-watch">${VAL_ROWS.map((r, i) => `<div class="tw-line"><span class="tw-eq">${i === 0 ? '' : i === 3 ? '✦' : '='}</span><div class="tw-row" data-row="${i}">${r.map(c => block(c.d)).join('')}</div><button class="btn tw-play" data-play="${i}" aria-label="Play">▶</button></div>`).join('')}</div>
      <div class="tw-go"><button class="btn primary big" id="tw-all" aria-label="Play all">▶ ▶ ▶</button></div>`,
    bindWatch: v => bindRows(v, VAL_ROWS),
    tryHTML: () => valuesFill.html(), bindTry: v => valuesFill.bind(v),
    questions: () => shuffle([...shuffle([4, 3, 2, 1]).slice(0, 2).map(d => ({ t: 'dots', d })), ...shuffle([4, 3, 2, 1]).slice(0, 2).map(d => ({ t: 'note', d }))]),
    render: q => q.t === 'dots'
      ? { html: qRow(pic(q.d, 1.6), '?') + opts([1, 2, 3, 4].map(n => [n, `<span class="tw-dots">${dots(n)}</span>`])), ans: q.d }
      : { html: qRow(`<span class="tw-dots big">${dots(q.d)}</span>`, '?') + opts([4, 3, 2, 1].map(n => [n, pic(n, 1.1)])), ans: q.d }
  };

  /* ======================= CARD 2: rests (each rest is as long as its note) ======================= */
  const REST_ROWS = [[{ d: 4 }, { d: 4, rest: true }], [{ d: 2 }, { d: 2, rest: true }], [{ d: 1 }, { d: 1, rest: true }]];
  const restsFill = filler([{ d: 2 }, { d: 1 }, { d: 4, rest: true }, { d: 2, rest: true }, { d: 1, rest: true }]);
  const rests = {
    stage: 'l1-values', icon: () => pic(1, 0.5, COL[1], true), fill: restsFill,
    watch: () => `<div class="tw-watch">${REST_ROWS.map((r, i) => `<div class="tw-line"><span class="tw-eq"></span><div class="tw-row wide" data-row="${i}">${block(r[0].d)}${block(r[1].d, true)}</div><button class="btn tw-play" data-play="${i}" aria-label="Play">▶</button></div>`).join('')}</div>
      <div class="tw-go"><button class="btn primary big" id="tw-all" aria-label="Play all">▶ ▶ ▶</button></div>`,
    bindWatch: v => bindRows(v, REST_ROWS),
    tryHTML: () => restsFill.html(), bindTry: v => restsFill.bind(v),
    questions: () => shuffle([...shuffle([4, 2, 1]).slice(0, 2).map(d => ({ t: 'dots', d })), ...shuffle([4, 2, 1]).slice(0, 2).map(d => ({ t: 'match', d }))]),
    render: q => q.t === 'dots'
      ? { html: qRow(pic(q.d, 1.6, null, true), '🤫 ?') + opts([1, 2, 3, 4].map(n => [n, `<span class="tw-dots">${dots(n)}</span>`])), ans: q.d }
      : { html: qRow(pic(q.d, 1.6, null, true), '⇄ ?') + opts([4, 2, 1].map(n => [n, pic(n, 1.1)])), ans: q.d }
  };

  /* ======================= CARD 3: bar lines & time signatures ======================= */
  const PATS = { 3: [[1, 1, 1], [2, 1], [1, 2], [3]], 4: [[1, 1, 1, 1], [2, 2], [2, 1, 1], [1, 1, 2], [3, 1], [4]] };
  const BARS_DEMO = [{ top: 4, bars: [[1, 1, 1, 1], [2, 1, 1]] }, { top: 3, bars: [[1, 1, 1], [2, 1]] }];
  function barsLine(top, bars, i) {   // time signature, beats numbered 1 2 3 (4), bar lines, double bar at the end
    return `<div class="tb-line" data-line="${i}">${tsigHTML(top, 'tb-ts')}${bars.map((b, bi) => {
      let beat = 0;
      const cells = b.map(d => {
        const nums = Array.from({ length: d }, (_, k) => `<em data-n="${bi * top + beat + k}">${beat + k + 1}</em>`).join('');
        beat += d;
        return `<div class="tw-cell" style="grid-column:span ${d};--c:${COL[d] || COL[1]}"><div class="nums">${nums}</div>${pic(d, 0.95, COL[d] || COL[1])}<div class="bl">${'<i></i>'.repeat(d)}</div></div>`;
      }).join('');
      return `<div class="tb-bar" style="--top:${top}">${cells}</div><span class="tb-barline ${bi === bars.length - 1 ? 'end' : ''}"></span>`;
    }).join('')}</div>`;
  }
  // Try: tap between the notes to put in the bar lines, then press ✓
  const barsTry = (() => {
    const st = { top: 4, notes: [], marks: new Set(), stars: 0 };
    const fresh = () => {
      st.top = pickOne([3, 4]); st.notes = []; st.marks = new Set();
      for (let b = 0; b < 3; b++) st.notes.push(...pickOne(PATS[st.top].filter(p => p.length > 1)));
    };
    const html = () => `<div class="tw-try"><div class="tw-stars">${stars3(st.stars)}</div><div class="tb-puzzle" id="tb-puz"></div>
      <div class="tw-go"><button class="btn primary big" id="tb-ok" aria-label="Check">✓</button> <button class="btn" id="tb-new" aria-label="New">↺</button></div></div>`;
    const draw = v => {
      const cnt = countBadges(st.notes, st.marks, st.top, 1), hand = !st.tapped && st.stars === 0 ? firstLineSpot(st.notes, st.top) : -1;
      v.querySelector('#tb-puz').innerHTML = tsigHTML(st.top, 'tb-ts') + groupBars(st.notes, st.top, (d, i) => `<div class="tw-cell" style="--c:${COL[d] || COL[1]};width:${d * 52}px;flex:0 1 auto;min-width:40px">${cnt[i]}${pic(d, 0.85, COL[d] || COL[1])}<div class="bl">${'<i></i>'.repeat(d)}</div></div>` +
        (i < st.notes.length - 1 ? `<button class="tb-gap ${st.marks.has(i) ? 'on' : ''} ${i === hand ? 'hint' : ''}" data-gap="${i}" aria-label="Bar line"></button>` : '<span class="tb-barline end"></span>'));
      v.querySelectorAll('[data-gap]').forEach(g => g.onclick = () => { st.tapped = true; const i = +g.dataset.gap; if (st.marks.has(i)) st.marks.delete(i); else st.marks.add(i); blip(st.marks.has(i) ? 84 : 77, 0.25, 200); draw(v); });
    };
    const bind = v => {
      if (!st.notes.length) fresh();
      draw(v);
      v.querySelector('#tb-new').onclick = () => { fresh(); draw(v); };
      v.querySelector('#tb-ok').onclick = () => {
        const puz = v.querySelector('#tb-puz');
        if (puz.classList.contains('full')) return;
        let sum = 0; const need = new Set();
        st.notes.forEach((d, i) => { sum += d; if (sum % st.top === 0 && i < st.notes.length - 1) need.add(i); });
        const ok = need.size === st.marks.size && [...need].every(i => st.marks.has(i));
        if (!ok) { puz.classList.add('over'); blip(55, 1); later(() => puz.classList.remove('over'), 600); return; }
        puz.classList.add('full');
        const cells = [...puz.querySelectorAll('.tw-cell')].map((el, k) => ({ el, d: st.notes[k] }));
        const t = playCells(cells, null, { per: st.top });
        later(() => { puz.classList.remove('full'); st.stars = st.stars + 1; const s = v.querySelector('.tw-stars'); s.innerHTML = stars3(st.stars); if (st.stars >= 3) s.classList.add('done'); fresh(); draw(v); }, t + 400);
      };
    };
    return { html, bind, reset: () => { st.stars = 0; st.notes = []; st.tapped = false; } };
  })();
  const barPic = b => N.staff({ clef: 'perc', notes: [...b.map(d => ({ d })), { fin: 1 }], minWidth: 150, scale: 0.9 });
  const bars = {
    stage: 'l1-values', icon: () => '<span class="tw-mini-ts"><b>4</b><b>4</b></span>', fill: barsTry,
    watch: () => `<div class="tw-watch">${BARS_DEMO.map((ex, i) => `<div class="tw-line tb"><div class="tb-wrap">${barsLine(ex.top, ex.bars, i)}</div><button class="btn tw-play" data-play="${i}" aria-label="Play">▶</button></div>`).join('')}</div>
      <div class="tw-go"><button class="btn primary big" id="tw-all" aria-label="Play all">▶ ▶</button></div>`,
    bindWatch: v => {
      const run = (i, then) => {
        const line = v.querySelector(`[data-line="${i}"]`), ex = BARS_DEMO[i], ds = ex.bars.flat(), ts = line.querySelector('.tb-ts');
        return playCells([...line.querySelectorAll('.tw-cell')].map((el, k) => ({ el, d: ds[k] })), then, {
          per: ex.top,
          onBeat: b => {
            line.querySelectorAll('em.on').forEach(e => e.classList.remove('on'));
            const e = line.querySelector(`em[data-n="${b}"]`); if (e) e.classList.add('on');
            if (b % ex.top === 0) { ts.classList.remove('pulse'); void ts.offsetWidth; ts.classList.add('pulse'); }
          }
        });
      };
      v.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { clearTimers(); run(+b.dataset.play); });
      v.querySelector('#tw-all').onclick = () => { clearTimers(); run(0, () => later(() => run(1), 500)); };
    },
    tryHTML: () => barsTry.html(), bindTry: v => barsTry.bind(v),
    questions: () => shuffle([{ t: 'which', top: 3 }, { t: 'which', top: 4 }, { t: 'fits', top: pickOne([3, 4]) }, { t: 'fits', top: pickOne([3, 4]) }]),
    render: q => {
      if (q.t === 'which') return { html: qRow(barPic(pickOne(PATS[q.top])), '?') + opts([3, 4].map(n => [n, tsigHTML(n, 'big')])), ans: q.top };
      const other = q.top === 3 ? 4 : 3;
      const choices = shuffle([[q.top, pickOne(PATS[q.top])], [other, pickOne(PATS[other])]]);
      return { html: qRow(tsigHTML(q.top, 'big'), '?') + opts(choices.map(([t, b]) => [t, barPic(b)])), ans: q.top };
    }
  };

  /* ======================= CARD 4: the stave ======================= */
  function staveSVG(clef, heads, o = {}) {
    const b = N.BOTTOM[clef], W = o.w || 260, y = i => 80 - (i - b) * 5;
    let s = '';
    for (let k = 0; k < 5; k++) s += `<line x1="4" y1="${80 - k * 10}" x2="${W - 4}" y2="${80 - k * 10}" stroke="#1f2a44" stroke-width="1.2"/>`;
    s += clef === 'treble' ? '<text x="6" y="88" font-size="66" class="clef" fill="#1f2a44">𝄞</text>' : '<text x="7" y="75" font-size="40" class="clef" fill="#1f2a44">𝄢</text>';
    heads.forEach(h => {
      const yy = y(h.idx);
      for (let L = b - 2; L >= h.idx; L -= 2) s += `<line x1="${h.x - 11}" y1="${y(L)}" x2="${h.x + 11}" y2="${y(L)}" stroke="#1f2a44" stroke-width="1.2"/>`;
      for (let L = b + 10; L <= h.idx; L += 2) s += `<line x1="${h.x - 11}" y1="${y(L)}" x2="${h.x + 11}" y2="${y(L)}" stroke="#1f2a44" stroke-width="1.2"/>`;
      s += `<ellipse class="${h.cls || ''}" data-h="${h.k == null ? '' : h.k}" cx="${h.x}" cy="${yy}" rx="6.4" ry="4.5" transform="rotate(-20 ${h.x} ${yy})" fill="${h.col || '#1f2a44'}"/>`;
    });
    if (o.zones) for (let i = o.zones[0]; i <= o.zones[1]; i++) s += `<rect class="sz" data-z="${i}" x="44" y="${y(i) - 2.5}" width="${W - 48}" height="5" fill="transparent"/>`;
    const top = o.top || 18, h = clef === 'treble' ? Math.max(o.h || 80, 116 - top) : (o.h || 80);   // room for the treble clef's tail, whatever the font
    return `<svg class="tw-stave" viewBox="0 ${top} ${W} ${h}" role="img" style="overflow:visible">${s}</svg>`;
  }
  const RANGE = { treble: [28, 39], bass: [17, 28] };   // middle C … G above the stave (treble) / F below … middle C (bass)
  const nameOf = idx => N.fromDiat(idx).replace(/\d/, '');
  const midiOf = idx => N.midi(N.fromDiat(idx));
  const staveSt = { stars: 0, target: null, busy: false };
  // the teacher's own rhymes: one word per line or space, from the bottom up
  const RHYMES = {
    treble: { lines: ['Every', 'Good', 'Boy', 'Deserves', 'Football'], spaces: ['F', 'A', 'C', 'E'], spacesTail: ' spells face' },
    bass: { lines: ['Glasgow', 'Buses', 'Drive', 'Fast', 'Always'], spaces: ['All', 'Cows', 'Eat', 'Grass'], spacesTail: '' }
  };
  // notes just below the stave: treble players' (trumpet, horn, clarinet…) first notes are low C, D and E
  const lowOf = clef => clef === 'treble' ? [N.BOTTOM.treble - 2, N.BOTTOM.treble - 1] : [];
  // there is no clarinet emoji, so a little drawn one: black body, silver keys, flared bell
  const CLARINET = '<svg class="tw-clar" viewBox="0 0 24 24" width="1.5em" height="1.5em" aria-label="clarinet"><g transform="rotate(-45 12 12)"><rect x="10.6" y="0.5" width="2.8" height="3" rx=".8" fill="#868e96"/><rect x="10.2" y="3.2" width="3.6" height="15" rx="1" fill="#212529"/><path d="M10.2 18 L8 23.5 H16 L13.8 18 Z" fill="#212529"/><g fill="#ced4da"><circle cx="12" cy="6.5" r=".8"/><circle cx="12" cy="9.5" r=".8"/><circle cx="12" cy="12.5" r=".8"/><circle cx="12" cy="15.5" r=".8"/></g><rect x="10" y="8" width="4" height=".6" fill="#adb5bd"/><rect x="10" y="14" width="4" height=".6" fill="#adb5bd"/></g></svg>';
  const rhymeRow = (kind, words, tail, col) => `<button class="tw-rhyme" data-run="${kind}" data-rh="${kind}" style="--c:${col}" aria-label="${kind}"><span class="tw-chip" style="background:${col}"></span>${words.map((w, k) => `<span class="rw" data-w="${k}"><b>${w[0]}</b>${w.slice(1)}</span>`).join(' ')}${tail ? `<span class="rt">${tail}</span>` : ''}<span class="rp">▶</span></button>`;
  const stave = {
    stage: 'l1-stave', icon: () => '<span class="tw-mini-clef clef">𝄞</span>',
    watch: () => {
      const clef = ownClef(), b = N.BOTTOM[clef], low = lowOf(clef);
      const run = [...low, ...Array.from({ length: 9 }, (_, k) => b + k)];
      const colOf = idx => idx < b ? LOW_C : (idx - b) % 2 === 0 ? LINE_C : SPACE_C;
      const x0 = low.length ? 76 : 62;   // keep low C clear of the clef's tail
      const heads = run.map((idx, k) => ({ idx, x: x0 + k * 22, k, col: colOf(idx), cls: 'wh' }));
      return `<div class="tw-watch stave">${staveSVG(clef, heads, { w: x0 + run.length * 22, h: 86 })}
        <div class="tw-letters">${run.map((idx, k) => `<span data-l="${k}" style="--c:${colOf(idx)}">${nameOf(idx)}</span>`).join('')}</div>
        <div class="tw-rhymes" data-no-tr>${rhymeRow('lines', RHYMES[clef].lines, '', LINE_C)}${rhymeRow('spaces', RHYMES[clef].spaces, RHYMES[clef].spacesTail, SPACE_C)}${low.length ? rhymeRow('low', ['C', 'D', 'E'], `⬇ 🎺 ${CLARINET}`, LOW_C) : ''}</div></div>
        <div class="tw-go"><button class="btn primary big" data-run="all" aria-label="Play all">▶ ↗ ↘</button>
</div>`;
    },
    bindWatch: v => {
      const clef = ownClef(), b = N.BOTTOM[clef], off = lowOf(clef).length;
      const idxAt = k => k < off ? lowOf(clef)[k] : b + k - off;
      const play = (ks, rh) => {
        clearTimers(); unlock();
        v.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
        const gap = 480;
        try { Sound.seq(ks.map(k => ({ m: midiOf(idxAt(k)), d: 1 })), 60000 / gap); } catch (e) { /* ignore */ }
        ks.forEach((k, j) => later(() => {
          v.querySelectorAll('.lit:not(.rw)').forEach(e => e.classList.remove('lit'));
          const h = v.querySelector(`.wh[data-h="${k}"]`), l = v.querySelector(`[data-l="${k}"]`);
          if (h) h.classList.add('lit'); if (l) l.classList.add('lit');
          // the rhyme word for this note flashes too: a line note lights its blue word, a space note its orange word
          if (rh) { const w = v.querySelector(`[data-rh="${rh}"] [data-w="${j}"]`); if (w) w.classList.add('lit'); }
          else {
            v.querySelectorAll('.rw.lit').forEach(e => e.classList.remove('lit'));
            const kk = k - off;
            const w = v.querySelector(kk < 0 ? `[data-rh="low"] [data-w="${k}"]` : kk % 2 === 0 ? `[data-rh="lines"] [data-w="${kk / 2}"]` : `[data-rh="spaces"] [data-w="${(kk - 1) / 2}"]`);
            if (w) { w.classList.add('lit'); w.closest('.tw-rhyme').classList.add('on'); later(() => w.closest('.tw-rhyme').classList.remove('on'), gap - 40); }
          }
        }, j * gap));
        later(() => v.querySelectorAll('.lit').forEach(e => e.classList.remove('lit')), ks.length * gap);
      };
      const n = 9 + off, up = Array.from({ length: n }, (_, k) => k);
      v.querySelector('[data-run="all"]').onclick = () => play([...up, ...up.slice(0, -1).reverse()]);
      v.querySelector('[data-run="lines"]').onclick = () => play([0, 2, 4, 6, 8].map(k => k + off), 'lines');
      v.querySelector('[data-run="spaces"]').onclick = () => play([1, 3, 5, 7].map(k => k + off), 'spaces');
      const lowBtn = v.querySelector('[data-run="low"]');
      if (lowBtn) lowBtn.onclick = () => play([0, 1, 2], 'low');
    },
    // Try: a letter appears – tap its place on the stave. Every tap plays the note and shows its letter.
    tryHTML: () => `<div class="tw-try"><div class="tw-stars">${stars3(staveSt.stars)}</div>
      <div class="tw-target"><span class="tw-big-letter" id="st-target"></span><span class="tw-arrow">→</span><span class="tw-qm">👆</span></div>
      <div class="tw-explore" id="st-box"></div><div class="tw-tapped" id="st-tapped"></div></div>`,
    bindTry: v => {
      const clef = ownClef(), b = N.BOTTOM[clef];
      const pool = [...lowOf(clef), ...Array.from({ length: 9 }, (_, k) => b + k)];
      const newTarget = () => { staveSt.target = nameOf(pickOne(pool)); v.querySelector('#st-target').textContent = staveSt.target; };
      const draw = head => {
        v.querySelector('#st-box').innerHTML = staveSVG(clef, head ? [head] : [], { w: 200, zones: RANGE[clef], top: 22, h: 76 });
        v.querySelectorAll('.sz').forEach(z => z.onclick = () => {
          if (staveSt.busy) return;
          const idx = +z.dataset.z, name = nameOf(idx), ok = name === staveSt.target;
          blip(midiOf(idx), 1, 90);
          draw({ idx, x: 120, col: ok ? '#2f9e44' : '#e03131' });
          const t = v.querySelector('#st-tapped'); t.textContent = name; t.className = 'tw-tapped ' + (ok ? 'ok' : 'no');
          if (ok) {
            staveSt.busy = true; staveSt.stars = staveSt.stars + 1;
            const s = v.querySelector('.tw-stars'); s.innerHTML = stars3(staveSt.stars); if (staveSt.stars >= 3) s.classList.add('done');
            later(() => { staveSt.busy = false; newTarget(); draw(); t.textContent = ''; }, 1100);
          }
        });
      };
      if (!staveSt.target) newTarget(); else v.querySelector('#st-target').textContent = staveSt.target;
      draw();
    },
    questions: () => shuffle([{ t: 'name' }, { t: 'name' }, { t: 'ls' }, { t: 'ls' }]),
    render: q => {
      const clef = ownClef(), b = N.BOTTOM[clef], idx = q.t === 'name' ? pickOne([...lowOf(clef), ...lowOf(clef), ...Array.from({ length: 9 }, (_, k) => b + k)]) : b + Math.floor(Math.random() * 9);
      const vis = staveSVG(clef, [{ idx, x: 130 }], { w: 200 });
      if (q.t === 'name') return { html: qRow(vis, '?') + opts('CDEFGAB'.split('').map(L => [L, `<b class="tw-letter">${L}</b>`]), 7), ans: nameOf(idx) };
      const onLine = (idx - b) % 2 === 0;
      const mini = line => `<svg viewBox="0 0 60 34" width="72" height="40"><line x1="2" y1="8" x2="58" y2="8" stroke="#1f2a44"/><line x1="2" y1="18" x2="58" y2="18" stroke="${line ? LINE_C : '#1f2a44'}" stroke-width="${line ? 3 : 1}"/><line x1="2" y1="28" x2="58" y2="28" stroke="#1f2a44"/><ellipse cx="30" cy="${line ? 18 : 13}" rx="6.4" ry="4.5" transform="rotate(-20 30 ${line ? 18 : 13})" fill="${line ? LINE_C : SPACE_C}"/></svg>`;
      return { html: qRow(vis, '?') + opts([['line', mini(true)], ['space', mini(false)]]), ans: onLine ? 'line' : 'space' };
    }
  };

  /* ======================= the card page ======================= */
  const CARDS = { values, rests, bars, stave };
  const ORDER = ['values', 'rests', 'bars', 'stave'];
  let A = null, cur = 'values', step = 'watch', qs = [], qi = 0, score = 0, curQ = null;
  // Check keeps going as long as the pupil likes: new questions keep coming, the stars keep counting
  function checkHTML(card) {
    if (qi >= qs.length) qs.push(...card.questions());
    curQ = card.render(qs[qi]);
    return `<div class="tw-tally"><span class="tw-stars ${score >= 3 ? 'done' : ''}">${stars3(score)}</span></div>${curQ.html}`;
  }
  function bindCheck(v, card) {
    v.querySelectorAll('[data-ans]').forEach(b => b.onclick = () => {
      const box = v.querySelector('.tw-opts');
      if (box.classList.contains('answered')) return;
      const ok = b.dataset.ans === String(curQ.ans);
      box.classList.add('answered');
      b.classList.add(ok ? 'right' : 'wrong');
      if (!ok) { const r = v.querySelector(`[data-ans="${curQ.ans}"]`); if (r) r.classList.add('right'); }
      unlock(); try { Sound.seq([{ m: ok ? 76 : 60, d: 0.5 }, { m: ok ? 79 : 59, d: 1 }], 160); } catch (e) { /* ignore */ }
      if (ok) score++;
      later(() => { qi++; render(); }, ok ? 900 : 1700);
    });
    const again = v.querySelector('#tw-again');
    if (again) again.onclick = () => { qs = card.questions(); qi = 0; score = 0; render(); };
    const camp = v.querySelector('#tw-camp');
    if (camp) camp.onclick = () => { location.hash = '#stage/' + card.stage; };
  }
  function render() {
    clearTimers();
    const card = CARDS[cur], v = document.getElementById('view');
    const st = (A && A.byId && A.byId(card.stage)) || { title: '' };
    const siblings = ORDER.filter(k => CARDS[k].stage === card.stage);
    const tabs = [['watch', '👀'], ['try', '✋'], ['check', '✅']];
    v.innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-back aria-label="Back to the camp">← ⛺</button></div>
      <div class="card tutor-card">
        <div class="tw-head"><span class="tw-tv">📺</span><b>${(st.title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</b></div>
        ${siblings.length > 1 ? `<div class="tw-topics">${siblings.map(k => `<button class="tw-topic ${k === cur ? 'on' : ''}" data-card="${k}" aria-label="${k}">${CARDS[k].icon()}</button>`).join('')}</div>` : ''}
        <div class="tw-tabs" role="tablist">${tabs.map(([k, ic], i) => `<button role="tab" class="tw-tab ${step === k ? 'on' : ''}" data-step="${k}" aria-selected="${step === k}"><span>${ic}</span><small>${i + 1}</small></button>`).join('<span class="tw-tabline"></span>')}</div>
        <div class="tw-body">${step === 'watch' ? card.watch() : step === 'try' ? card.tryHTML() : checkHTML(card)}</div>
        <div class="tw-next">${step !== 'check' ? `<button class="btn primary" data-step="${step === 'watch' ? 'try' : 'check'}" aria-label="Next">${step === 'watch' ? '✋' : '✅'} →</button>` : ''}</div>
      </div>`;
    v.querySelector('[data-back]').onclick = () => { clearTimers(); location.hash = '#stage/' + card.stage; };
    v.querySelectorAll('[data-step]').forEach(b => b.onclick = () => { step = b.dataset.step; if (step === 'check' && !qs.length) { qs = card.questions(); qi = 0; score = 0; } render(); });
    v.querySelectorAll('[data-card]').forEach(b => b.onclick = () => { location.hash = '#tutor/' + b.dataset.card; });
    if (step === 'watch') card.bindWatch(v);
    else if (step === 'try') card.bindTry(v);
    else bindCheck(v, card);
    window.scrollTo(0, 0);
  }
  const forStage = id => ORDER.find(k => CARDS[k].stage === id);
  // the button on the camp page pulses until the pupil has opened that camp's card once
  const SEEN = 'mmc-tutor-seen';
  const seenList = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch (e) { return []; } };
  const seen = stageId => seenList().includes(stageId);
  const markSeen = stageId => { try { const l = seenList(); if (!l.includes(stageId)) { l.push(stageId); localStorage.setItem(SEEN, JSON.stringify(l)); } } catch (e) { /* ignore */ } };
  function view(id, api) {
    if (!CARDS[id]) return false;
    A = api; cur = id; step = 'watch'; markSeen(CARDS[id].stage);
    qs = CARDS[id].questions(); qi = 0; score = 0;
    if (CARDS[id].fill) CARDS[id].fill.reset();
    if (CARDS[id].reset) CARDS[id].reset();
    if (id === 'stave') { staveSt.stars = 0; staveSt.target = null; staveSt.busy = false; }
    render();
    return true;
  }
  // more cards (the ABRSM ones) are added from tutor-abrsm.js
  const add = (key, card) => { CARDS[key] = card; ORDER.push(key); };
  const kit = { groupBars, countBadges, firstLineSpot, N, later, clearTimers, unlock, blip, stars3, qRow, opts, shuffle, pickOne, ownClef, staveSVG, nameOf, midiOf, pic, dots, bpm: BPM };
  return { view, forStage, seen, stop: clearTimers, add, kit, _cards: CARDS };
})();
