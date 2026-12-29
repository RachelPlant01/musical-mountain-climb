/* =====================================================================
   Musical Mountain Climb — theory tutor cards: 👀 Watch · ✋ Try · ✅ Check
   Almost no words: pictures, colours, beat lights and sound do the teaching.
   First card: note values (Level 1 "Notes, rests, bars & time").
   ===================================================================== */
const Tutor = (() => {
  const N = Notation;
  const COL = { 4: '#7048e8', 3: '#e8590c', 2: '#1971c2', 1: '#2f9e44' };   // one colour per note value, everywhere
  const PITCH = 72, BPM = 76;
  const pic = (d, scale = 1.1, col) => N.staff({ clef: 'perc', notes: [{ d, col: col || '#1f2a44' }], minWidth: 58, scale });
  const dots = n => '●'.repeat(n);
  let A = null, step = 'watch', stageId = null, timers = [];
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; try { Sound.stop(); } catch (e) { /* no sound */ } };
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  // play notes in time, lighting each one (and a tick on every beat)
  function playRow(cells, onEnd) {
    try { Sound.unlock(); } catch (e) { /* ignore */ }
    const beat = 60 / BPM * 1000;
    let t = 0, total = 0;
    cells.forEach(c => { total += c.d; });
    for (let b = 0; b < total; b++) { try { Sound.tick(b * 60 / BPM, b === 0, 0.25); } catch (e) { /* ignore */ } }
    try { Sound.seq(cells.map(c => ({ m: PITCH, d: c.d })), BPM); } catch (e) { /* ignore */ }
    cells.forEach(c => {
      later(() => { c.el.classList.add('on'); c.el.querySelectorAll('.bl i').forEach((i, k) => later(() => i.classList.add('lit'), k * beat)); }, t);
      t += c.d * beat;
      later(() => c.el.classList.remove('on'), t - 60);
    });
    later(() => { (cells[0].row || document).querySelectorAll('.lit').forEach(i => i.classList.remove('lit')); if (onEnd) onEnd(); }, t + 150);
    return t;
  }
  const block = d => `<div class="tw-cell" style="grid-column:span ${d};--c:${COL[d]}">${pic(d, 1, COL[d])}<div class="bl">${'<i></i>'.repeat(d)}</div></div>`;

  /* ---------- 👀 WATCH: one semibreve = two minims = four crotchets ---------- */
  const ROWS = [[4], [2, 2], [1, 1, 1, 1], [3, 1]];
  function watch() {
    return `<div class="tw-watch">${ROWS.map((r, i) => `<div class="tw-line">${i ? '<span class="tw-eq">' + (i === 3 ? '✦' : '=') + '</span>' : '<span class="tw-eq"></span>'}<div class="tw-row" data-row="${i}">${r.map(block).join('')}</div><button class="btn tw-play" data-play="${i}" aria-label="Play">▶</button></div>`).join('')}</div>
      <div class="tw-go"><button class="btn primary big" id="tw-all" aria-label="Play all">▶ ▶ ▶</button></div>`;
  }
  function bindWatch(v) {
    const run = (i, then) => {
      const row = v.querySelector(`[data-row="${i}"]`);
      const cells = [...row.children].map((el, k) => ({ el, d: ROWS[i][k], row }));
      return playRow(cells, then);
    };
    v.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { clearTimers(); run(+b.dataset.play); });
    v.querySelector('#tw-all').onclick = () => {
      clearTimers();
      const go = i => { if (i < ROWS.length) run(i, () => later(() => go(i + 1), 350)); };
      go(0);
    };
  }

  /* ---------- ✋ TRY: fill the bar with exactly four beats ---------- */
  let bar = [], stars = 0;
  function tryIt() {
    return `<div class="tw-try">
      <div class="tw-stars" aria-label="Stars">${'⭐'.repeat(stars)}${'☆'.repeat(Math.max(0, 3 - stars))}</div>
      <div class="tw-jar"><div class="tw-ts"><b>4</b><b>4</b></div><div class="tw-bar" id="tw-bar">${'<span class="slot"></span>'.repeat(4)}</div></div>
      <div class="tw-pal">${[4, 3, 2, 1].map(d => `<button class="tw-pick" data-add="${d}" style="--c:${COL[d]}" aria-label="${d}">${pic(d, 1.2, COL[d])}<small>${dots(d)}</small></button>`).join('')}</div>
      <div class="tw-go"><button class="btn" id="tw-undo" aria-label="Undo">↶</button> <button class="btn" id="tw-clear" aria-label="Start again">↺</button></div>
    </div>`;
  }
  function drawBar(v) {
    const el = v.querySelector('#tw-bar');
    const used = bar.reduce((a, b) => a + b, 0);
    el.innerHTML = bar.map(d => `<div class="tw-cell" style="grid-column:span ${d};--c:${COL[d]}">${pic(d, 0.9, COL[d])}<div class="bl">${'<i></i>'.repeat(d)}</div></div>`).join('') + '<span class="slot"></span>'.repeat(Math.max(0, 4 - used));
  }
  function bindTry(v) {
    v.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
      if (v.querySelector('#tw-bar').classList.contains('busy')) return;
      const d = +b.dataset.add, used = bar.reduce((a, x) => a + x, 0);
      try { Sound.unlock(); Sound.seq([{ m: PITCH, d: Math.min(d, 1.5) }], 140); } catch (e) { /* ignore */ }
      bar.push(d); drawBar(v);
      const el = v.querySelector('#tw-bar');
      if (used + d > 4) {   // too much: the bar wobbles and spills
        el.classList.add('over');
        later(() => { el.classList.remove('over'); bar.pop(); drawBar(v); }, 800);
      } else if (used + d === 4) {   // exactly full: it glows and plays
        el.classList.add('full', 'busy');
        const cells = [...el.children].filter(c => c.classList.contains('tw-cell')).map((c, k) => ({ el: c, d: bar[k], row: el }));
        const t = playRow(cells);
        later(() => {
          el.classList.remove('full', 'busy');
          stars = Math.min(3, stars + 1); bar = [];
          v.querySelector('.tw-stars').innerHTML = '⭐'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars));
          drawBar(v);
          if (stars === 3) v.querySelector('.tw-stars').classList.add('done');
        }, t + 400);
      }
    });
    v.querySelector('#tw-undo').onclick = () => { bar.pop(); drawBar(v); };
    v.querySelector('#tw-clear').onclick = () => { bar = []; drawBar(v); };
  }

  /* ---------- ✅ CHECK: four picture questions ---------- */
  let qs = [], qi = 0, score = 0;
  function makeQs() {
    const vals = [4, 3, 2, 1];
    const shuffled = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
    const out = [];
    shuffled(vals).slice(0, 2).forEach(d => out.push({ type: 'dots', d }));     // a note → how many beats?
    shuffled(vals).slice(0, 2).forEach(d => out.push({ type: 'note', d }));     // beats → which note?
    return shuffled(out);
  }
  function check() {
    if (qi >= qs.length) {
      return `<div class="tw-done"><div class="tw-big">${'⭐'.repeat(score)}${'☆'.repeat(qs.length - score)}</div>
        <div class="tw-go">${score === qs.length ? `<button class="btn primary big" data-go="#stage/${stageId}" aria-label="Back to the camp">⛺ →</button>` : ''} <button class="btn big" id="tw-again" aria-label="Try again">↺</button></div></div>`;
    }
    const q = qs[qi];
    const prog = `<div class="tw-prog">${qs.map((_, i) => `<i class="${i < qi ? 'past' : i === qi ? 'now' : ''}"></i>`).join('')}</div>`;
    if (q.type === 'dots') {
      return `${prog}<div class="tw-q">${pic(q.d, 1.6)}<span class="tw-arrow">→</span><span class="tw-qm">${'?'}</span></div>
        <div class="tw-opts">${[1, 2, 3, 4].map(n => `<button class="tw-opt" data-ans="${n}" aria-label="${n}"><span class="tw-dots">${dots(n)}</span></button>`).join('')}</div>`;
    }
    return `${prog}<div class="tw-q"><span class="tw-dots big">${dots(q.d)}</span><span class="tw-arrow">→</span><span class="tw-qm">?</span></div>
      <div class="tw-opts">${[4, 3, 2, 1].map(n => `<button class="tw-opt" data-ans="${n}" aria-label="${n}">${pic(n, 1.1)}</button>`).join('')}</div>`;
  }
  function bindCheck(v) {
    v.querySelectorAll('[data-ans]').forEach(b => b.onclick = () => {
      if (v.querySelector('.tw-opts.answered')) return;
      const q = qs[qi], ok = +b.dataset.ans === q.d;
      v.querySelector('.tw-opts').classList.add('answered');
      b.classList.add(ok ? 'right' : 'wrong');
      if (!ok) v.querySelector(`[data-ans="${q.d}"]`).classList.add('right');
      try { Sound.unlock(); Sound.seq([{ m: ok ? 76 : 60, d: 0.5 }, { m: ok ? 79 : 59, d: 1 }], 160); } catch (e) { /* ignore */ }
      if (ok) score++;
      later(() => { qi++; render(); }, ok ? 900 : 1700);
    });
    const again = v.querySelector('#tw-again');
    if (again) again.onclick = () => { qs = makeQs(); qi = 0; score = 0; render(); };
    v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
  }

  /* ---------- the card ---------- */
  function render() {
    clearTimers();
    const v = document.getElementById('view');
    const st = (A && A.byId && A.byId(stageId)) || { title: '' };
    const tabs = [['watch', '👀'], ['try', '✋'], ['check', '✅']];
    v.innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-back aria-label="Back to the camp">← ⛺</button></div>
      <div class="card tutor-card">
        <div class="tw-head"><span class="tw-tv">📺</span><b>${(st.title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</b></div>
        <div class="tw-tabs" role="tablist">${tabs.map(([k, ic], i) => `<button role="tab" class="tw-tab ${step === k ? 'on' : ''}" data-step="${k}" aria-selected="${step === k}"><span>${ic}</span><small>${i + 1}</small></button>`).join('<span class="tw-tabline"></span>')}</div>
        <div class="tw-body">${step === 'watch' ? watch() : step === 'try' ? tryIt() : check()}</div>
        <div class="tw-next">${step !== 'check' ? `<button class="btn primary" data-step="${step === 'watch' ? 'try' : 'check'}" aria-label="Next">${step === 'watch' ? '✋' : '✅'} →</button>` : ''}</div>
      </div>`;
    v.querySelector('[data-back]').onclick = () => { clearTimers(); location.hash = '#stage/' + stageId; };
    v.querySelectorAll('[data-step]').forEach(b => b.onclick = () => { step = b.dataset.step; if (step === 'check' && (!qs.length || qi >= qs.length)) { qs = makeQs(); qi = 0; score = 0; } render(); });
    if (step === 'watch') bindWatch(v);
    else if (step === 'try') { drawBar(v); bindTry(v); }
    else bindCheck(v);
    window.scrollTo(0, 0);
  }
  const CARDS = { values: 'l1-values' };            // tutor card → the camp it belongs to
  const forStage = id => Object.keys(CARDS).find(k => CARDS[k] === id);
  function view(id, api) {
    if (!CARDS[id]) return false;
    A = api; stageId = CARDS[id];
    step = 'watch'; bar = []; stars = 0; qs = makeQs(); qi = 0; score = 0;
    render();
    return true;
  }
  return { view, forStage, stop: clearTimers };
})();
