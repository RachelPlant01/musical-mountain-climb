/* =====================================================================
   Musical Mountain Climb — app (screens, progress, scaffolding flow)
   Progress is saved in this browser (localStorage). Pupils can move it
   to another device with the "Progress code" in Settings.
   ===================================================================== */
(() => {
  const $ = s => document.querySelector(s);
  const LEVELS = Content.LEVELS;
  const ALL = LEVELS.flatMap(L => L.stages);
  const EXTRAS = LEVELS.flatMap(L => L.extras || []);   // side-trail camps: open with their level, never block a checkpoint
  const byId = id => ALL.find(s => s.id === id) || EXTRAS.find(s => s.id === id);
  const levelOf = n => LEVELS.find(L => L.n === n);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- saved progress ---------------- */
  // Teacher view: teacher.html sets window.MMC_TEACHER = true before this script runs.
  const TEACHER = window.MMC_TEACHER === true;
  const KEY = TEACHER ? 'musical-mountain-climb-teacher-v1' : 'musical-mountain-climb-v1';
  const DEFAULT = () => ({ passport: { name: '', instrument: '', school: '' }, settings: { clef: 'treble', target: 10, sound: true }, stages: {}, checkpoints: {}, unlockAll: false, practice: {}, checklist: {}, coins: 0, coinsTotal: 0, coinsV: 1, owned: {}, myInst: '', trails: {}, comps: {}, perf: [], stamps: {}, care: {}, bonus: {}, sessions: 0, bandSeed: Math.floor(Math.random() * 1e6), avatar: Avatar.DEFAULT() });
  /* Coins: earned for correct answers and milestones, spent in the climber shop (#climber). */
  const COINS = { own: 2, help: 1, mastered: 1, camp: 20, check: 50, recheck: 5,
    trailX: 2,        // side-trail camps pay double for each right answer
    trailCamp: 50,    // mastering a side-trail camp
    fiveDays: 50,     // practising on 5 days in one week (once a week)
    trailblazer: 150  // doing everything on a level: every camp, the checkpoint, the teacher sign-off and every side trail
  };
  // Turn saved data (from this device, a progress code or the server) into a full progress object.
  function hydrate(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const s = Object.assign(DEFAULT(), raw);
    s.settings = Object.assign(DEFAULT().settings, raw.settings);
    s.avatar = Object.assign(Avatar.DEFAULT(), raw.avatar);
    s.owned = Object.assign({}, raw.owned);
    if (!Array.isArray(s.perf)) s.perf = [];
    ['trails', 'comps', 'stamps', 'care', 'bonus'].forEach(k => { if (!s[k] || typeof s[k] !== 'object') s[k] = {}; });
    s.coins = Math.max(0, +s.coins || 0); s.coinsTotal = Math.max(s.coins, +s.coinsTotal || 0);
    if (raw.coinsV == null) {
      // Progress from before coins existed: pay back coins for what has already been climbed.
      const st = Object.values(s.stages || {}), cp = Object.values(s.checkpoints || {});
      const back = st.reduce((a, r) => a + (r.correct || 0) + (r.mastered ? COINS.camp : 0), 0) + cp.filter(c => c.passed).length * COINS.check;
      s.coins += back; s.coinsTotal += back;
    }
    return s;
  }
  let S;
  try { S = hydrate(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = DEFAULT(); }
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const save = () => { saveLocal(); queueSync(); };
  const applySettings = () => { Content.cfg.clef = S.settings.clef; Sound.setEnabled(S.settings.sound); };
  // Teacher view: everything open, and 5,000 coins given once to try the shop (spending then works like a pupil's).
  if (TEACHER) { S.unlockAll = true; if (!S.teacherCoins) { S.coins += 5000; S.coinsTotal += 5000; S.teacherCoins = 1; saveLocal(); } document.body.classList.add('teacher'); }
  applySettings();

  const rec = id => S.stages[id] || (S.stages[id] = { pts: 0, correct: 0, attempts: 0, mastered: false });
  const mastered = id => !!(S.stages[id] && S.stages[id].mastered);
  /* A level is complete when all three are done: the app checkpoint, the practical unit test signed off by the
     teacher, and the performance (also confirmed by the teacher). Only then does the next level open. */
  const checkPassed = n => !!(S.checkpoints['l' + n] && S.checkpoints['l' + n].passed);
  const signOff = (prog, n) => {            // { practical, perf } – each { date, by } or null
    const st = (prog.stamps || {})['l' + n];
    if (!st) return { practical: null, perf: null };
    if (st.date && !('practical' in st) && !('perf' in st)) return { practical: st, perf: st };   // an earlier "level passed" stamp counts for both
    return { practical: st.practical || null, perf: st.perf || null };
  };
  const levelDone = (prog, n) => { const cp = (prog.checkpoints || {})['l' + n], so = signOff(prog, n); return !!(cp && cp.passed && so.practical && so.perf); };
  const levelPassed = n => levelDone(S, n);
  const levelOpen = n => S.unlockAll || n === 1 || levelPassed(n - 1);
  const stageOpen = s => S.unlockAll || (s.extra ? levelOpen(s.level) : levelOpen(s.level) && (s.index === 0 || mastered(levelOf(s.level).stages[s.index - 1].id)));
  const checkOpen = L => S.unlockAll || (levelOpen(L.n) && L.stages.every(s => mastered(s.id)));
  const target = () => +S.settings.target || 10;

  // The header is sticky and its height changes with screen width; sticky panels sit just below it.
  function headerHeight() { const h = document.querySelector('header'); if (h) document.documentElement.style.setProperty('--hh', h.offsetHeight + 'px'); }
  window.addEventListener('resize', headerHeight);

  /* ---------------- coins ---------------- */
  function showCoins(bump) {
    const el = $('#coins'); if (!el) return;
    el.querySelector('b').textContent = S.coins;
    if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  function earn(n) {
    if (n > 0) { S.coins += n; S.coinsTotal += n; }
    save(); showCoins(n > 0);
  }

  function currentCamp() {
    for (const L of LEVELS) {
      for (const s of L.stages) if (!mastered(s.id)) return { kind: 'stage', id: s.id, level: L.n };
      if (!checkPassed(L.n)) return { kind: 'check', id: 'cp-' + L.id, level: L.n };
      if (!levelPassed(L.n)) return { kind: 'signoff', id: 'cp-' + L.id, level: L.n };
    }
    return { kind: 'top' };
  }

  /* ---------------- online progress (climber codes) ----------------
     Only the code, a hashed PIN (in the database) and the climbing progress go online.
     The passport (name, instrument, school) never leaves this device. */
  const SESSION_KEY = 'musical-mountain-climb-session';
  const DIRTY_KEY = 'musical-mountain-climb-unsynced';
  let session = null;
  if (!TEACHER && Cloud.ready) { try { session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) {} }
  let syncTimer = null, syncMsg = '', syncCls = '';
  const cloudCopy = () => { const c = JSON.parse(JSON.stringify(S)); delete c.passport; delete c.unlockAll; return c; };
  function setSync(cls, msg) { syncCls = cls; syncMsg = msg; showSync(); }
  function showSync() { const el = $('#sync'); if (!el) return; el.hidden = !session; el.textContent = syncMsg; el.className = 'sync ' + syncCls; }
  function queueSync() {
    if (!session || !Cloud.ready) return;
    try { localStorage.setItem(DIRTY_KEY, '1'); } catch (e) {}
    setSync('wait', '☁️ Saving…');
    clearTimeout(syncTimer); syncTimer = setTimeout(pushNow, 1500);
  }
  async function pushNow() {
    if (!session) return false;
    clearTimeout(syncTimer);
    try {
      const r = await Cloud.rpc('mmc_save', { p_code: session.code, p_pin: session.pin, p_progress: cloudCopy() });
      if (r && r.ok) { localStorage.removeItem(DIRTY_KEY); setSync('ok', '☁️ Saved online'); return true; }
      setSync('bad', '⚠️ Not saved – sign in again');
    } catch (e) { setSync('bad', '⚠️ Offline – saved on this device for now'); }
    return false;
  }
  window.addEventListener('online', () => { if (localStorage.getItem(DIRTY_KEY)) pushNow(); });
  function loadFrom(progress) {
    const pass = S.passport;
    S = hydrate(progress);
    S.passport = pass; S.unlockAll = false;
    saveLocal(); applySettings();
  }
  // parent signatures come only from the server's own record (a pupil can't write them)
  function keepSigned(r) { if (!session) return; session.signed = r.signed || {}; session.parent = !!r.parent; try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (e) {} }
  async function pullOnStart() {
    if (!session) return;
    if (localStorage.getItem(DIRTY_KEY)) { pushNow(); return; }
    try {
      const r = await Cloud.rpc('mmc_login', { p_code: session.code, p_pin: session.pin });
      if (r && r.ok) {
        keepSigned(r);
        if (r.progress && Object.keys(r.progress).length) { loadFrom(r.progress); if (!/^#(stage|check)\//.test(location.hash)) render(); }
        setSync('ok', '☁️ Saved online');
      } else setSync('bad', '⚠️ ' + ((r && r.error) || 'Sign in again'));
    } catch (e) { setSync('bad', '⚠️ Offline – saving on this device'); }
  }

  /* ---------------- routing ---------------- */
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  window.addEventListener('hashchange', render);
  document.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => go(b.dataset.nav)));

  function render() {
    clearTimeout(render.tb); render.tb = setTimeout(checkTrailblazer, 900);
    Trails.leave();
    Sound.stop();
    Content.cfg.myInst = S.myInst;
    closeModal();
    const h = location.hash.replace(/^#/, '') || 'map';
    const [view, arg] = h.split('/');
    document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === '#' + view));
    $('#hello').textContent = TEACHER ? '👩‍🏫 Teacher view – every camp open, answers available. Nothing here affects pupils.' : S.passport.name ? `Climber: ${S.passport.name}${session ? ' · ' + session.code : ''}` : session ? `Climber code: ${session.code}` : 'Climb the mountain, one camp at a time!';
    const nc = $('#nav-code'); if (nc) { nc.hidden = TEACHER || !Cloud.ready; nc.querySelector('span').textContent = session ? session.code : 'Sign in'; }
    const ncl = $('#nav-class'); if (ncl) ncl.hidden = !TEACHER;
    showSync(); showCoins(); headerHeight();
    if (Trails.view(view, arg)) return;
    if (view !== 'tutor') Tutor.stop();
    if (view === 'tutor' && Tutor.view(arg, { byId })) return;
    if (view === 'welcome') return welcomeView(false);
    if (view === 'map' && !TEACHER && !S.seenWelcome) return welcomeView(true);
    if (view === 'climber') return climberView();
    if (view === 'instrument') return instrumentView();
    if (view === 'code') return codeView();
    if (view === 'class' && TEACHER) return classView();
    if (view === 'stage' && byId(arg)) return stageView(byId(arg));
    if (view === 'check' && LEVELS.find(L => L.id === arg)) return checkView(LEVELS.find(L => L.id === arg));
    if (view === 'kit') return kitView();
    if (view === 'log') return logView();
    if (view === 'settings') return settingsView();
    return mapView();
  }

  /* ---------------- modal ---------------- */
  function modal(html, buttons = []) {
    const m = $('#modal');
    m.innerHTML = `<div class="modal-card">${html}<div class="modal-btns">${buttons.map((b, i) => `<button class="btn ${b.primary ? 'primary' : ''}" data-i="${i}">${b.label}</button>`).join('')}</div></div>`;
    m.classList.add('open');
    m.querySelectorAll('[data-i]').forEach(el => el.addEventListener('click', () => { const b = buttons[+el.dataset.i]; if (!b.keep) closeModal(); b.run && b.run(); }));   // keep: the button closes the box itself (e.g. after checking a PIN)
  }
  function closeModal() { const m = $('#modal'); m.classList.remove('open'); m.innerHTML = ''; }

  /* ================= THE MOUNTAIN ================= */
  function campList() {
    const list = [];
    LEVELS.forEach(L => {
      L.stages.forEach(s => list.push({ kind: 'stage', s, L }));
      list.push({ kind: 'check', L });
    });
    return list;
  }
  function mountainSVG() {
    const camps = campList();
    const W = 360, H = 780, peakY = 40, baseY = H;
    // right-hand edge of the mountain (mirrored for the left)
    const EDGE = [[peakY, 0], [130, 52], [260, 108], [430, 140], [H, 200]];
    const halfW = y => { for (let k = 1; k < EDGE.length; k++) { const [y0, w0] = EDGE[k - 1], [y1, w1] = EDGE[k]; if (y <= y1) return w0 + (w1 - w0) * (y - y0) / (y1 - y0); } return 200; };
    const n = camps.length;
    const pts = camps.map((c, i) => {
      const t = i / (n - 1);
      const y = H - 28 - t * (H - 100);
      const amp = Math.min(130, Math.max(10, halfW(y) - 24));
      const x = W / 2 + Math.sin(i * 0.95 + 0.4) * amp;
      return { x, y };
    });
    const mtPath = `M${W / 2} ${peakY} ` + EDGE.slice(1).map(([y, w]) => `L${W / 2 + w} ${y}`).join(' ') + ' ' + EDGE.slice(1).reverse().map(([y, w]) => `L${W / 2 - w} ${y}`).join(' ') + ' Z';
    // level band boundaries (y of first camp of each level)
    let idx = 0;
    const bands = LEVELS.map(L => { const first = idx; idx += L.stages.length + 1; return { L, y0: pts[first].y + 16, y1: pts[idx - 1].y - 14 }; });
    const cur = currentCamp();
    let s = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3ff"/><stop offset="1" stop-color="#eef7ff"/></linearGradient>
      <clipPath id="mt"><path d="${mtPath}"/></clipPath></defs>
      <rect width="${W}" height="${H}" fill="url(#sky)"/>
      <circle cx="300" cy="70" r="26" fill="#ffd43b" opacity=".9"/>
      <path d="M-10 ${baseY} L40 330 L120 ${baseY}Z" fill="#c5d3e0"/><path d="M250 ${baseY} L335 300 L380 ${baseY}Z" fill="#c5d3e0"/>
      <g clip-path="url(#mt)">`;
    const cols = ['#69b578', '#3f8f5a', '#a08a64', '#8d99a6'];
    bands.forEach((b, i) => {
      const top = i === bands.length - 1 ? 0 : b.y1 - 4;
      const bottom = i === 0 ? H : bands[i - 1].y1 - 4;
      s += `<rect x="0" y="${top}" width="${W}" height="${bottom - top}" fill="${cols[i]}"/>`;
    });
    s += `<path d="M${W / 2} ${peakY} L${W / 2 + 60} ${peakY + 110} L${W / 2 + 26} ${peakY + 96} L${W / 2 + 4} ${peakY + 122} L${W / 2 - 22} ${peakY + 94} L${W / 2 - 60} ${peakY + 110} Z" fill="#fff" opacity=".95"/>`;
    // trees on the forest band
    for (let k = 0; k < 16; k++) { const y = bands[1].y0 - 10 - (k * 37) % Math.max(20, (bands[1].y0 - bands[1].y1)); const x = W / 2 + ((k * 73) % 300) - 150; s += `<path d="M${x} ${y - 14} l7 14 h-14z" fill="#24693f" opacity=".55"/>`; }
    s += `</g>`;
    // trail
    s += `<polyline points="${pts.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ')}" fill="none" stroke="#7a5230" stroke-width="3" stroke-dasharray="6 5" opacity=".8"/>`;
    // band labels
    bands.forEach((b, i) => {
      const y = (b.y0 + b.y1) / 2;
      s += `<g class="band-label"><rect x="4" y="${y - 11}" rx="10" width="${b.L.name.length * 7.4 + 18}" height="22" fill="rgba(255,255,255,.85)"/><text x="13" y="${y + 4}" font-size="12" font-weight="800" fill="#1d2a4d">${b.L.n}. ${b.L.name}</text></g>`;
    });
    // camps
    camps.forEach((c, i) => {
      const p = pts[i];
      if (c.kind === 'stage') {
        const done = mastered(c.s.id), open = stageOpen(c.s);
        const isCur = cur.kind === 'stage' && cur.id === c.s.id;
        s += `<g class="camp ${open ? 'open' : 'locked'} ${isCur ? 'cur' : ''}" data-go="#stage/${c.s.id}" tabindex="${open ? 0 : -1}" role="button" aria-label="${esc(c.s.title)}">
          <circle cx="${p.x}" cy="${p.y}" r="13" fill="${done ? '#fff3bf' : open ? '#fff' : '#ced4da'}" stroke="${done ? '#f59f00' : isCur ? '#e8590c' : '#495057'}" stroke-width="${isCur ? 3.5 : 2}"/>
          <text x="${p.x}" y="${p.y + 5.5}" font-size="${done ? 15 : 11}" text-anchor="middle" font-weight="800" fill="#343a40">${done ? c.s.gear.e : open ? (c.s.kind === 'aural' ? '👂' : '♪') : '🔒'}</text></g>`;
      } else {
        const done = levelPassed(c.L.n), open = checkOpen(c.L);
        const isCur = cur.kind === 'check' && cur.level === c.L.n;
        s += `<g class="camp check ${open ? 'open' : 'locked'} ${isCur ? 'cur' : ''}" data-go="#check/${c.L.id}" tabindex="${open ? 0 : -1}" role="button" aria-label="${esc(c.L.name)} checkpoint">
          <rect x="${p.x - 17}" y="${p.y - 14}" width="34" height="28" rx="8" fill="${done ? '#ffe066' : open ? '#fff' : '#ced4da'}" stroke="${isCur ? '#e8590c' : '#1d2a4d'}" stroke-width="${isCur ? 3.5 : 2.4}"/>
          <text x="${p.x}" y="${p.y + 6}" font-size="16" text-anchor="middle">${done ? c.L.gear.e : open ? '🏁' : '🔒'}</text></g>`;
      }
    });
    // climber
    const ci = cur.kind === 'top' ? n - 1 : camps.findIndex(c => (c.kind === 'stage' && c.s.id === cur.id) || (c.kind === 'check' && cur.kind === 'check' && c.L.n === cur.level));
    const cp = pts[Math.max(0, ci)];
    s += `<g class="climber"><svg x="${(cp.x + 12).toFixed(1)}" y="${(cp.y - 30).toFixed(1)}" width="34" height="42" viewBox="0 0 120 150">${Avatar.inner(S.avatar, { bg: false })}</svg></g>`;
    s += `<text x="${W / 2}" y="${peakY - 12}" font-size="22" text-anchor="middle">${levelPassed(4) ? '🚩' : ''}</text>`;
    return `<svg class="mountain" viewBox="0 0 ${W} ${H}" role="img" aria-label="The mountain map">${s}</svg>`;
  }
  const KIND_ICON = { theory: '♪', aural: '👂', mixed: '♪', compose: '🎼' };
  const KIND_NAME = { theory: 'Theory', aural: 'Listening', mixed: 'Mixed', compose: 'Composition' };
  let mapLv = 0;                    // the level tab picked
  const openSecs = new Set();       // which sections on the Mountain page are unfolded
  function mapView() {
    const cur = currentCamp();
    const gearCount = ALL.filter(s => mastered(s.id)).length + LEVELS.filter(L => levelPassed(L.n)).length;
    const total = ALL.length + LEVELS.length;
    let next = '';
    const needInst = !TEACHER && !Avatar.BY[S.myInst];
    if (cur.kind === 'stage') { const s = byId(cur.id); next = `<button class="btn primary big" data-go="#stage/${s.id}">Continue the climb: ${esc(s.title)} →</button>`; }
    else if (cur.kind === 'check') { const L = levelOf(cur.level); next = `<button class="btn primary big" data-go="#check/${L.id}">🏁 Take the ${esc(L.name)} checkpoint →</button>`; }
    else if (cur.kind === 'signoff') { const L = levelOf(cur.level); next = `<button class="btn primary big" data-go="#log">👩‍🏫 Finish ${esc(L.name)}: practical test &amp; performance with your teacher →</button>`; }
    else next = `<div class="summit-msg">🚩 You have reached the summit – Peak Performer! Keep practising any camp to stay sharp.</div>`;
    if (needInst) next = `<button class="btn primary big" data-go="#instrument">🎒 Start here: choose your instrument →</button>`;
    // which level to show: the one the pupil is on (or the one they picked from the tabs)
    const onLevel = (LEVELS.find(L => levelOpen(L.n) && !levelPassed(L.n)) || LEVELS[LEVELS.length - 1]).n;
    const lv = levelOf(mapLv || onLevel) ? (mapLv || onLevel) : onLevel, L = levelOf(lv);
    const row = (o) => `<button class="camp-row ${o.cls || ''} ${o.done ? 'done' : ''}" ${o.href ? `data-go="${o.href}"` : 'disabled'}>
        <span class="cr-icon">${o.icon}</span>
        <span class="cr-main"><b>${o.title}</b><small>${o.small}</small>${o.pct != null ? `<span class="mini-rope"><i style="width:${o.pct}%"></i></span>` : ''}</span>
        <span class="cr-tag ${o.tag}">${o.tagName}</span></button>`;
    const open = levelOpen(L.n), trails = Trails.list(L.n);
    const compose = trails.filter(t => t.kind === 'compose'), extras = trails.filter(t => t.kind !== 'compose' && !t.abrsm), abrsm = trails.filter(t => t.abrsm);
    const stageRow = st => {
      const r = S.stages[st.id], ok = stageOpen(st), done = mastered(st.id);
      return row({ done, href: ok && '#stage/' + st.id, icon: done ? st.gear.e : ok ? (st.kind === 'aural' ? '👂' : '♪') : '🔒', title: esc(st.title), small: esc(st.desc),
        pct: done ? 100 : Math.min(100, Math.round(((r && r.pts) || 0) / target() * 100)), tag: st.kind, tagName: st.kind === 'aural' ? 'Listening' : st.kind === 'mixed' ? 'Mixed' : 'Theory' });
    };
    const theorySt = L.stages.filter(st => st.kind !== 'aural'), auralSt = L.stages.filter(st => st.kind === 'aural');
    const bp = L.n <= 3 ? Trails.bookProgress(L.n) : null, tp = Trails.tunesProgress(L.n), rp = Trails.rhythmProgress(L.n); const g1p = Trails.grade1Progress(L.n); const dp = Trails.duetProgress(L.n);
    const play = (L.n <= 3 ? row({ cls: 'book', done: bp && bp.n === bp.of, href: open && '#book/l' + L.n, icon: '📖', title: bp ? esc(bp.title) : `Level ${L.n} book`, small: `The exercises for your instrument.${bp ? ` ${bp.n}/${bp.of} ticked.` : ''}`, pct: bp ? Math.round(bp.n / bp.of * 100) : null, tag: 'practical', tagName: 'Play' }) : '')
      + (rp ? row({ cls: 'rhythm', done: rp.n === rp.of, href: open && '#rhythm/l' + L.n, icon: open ? '🥁' : '🔒', title: 'Rhythm Master', small: `Clap, count and play this level's new rhythms. ${rp.n}/${rp.of} ticked.`, pct: Math.round(rp.n / rp.of * 100), tag: 'rhythm', tagName: 'Rhythm' }) : '')
      + row({ cls: 'side tunes', done: tp.of && tp.n === tp.of, href: open && '#tunes/l' + L.n, icon: open ? '🎵' : '🔒', title: 'Popular tunes you should know', small: tp.of ? `${tp.of} famous tunes. ${tp.n}/${tp.of} ticked.` : 'New tunes coming soon!', pct: tp.of ? Math.round(tp.n / tp.of * 100) : null, tag: 'tunes', tagName: 'Tunes' })
      + (dp ? row({ cls: 'side tunes', done: dp.of && dp.n === dp.of, href: open && '#duets/l' + L.n, icon: open ? '🎶' : '🔒', title: L.n === 4 ? 'Duets & four-part pieces' : 'Duets', small: `Play together and get a mark out of 10. ${dp.n}/${dp.of} ticked.`, pct: dp.of ? Math.round(dp.n / dp.of * 100) : null, tag: 'tunes', tagName: 'Together' }) : '')
      + (g1p && g1p.show ? row({ cls: 'side tunes', done: g1p.of && g1p.n === g1p.of, href: open && '#grade1/l' + L.n, icon: open ? '🎓' : '🔒', title: 'ABRSM Grade 1 pieces', small: g1p.of ? `Exam pieces for your instrument. ${g1p.n}/${g1p.of} ticked.` : 'Pieces for your instrument will be added later.', pct: g1p.of ? Math.round(g1p.n / g1p.of * 100) : null, tag: 'tunes', tagName: 'Exam' }) : '')
;
    const composeRows = compose.map(t => row({ cls: 'side', done: t.done, href: open && t.href, icon: t.done ? t.gear.e : open ? KIND_ICON[t.kind] : '🔒', title: esc(t.title), small: esc(t.desc), tag: t.kind, tagName: 'Compose' })).join('');
    // a fold-away section: heading (with progress) always shown, the activities only when tapped
    const nextId = cur.kind === 'stage' ? cur.id : null;
    const sec = (id, icon, title, sum, rows, o = {}) => rows ? `<details class="lbox sec-${id}" data-sec="${id}" ${openSecs.has(L.id + id) ? 'open' : ''}>
        <summary><h4><span class="sec-t">${icon} ${title}</span>${o.next ? '<span class="sec-next">👉 Next</span>' : ''}<small>${sum}</small></h4></summary>${o.extra || ''}${rows}</details>` : '';
    const stSum = list => `${list.filter(st => mastered(st.id)).length}/${list.length} mastered`;
    const playN = (bp ? bp.n : 0) + (rp ? rp.n : 0) + tp.n, playOf = (bp ? bp.of : 0) + (rp ? rp.of : 0) + tp.of;
    const so = signOff(S, L.n);
    const show = row({ cls: 'check', done: checkPassed(L.n), href: checkOpen(L) && '#check/' + L.id, icon: checkPassed(L.n) ? '✅' : checkOpen(L) ? '🏁' : '🔒', title: `Checkpoint: Level ${L.n} test`, small: `10 questions – you need 8 or more.${S.checkpoints[L.id] ? ' Best: ' + S.checkpoints[L.id].best + '/10' : ''}`, tag: 'test', tagName: 'Test' })
      + row({ cls: 'signoff', done: so.practical && so.perf, href: '#log', icon: levelPassed(L.n) ? L.gear.e : so.practical && so.perf ? '✅' : '👩‍🏫', title: 'Your teacher ticks these', small: `${so.practical ? '✅' : '⬜'} Practical test &nbsp; ${so.perf ? '✅' : '⬜'} Performance`, tag: 'practical', tagName: 'Teacher' });
    const exDone = extras.filter(t => t.done).length;
    const extraRows = extras.map(t => row({ cls: 'side', done: t.done, href: open && t.href, icon: t.done ? t.gear.e : open ? KIND_ICON[t.kind] : '🔒', title: esc(t.title), small: esc(t.desc), tag: t.kind, tagName: KIND_NAME[t.kind] })).join('');
    const abrsmRows = abrsm.map(t => row({ cls: 'side', done: t.done, href: open && t.href, icon: t.done ? t.gear.e : open ? '🎓' : '🔒', title: esc(t.title), small: esc(t.desc), tag: 'theory', tagName: 'ABRSM' })).join('');
    const abG = [...new Set(abrsm.map(t => t.abrsm))].join(' & ');
    const nextL = levelOf(L.n + 1), prevL = levelOf(L.n - 1);
    $('#view').innerHTML = `
      <div class="map-layout">
        <section class="card next-card">
          ${TEACHER ? '<div class="tnote">👩‍🏫 <b>Teacher view.</b> Every camp and checkpoint is open. Inside a camp use <b>👁 Show answer</b>, <b>💡 Show all help</b> and <b>⏭ Another question</b>. Progress here is kept separately from pupils’ progress.</div>' : ''}
          ${!TEACHER && Cloud.ready && !session ? '<div class="tnote code-note">🔑 Got a climber code from your teacher? <a href="#code">Sign in</a> to save your climb online.</div>' : ''}
          <h2>What’s next?</h2>
          ${next}
          <div class="stats"><span>🎒 Gear: <b>${gearCount}/${total}</b></span><a href="#climber">🪙 Coins: <b>${S.coins}</b></a></div>
        </section>
        <section class="card map-card">${mountainSVG()}</section>
        <section class="route">
          <div class="level-tabs" role="tablist">${LEVELS.map(x => `<button role="tab" class="lt ${x.n === lv ? 'on' : ''} ${levelPassed(x.n) ? 'passed' : ''}" data-lv="${x.n}" style="--lc:${x.colour}" aria-selected="${x.n === lv}">
            <span>${levelPassed(x.n) ? '✅' : levelOpen(x.n) ? (x.n === onLevel ? '🧗' : '⛺') : '🔒'}</span><b>Level ${x.n}</b><small>${esc(x.name)}</small></button>`).join('')}</div>
          <div class="card level ${open ? '' : 'locked'}" style="--lc:${L.colour}">
            <div class="level-head"><h3>Level ${L.n}: ${L.name}</h3><span class="lgear" title="Level gear">${levelPassed(L.n) ? L.gear.e : '🔒'} ${L.gear.n}</span></div>
            ${open ? `
            <p class="sec-help">Tap a heading to open it.</p>
            ${sec('play', '🎺', 'Play', playOf ? `${playN}/${playOf} ticked` : 'on your instrument', play)}
            ${sec('theory', '♪', 'Theory', stSum(theorySt), theorySt.map(stageRow).join(''), { next: theorySt.some(st => st.id === nextId) })}
            ${sec('aural', '👂', 'Listening', stSum(auralSt), auralSt.map(stageRow).join(''), { next: auralSt.some(st => st.id === nextId) })}
            ${sec('compose', '🎼', 'Composition', `${compose.filter(t => t.done).length}/${compose.length} done`, composeRows)}
            ${sec('show', '🏁', 'Show what you know', `${checkPassed(L.n) ? '✅' : '⬜'} Checkpoint · ${so.practical && so.perf ? '✅' : '⬜'} Teacher`, show, { next: cur.kind !== 'stage' && cur.level === L.n, extra: `<p class="st-bonus">Finish these to complete Level ${L.n}${nextL ? ' and open Level ' + nextL.n : ''}.</p>` })}
            ${sec('extras', '🌲', 'Side trails', `${exDone}/${extras.length} done · 🪙 double coins`, extraRows, { extra: `<p class="st-bonus">${S.bonus[L.id] ? `🏅 <b>Trailblazer!</b> You won the <b>${esc(PRIZES[L.id].name)}</b> ${prizePic(L.id, 54)}` : `Do <b>everything</b> on this level to win a <b>special prize</b> 🎁 and a <b>${COINS.trailblazer}-coin Trailblazer bonus</b>`}</p>` })}
            ${sec('abrsm', '🎓', `ABRSM theory – Grade ${abG}`, `${abrsm.filter(t => t.done).length}/${abrsm.length} done · 🪙 double coins`, abrsmRows, { extra: '<p class="st-bonus">Optional practice for ABRSM theory exams. These don’t affect your checkpoint or Trailblazer prize.</p>' })}`
            : `<div class="locked-msg"><p>🔒 <b>Level ${L.n} opens when you finish Level ${prevL ? prevL.n : 1}.</b></p><p>Pass the Level ${prevL ? prevL.n : 1} checkpoint and get your teacher’s ticks, then come back here!</p>
              <button class="btn" data-lv="${onLevel}">← Back to Level ${onLevel}</button></div>`}
          </div>
        </section>
      </div>`;
    document.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { mapLv = +b.dataset.lv; mapView(); });
    document.querySelectorAll('details[data-sec]').forEach(d => d.ontoggle = () => { const k = L.id + d.dataset.sec; d.open ? openSecs.add(k) : openSecs.delete(k); });
    bindGo();
  }
  function bindGo() {
    document.querySelectorAll('[data-go]').forEach(el => {
      el.addEventListener('click', () => { if (!el.classList.contains('locked')) { Sound.unlock(); go(el.dataset.go); } });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' && !el.classList.contains('locked')) go(el.dataset.go); });
    });
  }

  /* ================= A CAMP (practice) ================= */
  let Q = null;
  function stageView(stage) {
    if (!stageOpen(stage)) return go('#map');
    const L = levelOf(stage.level);
    $('#view').innerHTML = `
      <div class="stage-top">
        <button class="btn ghost" data-go="#map">← Mountain</button>
        <div class="crumb" style="--lc:${L.colour}">Level ${L.n} · ${L.name}</div>
        ${TEACHER ? teacherNav(stage.id) : ''}
      </div>
      <div class="stage-head card">
        <div><h2>${esc(stage.title)} <span class="cr-tag ${stage.kind}">${stage.kind === 'aural' ? 'Listening' : stage.kind === 'mixed' ? 'Mixed' : 'Theory'}</span></h2><p class="muted">${esc(stage.desc)}</p><p class="sqa">📘 ${esc(stage.sqa)}</p>${Tutor.forStage(stage.id) ? `<button class="btn tutor-btn ${Tutor.seen(stage.id) ? '' : 'fresh'}" data-go="#tutor/${Tutor.forStage(stage.id)}" title="Show me how" aria-label="Show me how"><span class="tb-tv">📺</span><b class="tb-label">Show me how</b><span class="tb-steps">👀 ✋ ✅</span></button>` : ''}</div>
        <div class="reward ${mastered(stage.id) ? 'got' : ''}"><span class="gear-big">${stage.gear.e}</span><small>${mastered(stage.id) ? 'You have the' : 'Master this camp to earn the'}</small><b>${esc(stage.gear.n)}</b></div>
      </div>
      <div class="rope card" id="rope"></div>
      <div class="qcard card" id="qcard"></div>`;
    bindGo(); bindJump();
    drawRope(stage);
    newQuestion(stage, 'practice');
  }
  const halfs = v => { const h = Math.round(v * 2) / 2, w = Math.floor(h); return (w || h % 1 === 0 ? String(w) : '') + (h % 1 ? '½' : ''); };
  function teacherNav(id) {
    const i = ALL.findIndex(s => s.id === id);
    const prev = ALL[i - 1], next = ALL[i + 1];
    return `<div class="tnav">${prev ? `<button class="btn small" data-go="#stage/${prev.id}">◀ Previous camp</button>` : ''}
      <select id="jump" aria-label="Jump to a camp">${LEVELS.map(L => `<optgroup label="Level ${L.n}: ${esc(L.name)}">${L.stages.map(s => `<option value="#stage/${s.id}" ${s.id === id ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}<option value="#check/${L.id}">🏁 Checkpoint ${L.n}</option></optgroup>`).join('')}</select>
      ${next ? `<button class="btn small" data-go="#stage/${next.id}">Next camp ▶</button>` : ''}</div>`;
  }
  function bindJump() { const j = $('#jump'); if (j) j.onchange = () => go(j.value); }
  function drawRope(stage) {
    const r = rec(stage.id);
    const t = target();
    const pct = Math.min(100, r.pts / t * 100);
    $('#rope').innerHTML = `<div class="rope-bar"><div class="rope-fill" style="width:${pct}%"></div><span class="rope-climber" style="left:${pct}%">${Avatar.svg(S.avatar, { bg: false, pet: false, w: 44 })}</span><span class="rope-goal">${stage.gear.e}</span></div>
      <div class="rope-text"><b>${halfs(r.pts)} / ${t}</b> steps up the rope${r.mastered ? ' – camp mastered! Keep practising if you like.' : ''}<span class="muted"> · On your own = 1 step · With help or a second try = ½ step</span></div>`;
  }

  function newQuestion(stage, mode) {
    Sound.stop();
    let q;
    for (let tries = 0; tries < 5; tries++) { try { q = stage.gen(); break; } catch (e) { console.error(e); } }
    Q = { q, stage, mode, helpUsed: false, tries: 0, step: -1, done: [], hints: 0, answered: false };
    drawQ();
    if (q.play) setTimeout(() => { if (Q && Q.q === q) q.play(); }, 450);
  }
  const optKey = o => typeof o === 'string' ? o : o.key;
  function optHTML(o, q) {
    if (typeof o === 'string') return esc(o);
    let h = `<span class="opt-letter">${o.key}</span>${(Q.helpUsed && q.showHelpHtml && o.helpHtml) ? o.helpHtml : o.html}`;
    if (Q.helpUsed && q.showSubOnHelp && o.sub && Q.step === -2) h += `<span class="opt-sub">${esc(o.sub)}</span>`;
    return h;
  }
  function drawQ() {
    const { q, mode } = Q;
    const card = $('#qcard');
    const stepping = q.steps && Q.step >= 0;
    const hintsAvail = (q.hints || []).length;
    const stepsAvail = q.steps && Q.step === -1;
    let help = '';
    if (mode === 'practice' && !Q.answered) {
      if (stepsAvail) help = `<button class="btn help" id="help">🪢 Take it step by step</button>`;
      else if (Q.hints < hintsAvail && !stepping) help = `<button class="btn help" id="help">💡 ${Q.hints ? 'Another hint' : 'Need a hint?'}</button>`;
    }
    const step = stepping ? q.steps[Q.step] : null;
    card.innerHTML = `
      ${mode === 'check' ? `<div class="cp-progress">${Q.cpInfo}</div>` : ''}
      <div class="prompt">${q.prompt}</div>
      ${q.visual ? `<div class="visual">${q.visual}</div>` : ''}
      ${q.play ? `<div class="play-row"><button class="btn play" id="play">${q.playLabel || '▶ Play'}</button><button class="btn ghost small" id="stop">■ Stop</button></div>` : ''}
      ${Q.done.length ? `<div class="done-steps">${Q.done.map((d, i) => `<div class="done"><span class="tick">✓</span><div>${d}</div></div>`).join('')}</div>` : ''}
      ${stepping ? `<div class="step-box"><div class="step-n">Step ${Q.step + 1} of ${q.steps.length}</div><div class="prompt small">${step.prompt}</div>${step.visual ? `<div class="visual">${step.visual}</div>` : ''}
        <div class="opts" style="--cols:${step.cols || 2}">${step.options.map(o => `<button class="opt" data-step="${esc(optKey(o))}">${optHTML(o, step)}</button>`).join('')}</div><div class="step-fb" id="stepfb"></div></div>` : ''}
      <div class="hints">${(q.hints || []).slice(0, Q.hints).map((h, i) => `<div class="hint" data-h="${i}">${typeof h === 'string' ? h : h.html}${typeof h === 'object' && h.acts ? `<div class="acts">${h.acts.map((a, k) => `<button class="btn small act" data-h="${i}" data-a="${k}">${a.label}</button>`).join('')}</div>` : ''}</div>`).join('')}</div>
      ${!stepping ? `<div class="opts main ${Q.answered ? 'answered' : ''}" style="--cols:${q.cols || 2}">${q.options.map(o => `<button class="opt" data-k="${esc(optKey(o))}">${optHTML(o, q)}</button>`).join('')}</div>` : ''}
      <div class="fb" id="fb"></div>
      ${TEACHER ? `<div class="tbar"><span>👩‍🏫</span><button class="btn small" id="t-ans">👁 Show answer</button><button class="btn small" id="t-hints">💡 Show all help</button><button class="btn small" id="t-skip">⏭ Another question</button></div>` : ''}
      <div class="q-foot">${help}<span class="spacer"></span><button class="btn primary" id="next" ${Q.answered ? '' : 'hidden'}>${mode === 'check' ? 'Next question →' : 'Next question →'}</button></div>`;
    const play = $('#play'); if (play) play.onclick = () => { Sound.unlock(); q.play(); };
    const stop = $('#stop'); if (stop) stop.onclick = () => Sound.stop();
    const hb = $('#help'); if (hb) hb.onclick = useHelp;
    if (TEACHER) {
      $('#t-ans').onclick = () => {
        card.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('show-ans', b.dataset.k === q.answer));
        if (stepping) card.querySelectorAll('[data-step]').forEach(b => b.classList.toggle('show-ans', b.dataset.step === step.answer));
        $('#fb').innerHTML = `<div class="explain"><b>Answer:</b> ${esc(q.answer)}${stepping ? ` · <b>this step:</b> ${esc(step.answer)}` : ''}<br>${q.explain || ''}</div>${q.reveal ? `<div class="visual">${q.reveal}</div>` : ''}`;
      };
      $('#t-hints').onclick = () => { Q.helpUsed = true; Q.hints = (q.hints || []).length; if (q.steps && Q.step === -1) Q.step = 0; drawQ(); };
      $('#t-skip').onclick = () => Q.mode === 'check' ? (Q.cpLog.push(false), nextCheck()) : newQuestion(Q.stage, 'practice');
    }
    card.querySelectorAll('[data-k]').forEach(b => b.onclick = () => answer(b.dataset.k, b));
    card.querySelectorAll('[data-step]').forEach(b => b.onclick = () => answerStep(b.dataset.step, b));
    card.querySelectorAll('.act').forEach(b => b.onclick = () => { Sound.unlock(); const h = q.hints[+b.dataset.h]; h.acts[+b.dataset.a].run(b.closest('.hint')); });
    const nx = $('#next'); if (nx) nx.onclick = () => Q.mode === 'check' ? nextCheck() : newQuestion(Q.stage, 'practice');
    if (Q.answered) markAnswered();
  }
  function useHelp() {
    Q.helpUsed = true;
    if (Q.q.steps && Q.step === -1) Q.step = 0;
    else Q.hints++;
    drawQ();
  }
  function answerStep(key, btn) {
    const st = Q.q.steps[Q.step];
    const fb = $('#stepfb');
    if (key !== st.answer) {
      btn.classList.add('wrong'); btn.disabled = true;
      fb.innerHTML = '<span class="bad">Not quite – look again and try another.</span>';
      return;
    }
    btn.classList.add('right');
    Q.done.push(st.done || ('✓ ' + esc(st.answer)));
    Q.step++;
    if (Q.step >= Q.q.steps.length) Q.step = -2;
    setTimeout(drawQ, 350);
  }
  function answer(key, btn) {
    if (Q.answered) return;
    const ok = key === Q.q.answer;
    const fb = $('#fb');
    if (ok) {
      Q.answered = true;
      btn.classList.add('right');
      let earned = 1, coins = 0;
      if (Q.mode === 'practice') {
        earned = (Q.helpUsed || Q.tries > 0) ? 0.5 : 1;
        coins = (mastered(Q.stage.id) ? COINS.mastered : earned === 1 ? COINS.own : COINS.help) * (Q.stage.extra ? COINS.trailX : 1);
        award(Q.stage, earned, true);
        earn(coins);
      } else Q.cpScore++;
      fb.innerHTML = `<div class="good">${R.pick(['Brilliant!', 'Spot on!', 'Great climbing!', 'Yes – well done!', 'Nailed it!'])} ${Q.mode === 'practice' ? `<span class="pill">+${earned === 1 ? '1 step' : '½ step'}</span><span class="pill coin">+${coins} 🪙</span>` : ''}</div><div class="explain">${Q.q.explain || ''}</div>${Q.q.reveal ? `<div class="visual">${Q.q.reveal}</div>` : ''}`;
      markAnswered();
      if (Q.mode === 'check') { Q.cpLog.push(true); }
      else checkMastery(Q.stage);
    } else {
      Q.tries++;
      btn.classList.add('wrong'); btn.disabled = true;
      if (Q.mode === 'check' || Q.tries >= 2) {
        Q.answered = true;
        if (Q.mode === 'practice') award(Q.stage, 0, false);
        else { Q.cpLog.push(false); Q.cpWrong.push(Q.stage.id); }
        fb.innerHTML = `<div class="bad">${Q.mode === 'check' ? 'Not this time.' : 'Not quite – here’s the answer.'}</div><div class="explain">${Q.q.explain || ''}</div>${Q.q.reveal ? `<div class="visual">${Q.q.reveal}</div>` : ''}`;
        markAnswered(true);
      } else {
        const canHelp = (Q.q.steps && Q.step === -1) || Q.hints < (Q.q.hints || []).length;
        fb.innerHTML = `<div class="bad">Not quite – have another go${Q.q.play ? ' (you can play it again)' : ''}.${canHelp ? ' Try the <b>help</b> button for a rope up.' : ''}</div>`;
      }
    }
  }
  const R = Content.R;
  function markAnswered(showRight) {
    const card = $('#qcard');
    card.querySelectorAll('[data-k]').forEach(b => { b.disabled = true; if (b.dataset.k === Q.q.answer) b.classList.add('right'); });
    const hb = $('#help'); if (hb) hb.remove();
    const nx = $('#next'); if (nx) { nx.hidden = false; nx.focus({ preventScroll: true }); }
  }
  function award(stage, pts, correct) {
    const r = rec(stage.id);
    r.pts = Math.min(target() * 3, r.pts + pts);
    r.attempts++;
    if (correct) r.correct++;
    save();
    drawRope(stage);
  }
  function checkMastery(stage) {
    const r = rec(stage.id);
    if (!r.mastered && r.pts >= target()) {
      r.mastered = true; r.date = new Date().toISOString().slice(0, 10); earn(stage.extra ? COINS.trailCamp : COINS.camp);
      drawRope(stage);
      const L = levelOf(stage.level);
      const nextS = stage.extra ? null : L.stages[stage.index + 1];
      setTimeout(() => {
        celebrate();
        modal(`<div class="gear-pop">${stage.gear.e}</div><h2>Camp mastered!</h2><p>You have earned the <b>${esc(stage.gear.n)}</b> for <i>${esc(stage.title)}</i>.</p><p class="coin-win">+${stage.extra ? COINS.trailCamp : COINS.camp} 🪙 bonus coins</p>${stage.extra ? '<p>Side trail complete – tick it off in your paper logbook too!</p>' : nextS ? `<p>Next camp: <b>${esc(nextS.title)}</b></p>` : `<p>All the camps on ${esc(L.name)} are done – the <b>checkpoint</b> is open!</p>`}`,
          [{ label: stage.extra ? 'Back to the mountain' : nextS ? 'Next camp →' : '🏁 Go to the checkpoint', primary: true, run: () => go(stage.extra ? '#map' : nextS ? '#stage/' + nextS.id : '#check/' + L.id) }, { label: 'Keep practising here' }, { label: 'Back to the mountain', run: () => go('#map') }]);
      }, 700);
    }
  }
  function celebrate() {
    const box = document.createElement('div'); box.className = 'confetti';
    for (let i = 0; i < 40; i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.background = ['#f59f00', '#e8590c', '#2f9e44', '#1c7ed6', '#ae3ec9'][i % 5]; s.style.animationDelay = Math.random() * 0.5 + 's'; box.appendChild(s); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 2600);
    try { Sound.seq([{ m: 72, d: 0.5 }, { m: 76, d: 0.5 }, { m: 79, d: 0.5 }, { m: 84, d: 1.5 }], 140); } catch (e) {}
  }

  /* ================= CHECKPOINT ================= */
  let CP = null;
  function checkView(L) {
    if (!checkOpen(L)) return go('#map');
    $('#view').innerHTML = `
      <div class="stage-top"><button class="btn ghost" data-go="#map">← Mountain</button><div class="crumb" style="--lc:${L.colour}">Level ${L.n} · ${L.name}</div>${TEACHER ? teacherNav(L.stages[L.stages.length - 1].id).replace('selected', '').replace(`value="#check/${L.id}"`, `value="#check/${L.id}" selected`) : ''}</div>
      <div class="stage-head card"><div><h2>🏁 Checkpoint: Level ${L.n} test</h2><p class="muted">10 questions from every camp on ${esc(L.name)}. No help on this one – you have trained for it! Score <b>8 or more</b> to earn the <b>${esc(L.gear.n)}</b>${L.badge ? ' and unlock <b>' + esc(L.badge) + '</b>' : ''}.</p></div>
      <div class="reward ${levelPassed(L.n) ? 'got' : ''}"><span class="gear-big">${L.gear.e}</span><small>${esc(L.gear.tag)}</small><b>${esc(L.gear.n)}</b></div></div>
      <div class="qcard card" id="qcard"><p>Ready? Find a quiet spot${L.stages.some(s => s.kind !== 'theory') ? ' and turn your sound on (headphones help)' : ''}.</p><button class="btn primary big" id="startcp">Start the checkpoint</button></div>`;
    bindGo(); bindJump();
    $('#startcp').onclick = () => {
      Sound.unlock();
      const order = [];
      while (order.length < 10) order.push(...R.shuffle(L.stages));
      CP = { L, order: order.slice(0, 10), i: 0, score: 0, log: [], wrong: [] };
      nextCheck(true);
    };
  }
  function nextCheck(first) {
    if (!first) { CP.score = Q.cpScore; CP.log = Q.cpLog; CP.wrong = Q.cpWrong; CP.i++; }
    if (CP.i >= 10) return finishCheck();
    const stage = CP.order[CP.i];
    newQuestion(stage, 'check');
    Q.cpScore = CP.score; Q.cpLog = CP.log; Q.cpWrong = CP.wrong;
    Q.cpInfo = `<span>Question <b>${CP.i + 1}</b> of 10</span><span class="dots">${Array.from({ length: 10 }, (_, k) => `<i class="${k < CP.log.length ? (CP.log[k] ? 'y' : 'n') : k === CP.i ? 'c' : ''}"></i>`).join('')}</span><span>Score: <b>${CP.score}</b></span>`;
    drawQ();
  }
  function finishCheck() {
    const L = CP.L, score = CP.score;
    const prev = S.checkpoints[L.id] || { best: 0, passed: false };
    const passed = score >= 8;
    const firstPass = passed && !prev.passed;
    S.checkpoints[L.id] = { best: Math.max(prev.best || 0, score), passed: prev.passed || passed, date: passed ? new Date().toISOString().slice(0, 10) : prev.date };
    const cpCoins = firstPass ? COINS.check : passed ? COINS.recheck : 0;
    if (cpCoins) earn(cpCoins); else save();
    if (passed) {
      celebrate();
      if (levelPassed(L.n)) levelComplete(L.n, `<h2>${score}/10 – Checkpoint passed!</h2>`, cpCoins);
      else {
        const so = signOff(S, L.n);
        modal(`<div class="gear-pop">🏁</div><h2>${score}/10 – Checkpoint passed!</h2>${cpCoins ? `<p class="coin-win">+${cpCoins} 🪙 coins</p>` : ''}
          <p>To finish <b>${esc(L.name)}</b> you also need your teacher to sign off:</p>
          <ul class="todo"><li>${so.practical ? '✅' : '⬜'} Your <b>practical Level ${L.n} test</b></li><li>${so.perf ? '✅' : '⬜'} Your <b>performance</b></li></ul>
          <p>Then you’ll earn the <b>${esc(L.gear.n)}</b>, your concert picture${L.badge ? ', ' + esc(L.badge) : ''}${levelOf(L.n + 1) ? ' and the trail to <b>' + esc(levelOf(L.n + 1).name) + '</b>' : ''}.</p>`,
          [{ label: '📓 Go to my logbook', primary: true, run: () => go('#log') }, { label: 'Back to the mountain', run: () => go('#map') }]);
      }
    } else {
      const weak = [...new Set(CP.wrong)].map(id => byId(id));
      modal(`<div class="gear-pop">⛺</div><h2>${score}/10 – rest at camp</h2><p>You need 8 to pass. Every climber has to rest sometimes!</p>${weak.length ? `<p>Have another practice at:</p><ul class="weak">${weak.map(s => `<li><a href="#stage/${s.id}">${s.kind === 'aural' ? '👂' : '♪'} ${esc(s.title)}</a></li>`).join('')}</ul>` : ''}`,
        [{ label: 'Try the checkpoint again', primary: true, run: () => go('#check/' + L.id) }, { label: 'Back to the mountain', run: () => go('#map') }]);
      document.querySelectorAll('.weak a').forEach(a => a.addEventListener('click', closeModal));
    }
  }

  /* ---- the special prize for doing everything on a level (the Trailblazer) ---- */
  // Each vehicle is drawn in a 120×80 box. r = the climber riding it (drawn at the right layer), '' for the plain picture.
  const leg = (x, d) => `<g class="leg ${d}"><rect x="${x}" y="50" width="6" height="23" rx="2.5" fill="#8b5a2b" stroke="#5c3a1a" stroke-width="1.2"/><rect x="${x - 1}" y="70" width="8" height="4" rx="1" fill="#1a1a1a"/></g>`;
  const wheel = (x, y, r) => `<g class="spin"><circle cx="${x}" cy="${y}" r="${r}" fill="#212529"/><circle cx="${x}" cy="${y}" r="${r * .42}" fill="#adb5bd"/><rect x="${x - r * .42}" y="${y - 1}" width="${r * .84}" height="2" fill="#495057"/><rect x="${x - 1}" y="${y - r * .42}" width="2" height="${r * .84}" fill="#495057"/></g>`;
  const PRIZES = {
    l1: { name: 'Pack Horse', tag: 'carries your kit up the mountain', svg: (r = '') => `
      <ellipse cx="60" cy="74" rx="40" ry="3" fill="#000" opacity=".12"/>
      ${leg(44, 'b')}${leg(70, 'a')}
      <g fill="#8b5a2b" stroke="#5c3a1a" stroke-width="1.2"><ellipse cx="60" cy="46" rx="30" ry="13"/><path d="M82 42 L94 20 L104 22 L106 30 L98 32 L90 50 Z"/></g>
      ${leg(34, 'a')}${leg(80, 'b')}
      <path d="M94 20 L92 13 L98 19 Z" fill="#5c3a1a"/>
      <path d="M93 22 Q86 30 84 42" stroke="#3b2410" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path class="tail" d="M30 40 Q20 44 22 60" stroke="#3b2410" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="99" cy="24" r="1.6" fill="#1a1a1a"/>
      ${r ? '' : '<rect x="52" y="22" width="14" height="10" rx="2" fill="#fab005" stroke="#b07c00" stroke-width="1"/>'}
      ${r ? `<svg x="40" y="-2" width="38" height="36" viewBox="0 0 120 112">${r}</svg>` : ''}
      <rect x="46" y="31" width="26" height="8" rx="3" fill="#c0392b" stroke="#7b241c" stroke-width="1"/>
      <rect x="40" y="38" width="15" height="16" rx="3" fill="#2f9e44" stroke="#1b5e20" stroke-width="1.2"/>
      <rect x="64" y="38" width="15" height="16" rx="3" fill="#2f9e44" stroke="#1b5e20" stroke-width="1.2"/>
      <path d="M44 44 H51 M68 44 H75" stroke="#fab005" stroke-width="2"/>` },
    l2: { name: 'Quad Bike', tag: 'zooms you along the forest tracks', svg: (r = '') => `
      <ellipse cx="60" cy="74" rx="44" ry="3" fill="#000" opacity=".12"/>
      <rect x="48" y="32" width="20" height="6" rx="3" fill="#212529"/>
      ${r ? `<svg x="38" y="0" width="38" height="36" viewBox="0 0 120 112">${r}</svg>` : ''}
      <path d="M24 50 L36 40 H58 L66 34 H84 L98 48 L96 56 H26 Z" fill="#1c7c54" stroke="#0f4d33" stroke-width="1.5"/>
      <path d="M80 34 L76 22 M72 22 H82" stroke="#495057" stroke-width="3" stroke-linecap="round"/>
      <rect x="22" y="44" width="16" height="4" rx="1" fill="#adb5bd"/><rect x="86" y="44" width="16" height="4" rx="1" fill="#adb5bd"/>
      <circle cx="96" cy="46" r="2.5" fill="#ffd43b" stroke="#f08c00"/>
      ${wheel(32, 62, 12)}${wheel(88, 62, 12)}
      <path d="M44 56 H76" stroke="#0f4d33" stroke-width="3"/>` },
    l3: { name: 'Snowmobile', tag: 'races you over the snowy ridge', svg: (r = '') => `
      <ellipse cx="60" cy="75" rx="48" ry="3" fill="#000" opacity=".12"/>
      ${r ? '<g class="spray"><circle cx="10" cy="64" r="5" fill="#fff"/><circle cx="4" cy="58" r="4" fill="#fff"/><circle cx="12" cy="54" r="3" fill="#fff"/></g>' : ''}
      <path d="M14 72 H74" stroke="#495057" stroke-width="3" stroke-linecap="round"/>
      <path d="M70 72 Q100 72 106 64" stroke="#495057" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M86 56 L84 70 M96 56 L98 66" stroke="#495057" stroke-width="2.5"/>
      <rect x="16" y="56" width="58" height="12" rx="6" fill="#343a40"/>
      ${[24, 36, 48, 60].map(x => `<g class="spin"><circle cx="${x}" cy="62" r="4" fill="#868e96"/><rect x="${x - 3}" y="61.3" width="6" height="1.4" fill="#495057"/></g>`).join('')}
      ${r ? `<svg x="25" y="6" width="38" height="36" viewBox="0 0 120 112">${r}</svg>` : ''}
      <path d="M18 56 L26 44 H58 L66 36 L84 38 L100 52 L98 58 H18 Z" fill="#e8590c" stroke="#a33d06" stroke-width="1.5"/>
      <path d="M66 36 L72 26 L80 28 L78 38 Z" fill="#a5d8ff" stroke="#1971c2" stroke-width="1.2" opacity=".85"/>
      ${r ? '' : '<rect x="30" y="38" width="26" height="7" rx="3.5" fill="#212529"/>'}
      <path d="M70 44 H96" stroke="#fff" stroke-width="2.5" opacity=".7"/>
      <circle cx="98" cy="50" r="2.5" fill="#ffd43b" stroke="#f08c00"/>` },
    l4: { name: 'Helicopter', tag: 'flies you to the very top', svg: (r = '', id = 'h') => `
      <g class="rotor"><path d="M14 22 H106" stroke="#343a40" stroke-width="3" stroke-linecap="round"/></g>
      <rect x="57" y="22" width="6" height="8" fill="#343a40"/>
      <path d="M40 52 Q40 30 64 30 H74 Q92 30 92 50 Q92 60 80 60 H48 Q40 60 40 52 Z" fill="#1971c2" stroke="#0b4f8a" stroke-width="1.5"/>
      ${r ? `<clipPath id="${id}w"><path d="M70 33 Q89 34 90 49 H70 Z"/></clipPath><path d="M70 33 Q89 34 90 49 H70 Z" fill="#d0ebff"/><g clip-path="url(#${id}w)"><svg x="66" y="30" width="24" height="24" viewBox="30 22 60 60">${r}</svg></g><path d="M70 33 Q89 34 90 49 H70 Z" fill="#a5d8ff" opacity=".35" stroke="#0b4f8a" stroke-width="1.2"/>`
        : '<path d="M74 34 Q88 36 89 48 H74 Z" fill="#a5d8ff" stroke="#0b4f8a" stroke-width="1.2"/>'}
      <rect x="54" y="36" width="12" height="11" rx="2" fill="#a5d8ff" stroke="#0b4f8a" stroke-width="1.2"/>
      <path d="M42 42 L12 38 L12 46 L42 50 Z" fill="#1971c2" stroke="#0b4f8a" stroke-width="1.5"/>
      <g class="tail-rotor"><path d="M12 30 V52" stroke="#343a40" stroke-width="2.5" stroke-linecap="round"/></g>
      <path d="M52 60 L50 70 M80 60 L82 70 M42 70 H92" stroke="#343a40" stroke-width="3" stroke-linecap="round"/>
      <path d="M44 52 H66" stroke="#fab005" stroke-width="3"/>` }
  };
  const prizePic = (k, w = 120) => `<svg viewBox="0 0 120 80" width="${w}" height="${Math.round(w * 2 / 3)}" role="img" aria-label="${PRIZES[k].name}">${PRIZES[k].svg()}</svg>`;
  // The climber riding their prize, moving through that level's scenery.
  let rideUid = 0;
  function rideScene(k, w = 320) {
    const id = 'rd' + (++rideUid);
    const rider = Avatar.inner(Object.assign({}, S.avatar, { hand: null, carry: null }), { bg: false, pet: false });
    const W = 240, H = 120;
    const twice = f => f(0) + f(W);
    const scen = {
      l1: { sky: '#d0ebff', ground: '#69db7c', far: '#8d99a6', deco: o => [20, 90, 150, 210].map((x, i) => i % 2 ? `<circle cx="${x + o}" cy="106" r="2.5" fill="#fab005"/><circle cx="${x + o + 6}" cy="109" r="2" fill="#f783ac"/>` : `<ellipse cx="${x + o}" cy="107" rx="6" ry="4" fill="#adb5bd"/>`).join('') },
      l2: { sky: '#c3fae8', ground: '#8c6239', far: '#2b8a3e', deco: o => [10, 70, 130, 190].map(x => `<rect x="${x + o + 7}" y="72" width="5" height="24" fill="#6b4226"/><path d="M${x + o} 78 L${x + o + 9.5} 46 L${x + o + 19} 78 Z" fill="#2f9e44"/>`).join('') },
      l3: { sky: '#e7f5ff', ground: '#f8f9fa', far: '#adb5bd', deco: o => [30, 100, 170, 230].map(x => `<path d="M${x + o} 98 l6 -10 l6 10 Z" fill="#dee2e6"/>`).join('') },
      l4: { sky: '#a5d8ff', ground: null, far: '#868e96', deco: o => [20, 100, 180].map((x, i) => `<g fill="#fff" opacity=".9"><ellipse cx="${x + o}" cy="${30 + i * 18}" rx="18" ry="7"/><ellipse cx="${x + o + 10}" cy="${26 + i * 18}" rx="11" ry="7"/></g>`).join('') }
    }[k];
    const hills = k === 'l4'
      ? `<path d="M0 120 L50 70 L70 88 L110 40 L150 82 L180 66 L240 120 Z" fill="#868e96"/><path d="M110 40 L122 54 L114 52 L106 58 L98 52 Z" fill="#fff"/><path d="M110 40 V26 L124 31 L110 36" fill="#e8590c"/>`
      : `<g class="far">${twice(o => `<path d="M${o} 100 L${o + 40} 62 L${o + 70} 84 L${o + 110} 52 L${o + 150} 88 L${o + 190} 60 L${o + 240} 100 Z" fill="${scen.far}" opacity=".55"/>`)}</g>`;
    const ground = scen.ground ? `<rect y="98" width="${W}" height="22" fill="${scen.ground}"/>` : '';
    return `<svg class="ride ride-${k}" viewBox="0 0 ${W} ${H}" width="${w}" height="${Math.round(w * H / W)}" role="img" aria-label="Your climber riding the ${PRIZES[k].name}">
      <rect width="${W}" height="${H}" fill="${scen.sky}"/>${hills}${ground}
      <g class="near">${twice(scen.deco)}</g>
      <g class="veh"><svg x="45" y="${k === 'l4' ? 0 : 8}" width="150" height="100" viewBox="0 0 120 80" overflow="visible">${PRIZES[k].svg(rider, id)}</svg></g>
    </svg>`;
  }

  // Everything on a level: every camp, the checkpoint, the teacher sign-off and every side trail.
  const everything = n => { const L = levelOf(n); return levelPassed(n) && L.stages.every(s => mastered(s.id)) && Trails.list(n).filter(t => !t.abrsm).every(t => t.done); };   // ABRSM theory trails are optional extras
  // 50-coin bonus, once a week, when a parent has signed off at least 5 practice days for that week
  // (parent signatures only come from the server, so a pupil can't award it to themselves)
  function checkFiveDays(P, wk) {
    const g = session && session.signed && session.signed[wk];
    if (!P || P.bonus5 || !g || g.days < 5) return false;
    P.bonus5 = new Date().toISOString().slice(0, 10); earn(COINS.fiveDays); save();
    if (document.querySelector('.five-tip')) logView();   // show the 'bonus earned' line straight away
    later5 = () => { celebrate(); modal(`<div class="gear-pop">🗓️</div><h2>Five days of practice!</h2><p>A parent has signed off <b>5 days</b> of practice this week (starting ${fmtDay(wk + "T12:00:00")}) – that’s how players get better.</p><p class="coin-win">+${COINS.fiveDays} 🪙 bonus coins</p>`, [{ label: 'Brilliant!', primary: true }]); };
    setTimeout(() => { if (later5) { const f = later5; later5 = null; f(); } }, document.querySelector('#modal .modal-card') ? 1200 : 200);
    return true;
  }
  let later5 = null;
  function checkTrailblazer() {
    if (document.querySelector('#modal .modal-card')) return;          // wait until any other message is closed
    const L = LEVELS.find(L => !S.bonus[L.id] && everything(L.n));
    if (!L) return;
    S.bonus[L.id] = new Date().toISOString().slice(0, 10); earn(COINS.trailblazer); save(); celebrate();
    const P = PRIZES[L.id];
    modal(`<div class="prize-pop">${rideScene(L.id, 300)}</div><h2>Level ${L.n} Trailblazer!</h2><p class="prize-win">🎁 You’ve won the <b>${esc(P.name)}</b> – it ${esc(P.tag)}!</p><p>You’ve done <b>everything</b> on ${esc(L.name)} – every camp, the checkpoint, your practical test and performance, and every side trail.</p><p class="coin-win">+${COINS.trailblazer} 🪙 bonus coins</p>`,
      [{ label: 'Brilliant!', primary: true, run: () => render() }]);
  }
  function levelComplete(n, head = '', coins = 0) {
    const L = levelOf(n), nextL = levelOf(n + 1);
    celebrate();
    modal(`${head || `<h2>🎉 Level ${n} complete!</h2>`}${bandHTML(n)}<div class="gear-pop small-pop">${L.gear.e}</div><p>You have completed <b>${esc(L.name)}</b> and earned the <b>${esc(L.gear.n)}</b> (${esc(L.gear.tag)}).</p>${coins ? `<p class="coin-win">+${coins} 🪙 coins</p>` : ''}${L.badge ? `<div class="milestone">★ BAND MILESTONE UNLOCKED ★<br>${esc(L.badgeText)}</div>` : ''}${nextL ? `<p>The trail to <b>${esc(nextL.name)}</b> is now open.</p>` : '<p>You have climbed the whole mountain. 🏔️</p>'}`,
      [{ label: nextL ? `On to ${nextL.name} →` : 'See my kit bag', primary: true, run: () => go(nextL ? '#stage/' + nextL.stages[0].id : '#kit') }, { label: 'Back to the mountain', run: () => go('#map') }]);
    bindBand($('#modal'));
    setTimeout(() => { const f = $('#modal .band-pic'); if (f) playBand(f); }, 2000);
  }

  /* ================= CONCERT PICTURE + MUSIC (end of each level) ================= */
  const FAM = { 'my-flute': 'flute', 'my-clarinet': 'reed', 'my-sax': 'reed', 'my-trumpet': 'brass', 'my-horn': 'brass', 'my-trombone': 'brass', 'my-tuba': 'brass', 'my-drumkit': 'drums', 'my-tuned': 'mallet', 'my-timpani': 'timp' };
  const bandInst = () => Avatar.BY[S.myInst] ? S.myInst : 'my-trumpet';
  function bandHTML(n) {
    const B = Avatar.BANDS[n];
    return `<figure class="band-pic" data-band="${n}"><div class="band-svg">${Avatar.ensemble(Object.assign({}, S.avatar, { hand: bandInst() }), n, S.bandSeed)}</div>
      <figcaption><b>🎶 Your ${esc(B.name)}</b> · Level ${n}: ${esc(levelOf(n).name)}</figcaption>
      <div class="band-btns"><button class="btn small" data-band-play>▶ Play our music</button><button class="btn small ghost" data-band-save>💾 Save picture</button></div></figure>`;
  }
  let bandTimer = null;
  function playBand(fig) {
    document.querySelectorAll('.band-pic.playing').forEach(f => { f.classList.remove('playing'); f.querySelector('[data-band-play]').textContent = '▶ Play our music'; });
    clearTimeout(bandTimer);
    Sound.unlock();
    const secs = Sound.band(+fig.dataset.band, FAM[bandInst()]);
    if (!Sound.enabled) return;
    fig.style.setProperty('--beat', (60 / Sound.bandBpm(+fig.dataset.band)).toFixed(3) + 's');
    fig.classList.add('playing'); fig.querySelector('[data-band-play]').textContent = '■ Stop';
    bandTimer = setTimeout(() => { fig.classList.remove('playing'); fig.querySelector('[data-band-play]').textContent = '▶ Play our music'; }, secs * 1000);
  }
  function savePicture(fig) {
    const el = fig.querySelector('svg.band').cloneNode(true);
    el.setAttribute('width', 1280); el.setAttribute('height', 720); el.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 1280; c.height = 720;
      c.getContext('2d').drawImage(img, 0, 0, 1280, 720);
      c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `Musical Mountain Climb - ${Avatar.BANDS[fig.dataset.band].name}.png`; document.body.appendChild(a); a.click(); a.remove(); });
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(el));
  }
  function bindBand(root) {
    root.querySelectorAll('.band-pic').forEach(fig => {
      fig.querySelector('[data-band-play]').onclick = () => { if (fig.classList.contains('playing')) { Sound.stop(); clearTimeout(bandTimer); fig.classList.remove('playing'); fig.querySelector('[data-band-play]').textContent = '▶ Play our music'; } else playBand(fig); };
      fig.querySelector('[data-band-save]').onclick = () => savePicture(fig);
    });
  }

  /* ================= MY INSTRUMENT (the first piece of equipment) ================= */
  function instrumentView() {
    const cur = Avatar.BY[S.myInst];
    $('#view').innerHTML = `<div class="card inst-pick"><h2>🎒 Your first piece of equipment: your instrument</h2>
      <p>Every climber needs their instrument. Which one do you play?${cur ? ` You have the <b>${esc(cur.name)}</b> – tap another one to change it.` : ''}</p>
      <div class="items">${Avatar.MINE.map(x => `<button class="item ${S.myInst === x.id ? 'wearing' : ''}" data-inst="${x.id}"><span class="ie">${Avatar.icon(x)}</span><b>${esc(x.name)}</b><small>${S.myInst === x.id ? 'Mine ✓' : 'Free'}</small></button>`).join('')}</div>
      <p class="small muted">It’s free, your climber carries it up the mountain, and you can change it any time in 🧗 My climber.</p></div>`;
    $('#view').querySelectorAll('[data-inst]').forEach(b => b.onclick = () => {
      const x = Avatar.BY[b.dataset.inst], old = Avatar.BY[S.myInst];
      // Fill in the passport's Instrument box, unless the pupil has typed something else there.
      const typed = (S.passport.instrument || '').trim();
      if (!typed || (old && typed === old.name)) S.passport.instrument = x.name;
      S.myInst = x.id; S.avatar.hand = x.id; save();
      Sound.unlock(); celebrate();
      modal(`<div class="inst-pop">${Avatar.svg(S.avatar, { w: 120 })}</div><h2>${esc(x.name)} packed!</h2><p>Your climber has their ${esc(x.name.toLowerCase())}. Time to start the climb at <b>Base Camp</b>.</p>`,
        [{ label: 'Start climbing →', primary: true, run: () => go('#map') }]);
    });
  }

  /* ================= MY CLIMBER (avatar + coin shop) ================= */
  let shopTab = 'look', tryOn = null;
  const itemLocked = x => !!x.need && !S.unlockAll && !levelPassed(x.need);
  const owns = x => !x.price || !!S.owned[x.id];
  // Tapping something you don't own asks to buy it: the coins come off as soon as you press Buy.
  function buyItem(x) {
    const preview = `<div class="buy-preview">${Avatar.svg(Object.assign({}, S.avatar, { [x.slot]: x.id }), { w: 150 })}</div>`;
    const head = `<h2>${x.sw ? '' : x.mine ? '' : esc(x.e || '')} ${esc(x.name)}</h2><p class="price big">🪙 ${x.price} coins</p>`;
    if (itemLocked(x)) {
      modal(`${preview}${head}<p>🔒 Complete <b>Level ${x.need}: ${esc(levelOf(x.need).name)}</b> (the checkpoint and your teacher’s sign-off of your practical test and performance) to unlock this.</p>`, [{ label: 'OK', primary: true }]);
      return;
    }
    if (S.coins < x.price) {
      const short = x.price - S.coins;
      modal(`${preview}${head}<p>You have <b>${S.coins}</b> coin${S.coins === 1 ? '' : 's'} – you need <b>${short}</b> more. Keep climbing to earn them!</p>`, [{ label: 'OK', primary: true }]);
      return;
    }
    modal(`${preview}${head}<p>You have <b>${S.coins}</b> coins. After buying you’ll have <b>${S.coins - x.price}</b>.</p>`,
      [{ label: `Buy for 🪙 ${x.price}`, primary: true, run: () => {
        if (owns(x) || itemLocked(x) || S.coins < x.price) return;
        const before = S.avatar[x.slot];
        S.coins -= x.price; S.owned[x.id] = true; S.avatar[x.slot] = x.id; tryOn = null;
        save(); showCoins(true); climberView(); celebrate();
        // show the climber wearing it, and let the pupil choose to wear it now or later
        modal(`<div class="buy-preview">${Avatar.svg(S.avatar, { w: 190 })}</div><h2>🎉 It’s yours!</h2><p>Here’s your climber wearing the <b>${esc(x.name)}</b>. You have <b>${S.coins}</b> coin${S.coins === 1 ? '' : 's'} left.</p>`,
          [{ label: 'Wear it', primary: true, run: () => climberView() },
           { label: 'Not now – keep it in my wardrobe', run: () => { S.avatar[x.slot] = before === x.id ? null : before; save(); climberView(); } }]);
      } }, { label: 'No thanks' }]);
  }
  function rides() {
    const won = LEVELS.filter(L => S.bonus[L.id]);
    if (!won.length) return `<div class="rides"><h3>🎁 My rides</h3><p class="small muted">Do <b>everything</b> on a level to win a special ride for your climber – one for each level of the mountain.</p></div>`;
    const k = won.some(L => L.id === rideShow) ? rideShow : won[won.length - 1].id;
    return `<div class="rides"><h3>🎁 My rides</h3><div class="ride-box">${rideScene(k, 320)}</div>
      <div class="chips">${LEVELS.map(L => S.bonus[L.id] ? `<button class="chip ${L.id === k ? 'on' : ''}" data-ride="${L.id}">${esc(PRIZES[L.id].name)}</button>` : `<span class="chip locked" title="Do everything on ${esc(L.name)} to win it">🔒 ???</span>`).join('')}</div></div>`;
  }
  let rideShow = null;
  function climberView() {
    const it = tryOn && Avatar.BY[tryOn];
    const shown = it ? Object.assign({}, S.avatar, { [it.slot]: it.id }) : S.avatar;
    const tabs = [{ id: 'look', n: 'My look', e: '🙂' }].concat(Avatar.SLOTS);
    let box = '<p class="small muted">Tap anything in the shop to see it on your climber and buy it with your coins. Tap things you own to wear them or take them off.</p>';
    if (it) {
      const short = it.price - S.coins;
      box = `<div class="buybox"><div><b>${esc(it.name)}</b> <span class="price">🪙 ${it.price}</span></div>
        ${itemLocked(it) ? `<p class="small">🔒 Complete <b>Level ${it.need}: ${esc(levelOf(it.need).name)}</b> (the checkpoint and your teacher’s sign-off of your practical test and performance) to unlock this.</p>`
        : short > 0 ? `<p class="small">You need <b>${short}</b> more coin${short === 1 ? '' : 's'}. Keep climbing!</p>`
        : `<p class="small">You’ll have ${S.coins - it.price} coin${S.coins - it.price === 1 ? '' : 's'} left.</p><button class="btn primary" id="buy">Buy and wear it</button>`}
        <button class="btn ghost small" id="untry">Take it off</button></div>`;
    }
    let grid;
    if (shopTab === 'look') {
      const sw = (key, cols, label) => `<div class="swatches">${cols.map((c, i) => `<button class="swatch ${S.avatar[key] === i ? 'on' : ''}" style="background:${c}" data-look="${key}" data-v="${i}" aria-label="${label} ${i + 1}"></button>`).join('')}</div>`;
      grid = `<h3>Skin</h3>${sw('skin', Avatar.SKIN, 'Skin tone')}
        <h3>Hair</h3><div class="chips">${Avatar.HAIR.map(h => `<button class="chip ${S.avatar.hair === h.id ? 'on' : ''}" data-look="hair" data-v="${h.id}">${h.n}</button>`).join('')}</div>
        <h3>Hair colour</h3>${sw('hairCol', Avatar.HAIR_COL, 'Hair colour')}
        <p class="small muted">Changing your look is always free.</p>`;
    } else {
      const slot = Avatar.SLOTS.find(x => x.id === shopTab);
      const list = Avatar.ITEMS.filter(x => x.slot === slot.id && !x.gear && (!x.mine || x.id === S.myInst) && !(x.dup && x.dup === S.myInst)).sort((a, b) => !!b.mine - !!a.mine);
      const instNote = slot.id === 'hand' ? `<p class="small">🎒 ${Avatar.BY[S.myInst] ? `Your own instrument is free. <a href="#instrument">Change my instrument</a>` : `<a href="#instrument">Choose your own instrument</a> – it’s free!`}</p>` : '';
      grid = `${instNote}<div class="items">${slot.opt ? `<button class="item ${!S.avatar[slot.id] ? 'wearing' : ''}" data-none="${slot.id}"><span class="ie">🚫</span><b>None</b><small>${!S.avatar[slot.id] ? 'Wearing ✓' : 'Take off'}</small></button>` : ''}
        ${list.map(x => {
          const wearing = S.avatar[x.slot] === x.id, own = owns(x), lock = !own && itemLocked(x);
          return `<button class="item ${wearing ? 'wearing' : ''} ${own ? 'owned' : ''} ${lock ? 'locked' : ''} ${tryOn === x.id ? 'trying' : ''}" data-item="${x.id}">
            <span class="ie">${x.sw ? `<i class="sw" style="background:${x.sw}"></i>` : x.mine ? Avatar.icon(x, 40) : x.e}</span><b>${esc(x.name)}</b>
            <small>${x.mine && !wearing ? 'My instrument' : wearing ? 'Wearing ✓' : own ? 'Yours – tap to wear' : lock ? `🔒 Level ${x.need}` : `🪙 ${x.price}`}</small></button>`;
        }).join('')}</div>`;
    }
    $('#view').innerHTML = `<div class="shop-layout">
      <section class="card shop-preview">
        <div class="av-big ${it ? 'trying' : ''}">${Avatar.svg(shown)}</div>
        <div class="shop-info"><h2>🧗 My climber</h2>
          <div class="coin-bal">🪙 <b>${S.coins}</b> coin${S.coins === 1 ? '' : 's'}</div>
          ${box}</div>
        ${rides()}
      </section>
      <section>
        <div class="card"><div class="tabs" role="tablist">${tabs.map(t => `<button class="tab ${shopTab === t.id ? 'on' : ''}" data-tab="${t.id}" role="tab" aria-selected="${shopTab === t.id}">${t.e} <span>${t.n}</span></button>`).join('')}</div>${grid}</div>
        <div class="card how"><h3>🪙 How to earn coins</h3><ul class="small">
          <li>Right answer on your own: <b>${COINS.own}</b> · with help or on a second try: <b>${COINS.help}</b></li>
          <li>Extra practice at a camp you’ve already mastered: <b>${COINS.mastered}</b> for each right answer</li>
          <li>Master a camp: <b>${COINS.camp}</b> bonus · Pass a checkpoint: <b>${COINS.check}</b> (<b>${COINS.recheck}</b> for passing it again)</li>
          <li>🌲 Side trails: <b>double coins</b> for right answers, <b>${COINS.trailCamp}</b> for mastering a side-trail camp, <b>50</b> for Draw a clef, Listening corner or Call and response, <b>75</b> for a Composer’s Camp piece</li>
          <li>⏱️ Finish a 20-minute practice with the timer: <b>15</b> (once a day) · 🗓️ Practise on <b>5 days</b> in a week, signed off by a parent: <b>${COINS.fiveDays}</b> bonus</li>
          <li>🏅 Do <b>everything</b> on a level (every camp, checkpoint, teacher sign-off and every side trail): <b>${COINS.trailblazer}</b> Trailblazer bonus <b>and a special ride</b> for your climber 🎁</li>
          <li>🔒 Some items unlock when you reach a new level of the mountain.</li></ul></div>
      </section></div>`;
    const v = $('#view');
    v.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { shopTab = b.dataset.tab; tryOn = null; climberView(); });
    v.querySelectorAll('[data-ride]').forEach(b => b.onclick = () => { rideShow = b.dataset.ride; climberView(); });
    v.querySelectorAll('[data-look]').forEach(b => b.onclick = () => { const k = b.dataset.look; S.avatar[k] = k === 'hair' ? b.dataset.v : +b.dataset.v; save(); climberView(); });
    v.querySelectorAll('[data-none]').forEach(b => b.onclick = () => { S.avatar[b.dataset.none] = null; tryOn = null; save(); climberView(); });
    v.querySelectorAll('[data-item]').forEach(b => b.onclick = () => {
      const x = Avatar.BY[b.dataset.item];
      if (owns(x)) {
        const slot = Avatar.SLOTS.find(t => t.id === x.slot);
        S.avatar[x.slot] = S.avatar[x.slot] === x.id && slot.opt ? null : x.id;
        tryOn = null; save();
        climberView();
      } else buyItem(x);
    });
    const buy = $('#buy'); if (buy) buy.onclick = () => {
      const x = Avatar.BY[tryOn];
      if (!x || itemLocked(x) || S.coins < x.price) return;
      S.coins -= x.price; S.owned[x.id] = true; S.avatar[x.slot] = x.id; tryOn = null;
      save(); showCoins(); climberView(); celebrate();
    };
    const un = $('#untry'); if (un) un.onclick = () => { tryOn = null; climberView(); };
  }

  /* ================= KIT BAG ================= */
  function kitView() {
    $('#view').innerHTML = `<div class="card kit-dress"><div class="kd-pic" id="kd-pic">${Avatar.svg(S.avatar, { w: 130 })}</div>
        <div><h2>🎒 My kit bag</h2><p class="muted">Every camp you master adds a piece of gear. Every checkpoint adds a level item and band milestones.</p>
        <p><b>👕 Tap any gear you’ve earned to put it on your climber – tap again to take it off.</b></p>
        <button class="btn ghost small" id="kd-off">Take all my gear off</button></div></div>
      <div class="card kit-level" style="--lc:var(--navy)"><h3>First piece of equipment</h3><div class="kit-grid">
        ${Avatar.BY[S.myInst] ? `<a class="kit big got" href="#instrument"><span>${Avatar.icon(Avatar.BY[S.myInst], 56)}</span><b>${esc(Avatar.BY[S.myInst].name)}</b><small>My instrument · tap to change</small></a>`
          : `<a class="kit big" href="#instrument" style="filter:none;opacity:1"><span>🎒</span><b>My instrument</b><small>Tap to choose yours</small></a>`}
        <a class="kit ${Trails.trailDone('pack') ? 'got' : ''}" href="#trail/pack"><span>${Trails.trailDone('pack') ? '🧳' : '❔'}</span><b>${Trails.trailDone('pack') ? 'Packed &amp; ready' : '???'}</b><small>Pack for the concert</small></a></div></div>
      ${LEVELS.map(L => `<div class="card kit-level" style="--lc:${L.colour}"><h3>Level ${L.n}: ${L.name}</h3>
        <div class="kit-grid">${L.stages.map(s => `<div class="kit ${mastered(s.id) ? 'got' : ''}" ${wearAttr(s.gear, mastered(s.id))}><span>${mastered(s.id) ? s.gear.e : '❔'}</span><b>${mastered(s.id) ? esc(s.gear.n) : '???'}</b><small>${esc(s.title)}${mastered(s.id) && S.stages[s.id].date ? ' · ' + S.stages[s.id].date : ''}</small></div>`).join('')}
        <div class="kit big ${levelPassed(L.n) ? 'got' : ''}" ${wearAttr(L.gear, levelPassed(L.n))}><span>${levelPassed(L.n) ? L.gear.e : '❔'}</span><b>${levelPassed(L.n) ? esc(L.gear.n) : '???'}</b><small>${esc(L.gear.tag)} – checkpoint</small></div>
        ${L.badge ? `<div class="kit big badge ${levelPassed(L.n) ? 'got' : ''}"><span>${levelPassed(L.n) ? L.badge.split(' ')[0] : '❔'}</span><b>${levelPassed(L.n) ? esc(L.badge.split(' ').slice(1).join(' ')) : 'Band milestone'}</b><small>${esc(L.badgeText)}</small></div>` : ''}
        </div>
        <div class="kit-grid side-kit"><div class="kit prize ${S.bonus[L.id] ? 'got' : ''}"><span>${S.bonus[L.id] ? prizePic(L.id, 72) : '🎁'}</span><b>${S.bonus[L.id] ? esc(PRIZES[L.id].name) : 'Mystery prize'}</b><small>${S.bonus[L.id] ? 'Trailblazer prize · ' + S.bonus[L.id] : 'Do everything on this level to win it'}</small></div>${Trails.list(L.n).map(t => `<div class="kit ${t.done ? 'got' : ''}" ${wearAttr(t.gear, t.done)}><span>${t.done ? t.gear.e : '❔'}</span><b>${t.done ? esc(t.gear.n) : '???'}</b><small>Side trail: ${esc(t.title)}${t.done && t.date ? ' · ' + t.date : ''}</small></div>`).join('')}</div>
        ${levelPassed(L.n) ? bandHTML(L.n) : `<div class="band-lock" data-band-lv="${L.n}"><div class="bl-pic"><span>🔒</span><b>???</b></div><p class="small muted band-locked">Complete the level (checkpoint + teacher sign-off of your practical test and performance) to unlock your <b>${esc(Avatar.BANDS[L.n].name)}</b> concert picture and music.</p>${TEACHER ? '<button class="btn ghost small" data-band-peek>👁 Teacher preview</button>' : ''}</div>`}</div>`).join('')}`;
    bindBand($('#view'));
    // the concert picture stays blank until it is earned, like the gear; teachers can peek
    document.querySelectorAll('[data-band-peek]').forEach(b => b.onclick = () => { const box = b.closest('.band-lock'); box.outerHTML = `<div class="band-peek" data-band-lv="${box.dataset.bandLv}">${bandHTML(+box.dataset.bandLv)}</div>`; bindBand(document.querySelector(`.band-peek[data-band-lv="${box.dataset.bandLv}"]`)); });
    bindWear();
  }
  // ---- wearing earned gear ----
  function wearAttr(gear, got) {
    const it = (got || TEACHER) && Avatar.gearItem(gear.n, gear.e);
    return it ? `data-wear="${it.id}" role="button" tabindex="0" title="Tap to wear or take off"` : '';
  }
  function bindWear() {
    const refresh = () => {
      document.querySelectorAll('[data-wear]').forEach(el => {
        const it = Avatar.BY[el.dataset.wear], on = S.avatar[it.slot] === it.id;
        el.classList.toggle('wearing', on);
        let tag = el.querySelector('.wear-tag'); if (!tag) { tag = document.createElement('em'); tag.className = 'wear-tag'; el.appendChild(tag); }
        tag.textContent = on ? '✅ Wearing' : '👕 Tap to wear';
      });
      $('#kd-pic').innerHTML = Avatar.svg(S.avatar, { w: 130 });
    };
    const toggle = el => {
      const it = Avatar.BY[el.dataset.wear], on = S.avatar[it.slot] === it.id;
      if (it.slot === 'top') {   // a jacket swaps with the one you had on
        if (on) S.avatar.top = S.avatar.topBefore && Avatar.BY[S.avatar.topBefore] ? S.avatar.topBefore : 'top-red';
        else { if (!(Avatar.BY[S.avatar.top] || {}).gear) S.avatar.topBefore = S.avatar.top; S.avatar.top = it.id; }
      } else S.avatar[it.slot] = on ? null : it.id;
      save(); refresh();
    };
    document.querySelectorAll('[data-wear]').forEach(el => { el.onclick = () => toggle(el); el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(el); } }; });
    $('#kd-off').onclick = () => {
      Object.keys(S.avatar).forEach(k => { const it = Avatar.BY[S.avatar[k]]; if (it && it.gear) S.avatar[k] = k === 'top' ? (S.avatar.topBefore && Avatar.BY[S.avatar.topBefore] ? S.avatar.topBefore : 'top-red') : null; });
      save(); refresh();
    };
    refresh();
  }

  /* ================= LOGBOOK ================= */
  function weekKey(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); const day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day); return x.toISOString().slice(0, 10); }
  function logView() {
    const wk = weekKey(new Date());
    const P = S.practice[wk] || (S.practice[wk] = { days: [0, 0, 0, 0, 0, 0, 0], focus: '' });
    const past = Object.keys(S.practice).filter(k => k !== wk).sort().reverse().slice(0, 8);
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    $('#view').innerHTML = `
      <div class="card log-actions"><button class="btn primary" data-go="#practice">⏱️ Practice timer (5-5-10)</button><button class="btn" id="print-log">🖨️ Print my logbook</button><a class="btn ghost" href="#log-perf">🎤 Performance diary</a><a class="btn ghost" href="#log-care">🧽 Instrument care</a></div>
      <div class="card passport"><h2>🪪 Climber’s passport</h2>
        <label>Climber’s name <input id="pp-name" value="${esc(S.passport.name)}" autocomplete="off" placeholder="First name"></label>
        <label>Instrument <input id="pp-inst" value="${esc(S.passport.instrument)}" placeholder="e.g. trumpet, clarinet"></label>
        <label>School / band <input id="pp-school" value="${esc(S.passport.school)}" placeholder="Your school or band"></label>
        <p class="small muted">Saved on this device only – your name is never sent online${session ? ', even when you are signed in with a climber code' : ''}.</p></div>
      <div class="card"><h2>🏋️ Daily training: the “5-5-10 rule”</h2>
        <p>20 minutes, 4–5 days a week: <b>1. Warm-up (5 mins)</b> long tones, breathing, lip slurs or finger patterns · <b>2. Skill builder (5 mins)</b> scales, tricky rhythms, tonguing · <b>3. Music &amp; fun (10 mins)</b> your pieces, band parts or tunes by ear.</p>
        <button class="btn primary" data-go="#practice">⏱️ Start a 20-minute practice with the timer</button>
        <h3>This week (from ${wk})</h3>
        <div class="days">${days.map((d, i) => `<button class="day ${P.days[i] ? 'on' : ''}" data-day="${i}">${d}<span>${P.days[i] ? '✓' : ''}</span></button>`).join('')}</div>
        <p class="small">${P.days.filter(Boolean).length} of 7 days ticked ${P.days.filter(Boolean).length >= 4 ? '– great training! 💪' : '– aim for 4 or 5.'} ${P.bonus5 ? `<b class="five-got">🗓️ +${COINS.fiveDays} 🪙 five-day bonus earned!</b>` : `<span class="five-tip">🗓️ Practise on <b>5 days</b> this week and have a <b>parent sign them off</b> for a <b>${COINS.fiveDays}-coin bonus</b>.</span>`}</p>
        ${parentBox(wk, P)}
        <label>Focus piece / skill this week <input id="focus" value="${esc(P.focus)}" placeholder="e.g. G major scale, Band piece bars 9–16"></label>
        <div class="tip-row"><label>My teacher’s top tip this week <input id="tip" value="${esc(P.tip || '')}" maxlength="140" placeholder="e.g. Breathe before the long note in bar 6"></label><label class="short">Teacher initials <input id="tipby" value="${esc(P.tipBy || '')}" maxlength="6"></label></div>
        ${past.length ? `<h3>Earlier weeks</h3><table class="past"><tr><th>Week of</th><th>Days</th>${session ? '<th>Parent</th>' : ''}<th>Focus</th><th>Teacher’s tip</th></tr>${past.map(k => `<tr><td>${k}</td><td>${(S.practice[k].days || []).filter(Boolean).length}</td>${session ? `<td>${signedText(k, true)}</td>` : ''}<td>${esc(S.practice[k].focus || '')}</td><td>${esc(S.practice[k].tip || '')}${S.practice[k].tipBy ? ' – ' + esc(S.practice[k].tipBy) : ''}</td></tr>`).join('')}</table>` : ''}
      </div>
      <div class="card practical"><h2>✅ On my instrument (from the logbook)</h2><p class="muted small">These are done with your instrument and your teacher, so tick them off here when your teacher agrees. When you pass a level, your teacher can stamp it.</p>
        ${LEVELS.map(L => `<h3 style="color:${L.colour}">Level ${L.n}: ${L.name}</h3><div class="checklist">${Content.CHECKLIST[L.id].map((t, i) => { const k = L.id + '-' + i; return `<label class="chk"><input type="checkbox" data-chk="${k}" ${S.checklist[k] ? 'checked' : ''}> ${esc(t)}</label>`; }).join('')}</div>${Trails.stampHTML(L.id)}`).join('')}
      </div>
      <div id="log-perf">${Trails.perfCard()}</div>
      <div id="log-care">${Trails.careCard()}</div>`;
    const bindInput = (id, fn) => $(id).addEventListener('input', e => { fn(e.target.value); save(); });
    bindInput('#pp-name', v => S.passport.name = v.slice(0, 40));
    bindInput('#pp-inst', v => S.passport.instrument = v.slice(0, 40));
    bindInput('#pp-school', v => S.passport.school = v.slice(0, 60));
    bindInput('#focus', v => P.focus = v.slice(0, 120));
    bindInput('#tip', v => P.tip = v.slice(0, 140));
    bindInput('#tipby', v => P.tipBy = v.slice(0, 6));
    bindGo();
    $('#print-log').onclick = () => Trails.printLogbook();
    document.querySelectorAll('.log-actions a[href^="#log-"]').forEach(a => a.onclick = e => { e.preventDefault(); const el = document.getElementById(a.getAttribute('href').slice(1)); if (el) el.scrollIntoView({ behavior: 'smooth' }); });
    Trails.bindStamps(logView); Trails.bindPerf(logView); Trails.bindCare();
    document.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { P.days[+b.dataset.day] = P.days[+b.dataset.day] ? 0 : 1; save(); logView(); });
    checkFiveDays(P, wk);
    const ps = $('#parent-sign'); if (ps) ps.onclick = () => parentSign(wk, P);
    document.querySelectorAll('[data-chk]').forEach(c => c.onchange = () => { S.checklist[c.dataset.chk] = c.checked; save(); });
    save();
  }

  /* ---------- parent sign-off (needs a climber code and a parent PIN from the teacher) ---------- */
  const fmtDay = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  function signedText(wk, short) {
    const g = session && session.signed && session.signed[wk];
    if (!g) return short ? '–' : '';
    return short ? `✅ ${g.days} day${g.days === 1 ? '' : 's'}` : `✅ <b>Signed by a parent</b> on ${fmtDay(g.at)} – ${g.days} day${g.days === 1 ? '' : 's'} of practice.`;
  }
  function parentBox(wk, P) {
    if (TEACHER || !Cloud.ready) return '';
    if (!session) return `<div class="parent-box"><b>👪 Parent sign-off</b><p class="small">When you sign in with the climber code from your teacher, a parent can sign off your practice here.</p></div>`;
    const n = P.days.filter(Boolean).length, g = session.signed && session.signed[wk];
    if (!session.parent) return `<div class="parent-box"><b>👪 Parent sign-off</b><p class="small">Ask your teacher for a <b>parent PIN</b> so a parent can sign off your practice.</p></div>`;
    if (g && g.days >= n) return `<div class="parent-box signed">${signedText(wk)}</div>`;
    return `<div class="parent-box"><b>👪 Parent sign-off</b>
      ${g ? `<p class="small">${signedText(wk)} You’ve ticked <b>${n}</b> days since – ask a parent to sign again.</p>` : `<p class="small">When you’ve practised, ask a parent to check the days above and sign them off with the <b>parent PIN</b> from your teacher.</p>`}
      <button class="btn" id="parent-sign" ${n ? '' : 'disabled'}>👪 Parent: sign off ${n} day${n === 1 ? '' : 's'} of practice</button></div>`;
  }
  function parentSign(wk, P) {
    const n = P.days.filter(Boolean).length;
    modal(`<h2>👪 Parent sign-off</h2>
      <p>I confirm my child practised on the <b>${n} day${n === 1 ? '' : 's'}</b> ticked for the week starting <b>${fmtDay(wk + 'T12:00:00')}</b>.</p>
      <label>Parent PIN <input id="pp-pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" aria-describedby="pp-err"></label>
      <p class="bad" id="pp-err" aria-live="polite"></p>
      <p class="small muted">The parent PIN is on the slip from the teacher. It’s different from the climber’s PIN – please keep it to yourself.</p>`, [
      { label: '✅ Sign off', primary: true, keep: true, run: async () => {
        const pin = ($('#pp-pin').value || '').trim(), err = $('#pp-err');
        if (!/^\d{4,8}$/.test(pin)) { err.textContent = 'Type the parent PIN (4 to 8 numbers).'; return false; }
        err.textContent = 'Signing…';
        try {
          await pushNow();        // make sure the teacher sees the same days the parent is signing
          const r = await Cloud.rpc('mmc_parent_sign', { p_code: session.code, p_parent_pin: pin, p_week: wk, p_days: n });
          if (!r || !r.ok) { err.textContent = (r && r.error) || 'That didn’t work – try again.'; return false; }
          const had = P.bonus5; keepSigned({ signed: r.signed, parent: true }); closeModal(); logView(); if (had || !P.bonus5) celebrate();
        } catch (e) { err.textContent = e.message; return false; }
      } },
      { label: 'Cancel' }]);
    setTimeout(() => { const i = $('#pp-pin'); if (i) i.focus(); }, 50);
  }

  /* ================= SETTINGS ================= */

  /* ---------------- welcome page (first visit, and "About this app") ---------------- */
  const PUPIL_URL = 'https://rachelplant01.github.io/musical-mountain-climb/';
  const QR_SVG = (w) => `<svg viewBox="-2 -2 37 37" width="${w}" height="${w}" role="img" aria-label="QR code for the app"><rect x="-2" y="-2" width="37" height="37" fill="#fff"/><path d="M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM9 0h1v1h-1zM10 0h1v1h-1zM16 0h1v1h-1zM17 0h1v1h-1zM18 0h1v1h-1zM19 0h1v1h-1zM21 0h1v1h-1zM23 0h1v1h-1zM26 0h1v1h-1zM27 0h1v1h-1zM28 0h1v1h-1zM29 0h1v1h-1zM30 0h1v1h-1zM31 0h1v1h-1zM32 0h1v1h-1zM0 1h1v1h-1zM6 1h1v1h-1zM9 1h1v1h-1zM10 1h1v1h-1zM12 1h1v1h-1zM15 1h1v1h-1zM20 1h1v1h-1zM21 1h1v1h-1zM22 1h1v1h-1zM26 1h1v1h-1zM32 1h1v1h-1zM0 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM8 2h1v1h-1zM11 2h1v1h-1zM12 2h1v1h-1zM14 2h1v1h-1zM16 2h1v1h-1zM21 2h1v1h-1zM26 2h1v1h-1zM28 2h1v1h-1zM29 2h1v1h-1zM30 2h1v1h-1zM32 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM10 3h1v1h-1zM11 3h1v1h-1zM17 3h1v1h-1zM22 3h1v1h-1zM26 3h1v1h-1zM28 3h1v1h-1zM29 3h1v1h-1zM30 3h1v1h-1zM32 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM11 4h1v1h-1zM12 4h1v1h-1zM13 4h1v1h-1zM14 4h1v1h-1zM15 4h1v1h-1zM16 4h1v1h-1zM17 4h1v1h-1zM18 4h1v1h-1zM19 4h1v1h-1zM20 4h1v1h-1zM23 4h1v1h-1zM26 4h1v1h-1zM28 4h1v1h-1zM29 4h1v1h-1zM30 4h1v1h-1zM32 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM9 5h1v1h-1zM10 5h1v1h-1zM11 5h1v1h-1zM12 5h1v1h-1zM17 5h1v1h-1zM20 5h1v1h-1zM21 5h1v1h-1zM22 5h1v1h-1zM24 5h1v1h-1zM26 5h1v1h-1zM32 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h1v1h-1zM24 6h1v1h-1zM26 6h1v1h-1zM27 6h1v1h-1zM28 6h1v1h-1zM29 6h1v1h-1zM30 6h1v1h-1zM31 6h1v1h-1zM32 6h1v1h-1zM8 7h1v1h-1zM11 7h1v1h-1zM12 7h1v1h-1zM14 7h1v1h-1zM16 7h1v1h-1zM18 7h1v1h-1zM21 7h1v1h-1zM23 7h1v1h-1zM0 8h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM4 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1zM9 8h1v1h-1zM10 8h1v1h-1zM13 8h1v1h-1zM14 8h1v1h-1zM17 8h1v1h-1zM19 8h1v1h-1zM20 8h1v1h-1zM22 8h1v1h-1zM23 8h1v1h-1zM24 8h1v1h-1zM26 8h1v1h-1zM27 8h1v1h-1zM28 8h1v1h-1zM29 8h1v1h-1zM30 8h1v1h-1zM0 9h1v1h-1zM1 9h1v1h-1zM3 9h1v1h-1zM4 9h1v1h-1zM7 9h1v1h-1zM9 9h1v1h-1zM11 9h1v1h-1zM13 9h1v1h-1zM18 9h1v1h-1zM19 9h1v1h-1zM21 9h1v1h-1zM22 9h1v1h-1zM23 9h1v1h-1zM26 9h1v1h-1zM27 9h1v1h-1zM29 9h1v1h-1zM30 9h1v1h-1zM31 9h1v1h-1zM32 9h1v1h-1zM0 10h1v1h-1zM2 10h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM12 10h1v1h-1zM13 10h1v1h-1zM14 10h1v1h-1zM15 10h1v1h-1zM17 10h1v1h-1zM18 10h1v1h-1zM21 10h1v1h-1zM24 10h1v1h-1zM25 10h1v1h-1zM26 10h1v1h-1zM28 10h1v1h-1zM30 10h1v1h-1zM31 10h1v1h-1zM1 11h1v1h-1zM2 11h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM7 11h1v1h-1zM9 11h1v1h-1zM12 11h1v1h-1zM13 11h1v1h-1zM18 11h1v1h-1zM21 11h1v1h-1zM22 11h1v1h-1zM24 11h1v1h-1zM28 11h1v1h-1zM29 11h1v1h-1zM30 11h1v1h-1zM31 11h1v1h-1zM0 12h1v1h-1zM1 12h1v1h-1zM4 12h1v1h-1zM5 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM11 12h1v1h-1zM14 12h1v1h-1zM15 12h1v1h-1zM16 12h1v1h-1zM17 12h1v1h-1zM18 12h1v1h-1zM22 12h1v1h-1zM23 12h1v1h-1zM24 12h1v1h-1zM27 12h1v1h-1zM28 12h1v1h-1zM29 12h1v1h-1zM31 12h1v1h-1zM32 12h1v1h-1zM3 13h1v1h-1zM8 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM15 13h1v1h-1zM18 13h1v1h-1zM19 13h1v1h-1zM20 13h1v1h-1zM21 13h1v1h-1zM23 13h1v1h-1zM26 13h1v1h-1zM29 13h1v1h-1zM30 13h1v1h-1zM31 13h1v1h-1zM32 13h1v1h-1zM2 14h1v1h-1zM3 14h1v1h-1zM4 14h1v1h-1zM6 14h1v1h-1zM7 14h1v1h-1zM8 14h1v1h-1zM10 14h1v1h-1zM11 14h1v1h-1zM15 14h1v1h-1zM16 14h1v1h-1zM17 14h1v1h-1zM21 14h1v1h-1zM25 14h1v1h-1zM26 14h1v1h-1zM29 14h1v1h-1zM30 14h1v1h-1zM31 14h1v1h-1zM0 15h1v1h-1zM1 15h1v1h-1zM2 15h1v1h-1zM4 15h1v1h-1zM9 15h1v1h-1zM12 15h1v1h-1zM15 15h1v1h-1zM20 15h1v1h-1zM21 15h1v1h-1zM25 15h1v1h-1zM26 15h1v1h-1zM27 15h1v1h-1zM29 15h1v1h-1zM30 15h1v1h-1zM0 16h1v1h-1zM3 16h1v1h-1zM4 16h1v1h-1zM5 16h1v1h-1zM6 16h1v1h-1zM9 16h1v1h-1zM10 16h1v1h-1zM12 16h1v1h-1zM15 16h1v1h-1zM17 16h1v1h-1zM19 16h1v1h-1zM20 16h1v1h-1zM22 16h1v1h-1zM24 16h1v1h-1zM25 16h1v1h-1zM27 16h1v1h-1zM28 16h1v1h-1zM29 16h1v1h-1zM32 16h1v1h-1zM1 17h1v1h-1zM4 17h1v1h-1zM5 17h1v1h-1zM7 17h1v1h-1zM11 17h1v1h-1zM16 17h1v1h-1zM17 17h1v1h-1zM18 17h1v1h-1zM19 17h1v1h-1zM23 17h1v1h-1zM25 17h1v1h-1zM26 17h1v1h-1zM27 17h1v1h-1zM29 17h1v1h-1zM30 17h1v1h-1zM32 17h1v1h-1zM2 18h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM11 18h1v1h-1zM13 18h1v1h-1zM15 18h1v1h-1zM16 18h1v1h-1zM17 18h1v1h-1zM21 18h1v1h-1zM25 18h1v1h-1zM26 18h1v1h-1zM27 18h1v1h-1zM28 18h1v1h-1zM30 18h1v1h-1zM31 18h1v1h-1zM0 19h1v1h-1zM1 19h1v1h-1zM2 19h1v1h-1zM5 19h1v1h-1zM7 19h1v1h-1zM8 19h1v1h-1zM9 19h1v1h-1zM11 19h1v1h-1zM13 19h1v1h-1zM14 19h1v1h-1zM15 19h1v1h-1zM16 19h1v1h-1zM20 19h1v1h-1zM21 19h1v1h-1zM22 19h1v1h-1zM23 19h1v1h-1zM24 19h1v1h-1zM25 19h1v1h-1zM27 19h1v1h-1zM28 19h1v1h-1zM29 19h1v1h-1zM30 19h1v1h-1zM31 19h1v1h-1zM32 19h1v1h-1zM0 20h1v1h-1zM1 20h1v1h-1zM2 20h1v1h-1zM6 20h1v1h-1zM7 20h1v1h-1zM8 20h1v1h-1zM12 20h1v1h-1zM13 20h1v1h-1zM15 20h1v1h-1zM18 20h1v1h-1zM22 20h1v1h-1zM25 20h1v1h-1zM27 20h1v1h-1zM28 20h1v1h-1zM29 20h1v1h-1zM31 20h1v1h-1zM32 20h1v1h-1zM0 21h1v1h-1zM1 21h1v1h-1zM3 21h1v1h-1zM8 21h1v1h-1zM10 21h1v1h-1zM15 21h1v1h-1zM16 21h1v1h-1zM17 21h1v1h-1zM18 21h1v1h-1zM19 21h1v1h-1zM20 21h1v1h-1zM23 21h1v1h-1zM26 21h1v1h-1zM30 21h1v1h-1zM32 21h1v1h-1zM0 22h1v1h-1zM2 22h1v1h-1zM3 22h1v1h-1zM4 22h1v1h-1zM5 22h1v1h-1zM6 22h1v1h-1zM11 22h1v1h-1zM18 22h1v1h-1zM20 22h1v1h-1zM21 22h1v1h-1zM22 22h1v1h-1zM28 22h1v1h-1zM29 22h1v1h-1zM31 22h1v1h-1zM0 23h1v1h-1zM5 23h1v1h-1zM7 23h1v1h-1zM10 23h1v1h-1zM12 23h1v1h-1zM14 23h1v1h-1zM16 23h1v1h-1zM19 23h1v1h-1zM21 23h1v1h-1zM23 23h1v1h-1zM26 23h1v1h-1zM27 23h1v1h-1zM29 23h1v1h-1zM30 23h1v1h-1zM31 23h1v1h-1zM32 23h1v1h-1zM0 24h1v1h-1zM6 24h1v1h-1zM9 24h1v1h-1zM13 24h1v1h-1zM14 24h1v1h-1zM16 24h1v1h-1zM17 24h1v1h-1zM20 24h1v1h-1zM22 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1zM25 24h1v1h-1zM26 24h1v1h-1zM27 24h1v1h-1zM28 24h1v1h-1zM31 24h1v1h-1zM8 25h1v1h-1zM10 25h1v1h-1zM13 25h1v1h-1zM16 25h1v1h-1zM17 25h1v1h-1zM19 25h1v1h-1zM20 25h1v1h-1zM24 25h1v1h-1zM28 25h1v1h-1zM30 25h1v1h-1zM32 25h1v1h-1zM0 26h1v1h-1zM1 26h1v1h-1zM2 26h1v1h-1zM3 26h1v1h-1zM4 26h1v1h-1zM5 26h1v1h-1zM6 26h1v1h-1zM10 26h1v1h-1zM14 26h1v1h-1zM15 26h1v1h-1zM17 26h1v1h-1zM22 26h1v1h-1zM23 26h1v1h-1zM24 26h1v1h-1zM26 26h1v1h-1zM28 26h1v1h-1zM30 26h1v1h-1zM0 27h1v1h-1zM6 27h1v1h-1zM8 27h1v1h-1zM10 27h1v1h-1zM13 27h1v1h-1zM14 27h1v1h-1zM15 27h1v1h-1zM17 27h1v1h-1zM18 27h1v1h-1zM19 27h1v1h-1zM20 27h1v1h-1zM21 27h1v1h-1zM23 27h1v1h-1zM24 27h1v1h-1zM28 27h1v1h-1zM29 27h1v1h-1zM30 27h1v1h-1zM31 27h1v1h-1zM32 27h1v1h-1zM0 28h1v1h-1zM2 28h1v1h-1zM3 28h1v1h-1zM4 28h1v1h-1zM6 28h1v1h-1zM8 28h1v1h-1zM9 28h1v1h-1zM12 28h1v1h-1zM16 28h1v1h-1zM19 28h1v1h-1zM24 28h1v1h-1zM25 28h1v1h-1zM26 28h1v1h-1zM27 28h1v1h-1zM28 28h1v1h-1zM29 28h1v1h-1zM31 28h1v1h-1zM32 28h1v1h-1zM0 29h1v1h-1zM2 29h1v1h-1zM3 29h1v1h-1zM4 29h1v1h-1zM6 29h1v1h-1zM8 29h1v1h-1zM10 29h1v1h-1zM11 29h1v1h-1zM12 29h1v1h-1zM14 29h1v1h-1zM15 29h1v1h-1zM18 29h1v1h-1zM19 29h1v1h-1zM20 29h1v1h-1zM21 29h1v1h-1zM23 29h1v1h-1zM24 29h1v1h-1zM25 29h1v1h-1zM28 29h1v1h-1zM31 29h1v1h-1zM32 29h1v1h-1zM0 30h1v1h-1zM2 30h1v1h-1zM3 30h1v1h-1zM4 30h1v1h-1zM6 30h1v1h-1zM8 30h1v1h-1zM9 30h1v1h-1zM12 30h1v1h-1zM13 30h1v1h-1zM15 30h1v1h-1zM16 30h1v1h-1zM20 30h1v1h-1zM21 30h1v1h-1zM24 30h1v1h-1zM26 30h1v1h-1zM27 30h1v1h-1zM29 30h1v1h-1zM30 30h1v1h-1zM0 31h1v1h-1zM6 31h1v1h-1zM9 31h1v1h-1zM11 31h1v1h-1zM12 31h1v1h-1zM14 31h1v1h-1zM15 31h1v1h-1zM18 31h1v1h-1zM20 31h1v1h-1zM21 31h1v1h-1zM22 31h1v1h-1zM25 31h1v1h-1zM26 31h1v1h-1zM28 31h1v1h-1zM29 31h1v1h-1zM30 31h1v1h-1zM0 32h1v1h-1zM1 32h1v1h-1zM2 32h1v1h-1zM3 32h1v1h-1zM4 32h1v1h-1zM5 32h1v1h-1zM6 32h1v1h-1zM8 32h1v1h-1zM13 32h1v1h-1zM14 32h1v1h-1zM15 32h1v1h-1zM17 32h1v1h-1zM19 32h1v1h-1zM22 32h1v1h-1zM23 32h1v1h-1zM24 32h1v1h-1zM25 32h1v1h-1zM27 32h1v1h-1zM31 32h1v1h-1z" fill="#000"/></svg>`;
  const MOUNTAIN = (w) => `<svg width="${w}" height="${Math.round(w * .62)}" viewBox="0 0 160 100" aria-hidden="true"><path d="M2 96 L58 22 L80 52 L96 36 L158 96 Z" fill="#8d99a6"/><path d="M58 22 L70 38 L62 35 L55 42 L49 35 Z" fill="#fff"/><path d="M96 36 L104 46 L98 44 L92 49 Z" fill="#fff"/><path d="M58 22 V4 L76 10 L58 16" fill="#e8590c"/><path d="M2 96 Q40 74 80 84 T158 90 V96 Z" fill="#2f9e44"/></svg>`;
  function aboutParts() {
    const tiles = [
      ['♪', 'Theory camps', 'Note names, rhythms, time signatures and music signs – a little at a time.'],
      ['👂', 'Listening camps', 'Train your ears: high or low, loud or quiet, copy the tune you hear.'],
      ['📖', 'Play', 'Your own book of exercises, popular tunes and duets – with a band to play along with.'],
      ['🥁', 'Rhythm Master', 'Clap, count and play the rhythms for each level.'],
      ['🎼', 'Composer’s Camp', 'Compose your own music, hear it played back and print it out.'],
      ['🌲', 'Off-road side trails', 'Special extra challenges – master them to earn even more coins.']];
    const insts = Avatar.MINE.map(x => `<span class="ab-inst">${Avatar.icon(x, 40)}<small>${esc(x.name)}</small></span>`).join('');
    const levels = LEVELS.map(L => `<li><span class="ab-dot" style="background:${L.colour}">${L.n}</span><b>${esc(L.name)}</b> <small>${esc(L.when)}</small></li>`).join('');
    const parents = [
      ['⏱️', 'Little and often', 'About 10 minutes a day is better than one long practice a week.'],
      ['📓', 'Tick the Logbook', 'Your child ticks each day they practise. If their teacher gives you a <b>parent PIN</b>, use it in the Logbook to confirm the practice.'],
      ['👂', 'Be the audience', 'Ask them to play you a tune from their book, or a duet with the band.'],
      ['🔒', 'Safe and private', 'No adverts and nothing to buy. Your child’s name stays on this device. The microphone is only used when your child presses a button, and recordings are never uploaded.']];
    return { tiles, insts, levels, parents };
  }
  function welcomeView(first) {
    const a = aboutParts(), needInst = !TEACHER && !Avatar.BY[S.myInst];
    $('#view').innerHTML = `
      <div class="card about-hero">${I18N.switchButtons()}${MOUNTAIN(170)}
        <h2>Welcome to The Musical Mountain Climb</h2>
        <p class="ab-lead">Learn to read, hear and play music – one camp at a time.</p>
        <p class="ab-why">The Musical Mountain Climb gives your child’s practice structure and motivation, with clear steps to follow and rewards to work towards – turning daily practice into an adventure.</p>
        <button class="btn primary big" id="ab-start">${first ? '🧗 Start climbing →' : '🏔️ Back to the mountain →'}</button>
      </div>
      <div class="card"><h2>What’s inside</h2>
        <div class="ab-tiles six">${a.tiles.map(t => `<div class="ab-tile"><span class="ab-ic">${t[0]}</span><b>${t[1]}</b><small>${t[2]}</small></div>`).join('')}</div>
      </div>
      <div class="card"><h2>How the climb works</h2>
        <p>Climb from camp to camp. Each camp you master earns <b>🪙 coins</b> to dress your climber, and <b>gear</b> for your kit bag. Pass the <b>🏁 checkpoint</b> at the end of a level to move up the mountain. Want even more coins? Take the <b>🌲 off-road side trails</b> – they pay double.</p>
        <p>🎁 Do <b>everything</b> on a level – every camp, the checkpoint, your teacher’s sign-off and every side trail – to win a <b>special ride</b> for your climber and <b>${COINS.trailblazer}</b> bonus coins.</p>
        <ul class="ab-levels">${a.levels}</ul>
      </div>
      <div class="card"><h2>For brass, woodwind and percussion</h2><div class="ab-insts">${a.insts}</div></div>
      <div class="card ab-parents"><h2>👪 For parents</h2>
        <div class="ab-tiles">${a.parents.map(t => `<div class="ab-tile"><span class="ab-ic">${t[0]}</span><b>${t[1]}</b><small>${t[2]}</small></div>`).join('')}</div>
        <p class="small muted">Works on a phone, tablet or computer. Progress saves on this device${Cloud.ready ? ', or online with a climber code from your teacher' : ''}.</p>
        <button class="btn" id="ab-leaflet">🖨️ Print a leaflet</button>
      </div>
      <div class="row ab-end"><button class="btn primary big" id="ab-start2">${first ? '🧗 Start climbing →' : '🏔️ Back to the mountain →'}</button></div>`;
    const start = () => { S.seenWelcome = true; save(); go(first && needInst ? '#instrument' : '#map'); };
    $('#ab-start').onclick = start; $('#ab-start2').onclick = start;
    $('#ab-leaflet').onclick = printLeaflet;
    I18N.bindButtons($('#view'));
    window.scrollTo(0, 0);
  }
  function printLeaflet() {
    const w = window.open('', '_blank');
    if (!w) return modal('<h2>Pop-up blocked</h2><p>Your browser stopped the leaflet opening. Allow pop-ups for this site and try again.</p>');
    const a = aboutParts();
    const tile = t => `<div class="t"><span>${t[0]}</span><div><b>${t[1]}</b><br>${t[2]}</div></div>`;
    w.document.write(`<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>The Musical Mountain Climb – leaflet</title><style>
      @page { size: A4; margin: 12mm; }
      * { box-sizing: border-box; } body { font-family: system-ui, "Segoe UI", Arial, sans-serif; color: #1f2a44; margin: 0; font-size: 11pt; line-height: 1.35; }
      .top { display: flex; align-items: center; gap: 14px; border-bottom: 3px solid #2f9e44; padding-bottom: 8px; }
      h1 { margin: 0; font-size: 22pt; } .lead { margin: 2px 0 0; font-size: 13pt; } .why { margin: 4px 0 0; font-size: 10.5pt; font-style: italic; }
      h2 { font-size: 13.5pt; margin: 12px 0 6px; color: #1c7c54; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; }
      .t { display: flex; gap: 8px; align-items: flex-start; } .t > span { font-size: 17pt; line-height: 1; width: 26px; text-align: center; }
      .lv { display: flex; gap: 8px; margin: 4px 0 0; padding: 0; list-style: none; } .lv li { flex: 1; border-radius: 8px; padding: 5px 6px; color: #fff; font-size: 10pt; }
      .lv b { display: block; font-size: 11pt; }
      .insts { display: flex; flex-wrap: wrap; gap: 4px 8px; } .insts span { display: flex; flex-direction: column; align-items: center; width: 56px; font-size: 8.5pt; text-align: center; }
      .parents { border: 2px solid #1c7c54; border-radius: 12px; padding: 4px 12px 10px; margin-top: 12px; }
      .start { display: flex; gap: 16px; align-items: center; margin-top: 10px; border: 2px dashed #8d99a6; border-radius: 12px; padding: 10px 14px; }
      .start b { font-size: 14pt; } .url { font-size: 10pt; word-break: break-all; }
      .noprint { text-align: center; margin: 10px; } @media print { .noprint { display: none; } }
    </style></head><body>
      <div class="noprint"><button onclick="print()" style="font-size:14pt;padding:8px 18px">🖨️ Print</button></div>
      <div class="top">${MOUNTAIN(120)}<div><h1>The Musical Mountain Climb</h1><p class="lead">Learn to read, hear and play music – one camp at a time.</p><p class="why">The Musical Mountain Climb gives your child’s practice structure and motivation, with clear steps to follow and rewards to work towards – turning daily practice into an adventure.</p></div></div>
      <h2>What’s inside</h2><div class="grid">${a.tiles.map(tile).join('')}</div>
      <h2>How the climb works</h2>
      <p style="margin:0">Each camp mastered earns coins to dress your climber, and gear for the kit bag. Pass each level’s checkpoint to move up. Side trails pay double coins. 🎁 Do <b>everything</b> on a level – every camp, the checkpoint, your teacher’s sign-off and every side trail – to win a special ride for your climber.</p>
      <ul class="lv">${LEVELS.map(L => `<li style="background:${L.colour}"><b>${L.n}. ${esc(L.name)}</b>${esc(L.when)}</li>`).join('')}</ul>
      <h2>For brass, woodwind and percussion</h2><div class="insts">${a.insts.replace(/<small>/g, '').replace(/<\/small>/g, '')}</div>
      <div class="parents"><h2>👪 For parents</h2><div class="grid">${a.parents.map(tile).join('')}</div></div>
      <div class="start">${QR_SVG(96)}<div><b>Start climbing</b><br>Scan the code with a phone or tablet camera, or type this address:<br><span class="url">${PUPIL_URL}</span><br><small>Works on a phone, tablet or computer – free, with nothing to install.</small></div></div>
    </body></html>`);
    w.document.close();
  }

  function settingsView() {
    $('#view').innerHTML = `
      <div class="card"><h2>⚙️ Settings</h2>
        <label>Clef for reading notes
          <select id="clef"><option value="treble">Treble clef (flute, clarinet, sax, trumpet, horn…)</option><option value="bass">Bass clef (trombone, euphonium, tuba, bassoon…)</option><option value="both">Both clefs, mixed</option></select></label>
        <label>Steps needed to master a camp
          <select id="target">${[6, 8, 10, 12, 15, 20].map(n => `<option value="${n}">${n}</option>`).join('')}</select></label>
        <label class="chk"><input type="checkbox" id="sound" ${S.settings.sound ? 'checked' : ''}> Sound on</label>
        <button class="btn" id="test">🔊 Test the sound</button>
      </div>
      <div class="card"><h2>📲 Move my progress to another device</h2>
        <p class="small muted">Copy this progress code, then paste it into the box on the other device and press Load.</p>
        <textarea id="code" rows="3" readonly>${btoa(unescape(encodeURIComponent(JSON.stringify(S))))}</textarea>
        <div class="row"><button class="btn" id="copy">Copy code</button></div>
        <textarea id="paste" rows="3" placeholder="Paste a progress code here"></textarea>
        <div class="row"><button class="btn" id="load">Load progress code</button></div>
      </div>
      <p class="small muted credits">🎺 Instrument sounds: FluidR3 sound font by Frank Wen, via gleitz/midi-js-soundfonts – licensed under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>.</p>
      ${TEACHER ? '<div class="card teacher"><h2>👩‍🏫 For teachers</h2>' : '<details class="card teacher"><summary><h2>👩‍🏫 For teachers <small>(grown-ups only)</small></h2></summary>'}
        <label class="chk" ${TEACHER ? 'hidden' : ''}><input type="checkbox" id="unlock" ${S.unlockAll ? 'checked' : ''}> Unlock every camp and checkpoint (for demonstrating, or for a pupil starting higher up the mountain)</label>
        <label>Call and response: tuning leeway
          <select id="ccleeway">${Object.entries(Trails.LEEWAY).map(([k, v]) => `<option value="${k}">${v.name} – ${v.pct} (${v.c} cents)${k === 'gentle' ? ' – beginners and singing' : k === 'standard' ? ' – Levels 3–4' : ' – tuning practice'}</option>`).join('')}</select></label>
        ${TEACHER ? '' : '<p class="small muted">Changing this needs the teacher code.</p>'}
        <button class="btn danger" id="reset">Reset all progress on this device</button>
        <h3>How the levels match SQA</h3>
        <ul class="small">
          <li><b>Base Camp & Forest Path</b> – National 3 music literacy and concepts (note values, treble/bass clef, f/p, steps, leaps, 4/4).</li>
          <li><b>Ridge Trail</b> – National 4 (quavers, semiquavers, simple time, major/minor, Italian tempo terms) with the N5 scales and key signatures started early.</li>
          <li><b>The Summit</b> – National 5 (tones/semitones, accidentals, chords C, G, F major and A minor, chords I IV V VI, perfect/imperfect cadences, compound time and the N5 concept list), matching the 40-mark, 45-minute listening paper.</li>
        </ul>
      ${TEACHER ? '</div>' : '</details>'}`;
    $('#clef').value = S.settings.clef;
    $('#target').value = String(S.settings.target);
    $('#clef').onchange = e => { S.settings.clef = e.target.value; applySettings(); save(); };
    $('#target').onchange = e => { S.settings.target = +e.target.value; save(); };
    const ccl = $('#ccleeway'), curL = () => S.settings.ccLeeway || (window.MMC_CONFIG && window.MMC_CONFIG.ccLeeway) || 'gentle';
    ccl.value = curL();
    ccl.onchange = () => {
      const want = ccl.value;
      if (TEACHER) { S.settings.ccLeeway = want; save(); return; }
      let code = '';
      modal(`<h2>👩‍🏫 Teacher code</h2><p>Changing the tuning leeway needs the teacher code.</p><label>Teacher code <input id="lw-code" autocomplete="off" autocapitalize="characters"></label>`,
        [{ label: 'Change it', primary: true, run: () => { if (code.trim().toUpperCase() === Trails.teacherCode()) { S.settings.ccLeeway = want; save(); } settingsView(); } }, { label: 'Cancel', run: () => settingsView() }]);
      $('#lw-code').oninput = e => code = e.target.value; $('#lw-code').focus();
    };
    $('#sound').onchange = e => { S.settings.sound = e.target.checked; applySettings(); save(); };
    $('#test').onclick = () => { Sound.unlock(); Sound.seq([60, 64, 67, 72].map(m => ({ m, d: 0.5 })), 120); };
    $('#copy').onclick = () => { const t = $('#code'); t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } $('#copy').textContent = 'Copied ✓'; };
    $('#load').onclick = () => {
      try {
        const data = JSON.parse(decodeURIComponent(escape(atob($('#paste').value.trim()))));
        if (!data || typeof data !== 'object' || !data.stages) throw new Error();
        modal('<h2>Load this progress?</h2><p>This will replace the progress saved on this device.</p>', [{ label: 'Yes, load it', primary: true, run: () => { S = hydrate(data); save(); applySettings(); go('#map'); } }, { label: 'Cancel' }]);
      } catch (e) { modal('<h2>That code didn’t work</h2><p>Check you copied the whole code.</p>', [{ label: 'OK', primary: true }]); }
    };
    $('#unlock').onchange = e => { S.unlockAll = TEACHER || e.target.checked; save(); };
    $('#reset').onclick = () => modal('<h2>Reset all progress?</h2><p>All gear, camps, checkpoints, coins, your climber’s outfit and logbook ticks on this device will be cleared. This cannot be undone.</p>', [{ label: 'Yes, reset everything', primary: true, run: () => { S = DEFAULT(); if (TEACHER) { S.unlockAll = true; S.coins = 5000; S.teacherCoins = 1; } save(); applySettings(); go('#map'); } }, { label: 'Cancel' }]);
  }

  /* ================= SIGN IN WITH A CLIMBER CODE ================= */
  function codeView() {
    const v = $('#view');
    if (!Cloud.ready) { v.innerHTML = `<div class="card"><h2>🔑 Climber codes</h2><p>Online saving isn't switched on for this app yet. Your progress is saved on this device.</p></div>`; return; }
    if (session) {
      v.innerHTML = `<div class="card signin"><h2>🔑 Signed in as ${esc(session.code)}</h2>
        <p>Your climb is saved online, so you can carry on from any device by signing in with the same code and PIN.</p>
        <p id="sync-line" class="small"></p>
        <div class="row"><button class="btn" id="savenow">☁️ Save now</button><button class="btn danger" id="signout">Sign out</button></div>
        <p class="small muted">Signing out clears your climb from <b>this device</b> (it stays saved online), so the next person starts fresh.</p></div>`;
      $('#sync-line').textContent = syncMsg;
      $('#savenow').onclick = async () => { $('#savenow').textContent = 'Saving…'; await pushNow(); $('#sync-line').textContent = syncMsg; $('#savenow').textContent = '☁️ Save now'; };
      $('#signout').onclick = signOut;
      return;
    }
    v.innerHTML = `<div class="card signin"><h2>🔑 Sign in with your climber code</h2>
      <p>Your teacher gives you a climber code (like <b>MMC-07</b>) and a PIN.</p>
      <form id="sf" autocomplete="off">
        <label>Climber code <input id="s-code" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="MMC-07" required></label>
        <label>PIN <input id="s-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" placeholder="••••" required></label>
        <button class="btn primary big" type="submit">Sign in</button>
        <p class="bad" id="s-err"></p>
      </form>
      <details class="small"><summary>What gets saved?</summary><p>Only your climber code, your PIN (scrambled so nobody can read it) and your climbing progress – camps, gear, checkpoint scores and practice ticks. Your name stays on this device and is never sent.</p></details></div>`;
    $('#sf').onsubmit = async e => {
      e.preventDefault();
      const btn = $('#sf button'); btn.disabled = true; btn.textContent = 'Signing in…'; $('#s-err').textContent = '';
      try { await signIn($('#s-code').value, $('#s-pin').value); }
      catch (err) { $('#s-err').textContent = err.message; btn.disabled = false; btn.textContent = 'Sign in'; }
    };
  }
  async function signIn(code, pin) {
    const r = await Cloud.rpc('mmc_login', { p_code: code, p_pin: pin });
    if (!r || !r.ok) throw new Error((r && r.error) || 'Could not sign in');
    session = { code: r.code, pin };
    keepSigned(r);
    const serverHas = r.progress && Object.keys(r.progress).length;
    const localHas = Object.keys(S.stages).length || Object.keys(S.checkpoints).length;
    if (serverHas) {
      loadFrom(r.progress); setSync('ok', '☁️ Saved online');
      go('#map');
      setTimeout(() => modal(`<div class="gear-pop">🧗</div><h2>Welcome back, ${esc(r.code)}!</h2><p>Your climb has been loaded.</p>`, [{ label: 'Keep climbing', primary: true }]), 80);
    } else if (localHas) {
      modal(`<h2>Signed in as ${esc(r.code)}</h2><p>This code has no climb saved yet, but this device has some progress. Is it yours?</p>`, [
        { label: 'Yes – save this progress to my code', primary: true, run: async () => { await pushNow(); go('#map'); } },
        { label: 'No – start my climb from Base Camp', run: async () => { const pass = S.passport; S = DEFAULT(); S.passport = pass; saveLocal(); applySettings(); await pushNow(); go('#map'); } }
      ]);
    } else { await pushNow(); go('#map'); }
  }
  function signOut() {
    modal('<h2>Sign out?</h2><p>Your climb stays saved online. This device will be cleared so the next person starts fresh.</p>', [
      { label: 'Sign out', primary: true, run: async () => {
        const ok = await pushNow();
        const finish = () => { session = null; localStorage.removeItem(SESSION_KEY); localStorage.removeItem(DIRTY_KEY); S = DEFAULT(); saveLocal(); applySettings(); setSync('', ''); go('#map'); };
        if (ok) finish();
        else modal('<h2>Couldn’t save online</h2><p>The latest progress hasn’t reached the server (no internet?). If you sign out now, it will be lost.</p>', [{ label: 'Stay signed in', primary: true, run: () => go('#code') }, { label: 'Sign out anyway', run: finish }]);
      } },
      { label: 'Cancel' }
    ]);
  }

  /* ================= TEACHER: CLASS LIST ================= */
  let TKEY = '';
  try { TKEY = sessionStorage.getItem('mmc-teacher-key') || ''; } catch (e) {}
  let lastCreated = [];
  const prizesWon = prog => { const b = (prog || {}).bonus || {}, won = LEVELS.filter(L => b[L.id]);
    return won.length ? won.map(L => `<span title="${esc(PRIZES[L.id].name)} – Level ${L.n}, ${esc(b[L.id])}">${prizePic(L.id, 34)}</span>`).join('') : '–'; };
  const TRAIL_NOTE = `<details class="tb-note"><summary>ⓘ About Trailblazer prizes</summary><p class="small">When a pupil does <b>everything</b> on a level – every camp, the checkpoint, <b>your sign-off</b> of their practical test and performance, and every side trail – they win ${COINS.trailblazer} bonus coins and a special ride for their climber: ${LEVELS.map(L => `<b>${esc(PRIZES[L.id].name)}</b> (Level ${L.n})`).join(', ')}. Pupils watch their climber ride it under <b>My climber → My rides</b>. The rides are kept as a surprise in the pupil version until they’re won. A pupil can’t win a level’s prize until you’ve signed them off, so your sign-off is often the last step.</p></details>`;
  // side trails (and ABRSM trails) for one pupil's saved progress
  const sideOf = (prog, n) => {
    const L = levelOf(n), tr = prog.trails || {}, st = prog.stages || {};
    const own = Trails.TRAILS.filter(t => t.level === n).map(t => ({ title: t.title, e: t.gear.e, done: !!(tr[t.id] && tr[t.id].done), date: tr[t.id] && tr[t.id].date, abrsm: false }));
    const ex = (L.extras || []).map(x => ({ title: x.title, e: x.gear.e, done: !!(st[x.id] && st[x.id].mastered), date: st[x.id] && st[x.id].date, abrsm: !!x.abrsm, r: st[x.id] || {} }));
    return own.concat(ex);
  };
  const sideCount = prog => { const all = LEVELS.flatMap(L => sideOf(prog, L.n)); const side = all.filter(t => !t.abrsm), ab = all.filter(t => t.abrsm);
    return { side: side.filter(t => t.done).length, sideN: side.length, ab: ab.filter(t => t.done).length, abN: ab.length }; };
  function summary(p) {
    const st = p.stages || {}, cp = p.checkpoints || {};
    const m = ALL.filter(s => st[s.id] && st[s.id].mastered).length;
    const passed = LEVELS.filter(L => levelDone(p, L.n)).map(L => L.n);
    let where = '🚩 Summit reached';
    outer: for (const L of LEVELS) {
      for (const s of L.stages) if (!(st[s.id] && st[s.id].mastered)) { where = `L${L.n} · ${s.title}`; break outer; }
      if (!(cp[L.id] && cp[L.id].passed)) { where = `L${L.n} · 🏁 Checkpoint`; break; }
      if (!levelDone(p, L.n)) { where = `L${L.n} · 👩‍🏫 Teacher sign-off`; break; }
    }
    const answered = Object.values(st).reduce((a, r) => a + (r.attempts || 0), 0);
    const correct = Object.values(st).reduce((a, r) => a + (r.correct || 0), 0);
    const book = Object.values(p.book || {}).reduce((a, d) => a + Object.values(d || {}).filter(Boolean).length, 0);
    const stars = Object.values(p.rmStars || {}).reduce((a, d) => a + Object.values(d || {}).filter(Boolean).length, 0);
    const marks = [].concat(...Object.values(p.duetMarks || {}).map(d => Object.entries(d || {}).filter(([k]) => k !== '_bonus').map(([, v]) => v)));
    const wk = weekKey(new Date()), week = ((p.practice || {})[wk] || {}).days || [];
    return { m, passed, where, answered, acc: answered ? Math.round(correct / answered * 100) + '%' : '–', book, stars, duets: marks.length ? `${marks.filter(v => v >= 8).length}/${marks.length} at 8+` : '–', days: week.filter(Boolean).length, wk };
  }
  const when = t => t ? new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'never';
  const newPin = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return String(1000 + a[0] % 9000); };
  async function classView() {
    const v = $('#view');
    if (!Cloud.ready) {
      v.innerHTML = `<div class="card"><h2>👩‍🏫 Class list</h2><p>Online saving isn't switched on yet. To set it up:</p><ol><li>Create a new Supabase project for this app (London region).</li><li>Run <code>server/supabase-setup.sql</code> in its SQL Editor, with your own teacher passphrase at the bottom.</li><li>Put the project URL and publishable key in <code>src/js/config.js</code> and rebuild.</li></ol><p class="small muted">Full steps are in <code>server/README.md</code>.</p></div>`;
      return;
    }
    if (!TKEY) {
      v.innerHTML = `<div class="card signin"><h2>👩‍🏫 Class list</h2><p>Type your teacher passphrase (the one you set in the database setup). It’s kept only until you close this tab.</p>
        <form id="tf" autocomplete="off"><label>Teacher passphrase <input id="t-key" type="password" required></label><button class="btn primary big" type="submit">Open class list</button><p class="bad" id="t-err"></p></form></div>`;
      $('#tf').onsubmit = async e => {
        e.preventDefault();
        const k = $('#t-key').value;
        try { await Cloud.rpc('mmc_teacher_list', { p_key: k }); TKEY = k; try { sessionStorage.setItem('mmc-teacher-key', k); } catch (e2) {} classView(); }
        catch (err) { $('#t-err').textContent = err.message; }
      };
      return;
    }
    v.innerHTML = '<div class="card"><p>Loading the class list…</p></div>';
    let list;
    try { list = await Cloud.rpc('mmc_teacher_list', { p_key: TKEY }); }
    catch (err) {
      if (/teacher key/i.test(err.message)) { TKEY = ''; try { sessionStorage.removeItem('mmc-teacher-key'); } catch (e) {} return classView(); }
      v.innerHTML = `<div class="card"><h2>👩‍🏫 Class list</h2><p class="bad">${esc(err.message)}</p><button class="btn" id="retry">Try again</button></div>`;
      $('#retry').onclick = classView; return;
    }
    const used = new Set(list.map(p => p.code));
    v.innerHTML = `
      <div class="card"><div class="level-head"><h2>👩‍🏫 Class list</h2><span class="when">${list.length} climber code${list.length === 1 ? '' : 's'}</span><span class="spacer"></span><button class="btn small" id="t-refresh">↻ Refresh</button><button class="btn small" id="t-lock">🔒 Lock</button></div>
        ${TRAIL_NOTE}
        ${list.length ? `<div class="table-wrap"><table class="class-table"><tr><th>Code</th><th>Last active</th><th>Where they are</th><th>Camps</th><th title="Side trails done">Side trails 🌲</th><th title="ABRSM theory trails done (optional)">ABRSM 🎓</th><th>Levels passed</th><th title="Everything done on a level">Trailblazer 🎁</th><th>Pieces ticked</th><th>Rhythm ⭐</th><th>Duets</th><th>Practice this week</th><th>Accuracy</th><th></th></tr>
          ${list.map(p => { const x = summary(p.progress || {}); return `<tr><td><b>${esc(p.code)}</b>${p.locked ? ' <span title="Locked after wrong PINs">🔒</span>' : ''}</td><td>${when(p.updated_at)}</td><td>${esc(x.where)}</td><td>${x.m}/${ALL.length}</td>${(() => { const c = sideCount(p.progress || {}); return `<td>${c.side}/${c.sideN}</td><td>${c.ab}/${c.abN}</td>`; })()}<td>${x.passed.length ? x.passed.map(n => levelOf(n).gear.e).join(' ') : '–'}</td><td class="tb-cell">${prizesWon(p.progress)}</td><td>${x.book}</td><td>${x.stars}</td><td>${x.duets}</td><td>${practiceCell(p, x)}</td><td>${x.acc}</td>
            <td class="acts-cell"><button class="btn small" data-det="${esc(p.code)}">Details</button><button class="btn small" data-pin="${esc(p.code)}">New PIN</button><button class="btn small" data-ppin="${esc(p.code)}">${p.parent ? 'New parent PIN' : 'Add parent PIN'}</button><button class="btn small danger" data-del="${esc(p.code)}">Delete</button></td></tr>`; }).join('')}</table></div>` : '<p class="muted">No climber codes yet – create some below.</p>'}
      </div>
      <div class="card"><h2>➕ Create climber codes</h2>
        <p class="small muted">Codes are not names: keep the list of who has which code on paper or in your own records, not in the app.</p>
        <div class="row wrap"><label>Start of code <input id="c-pre" value="MMC-" maxlength="12"></label><label>How many <select id="c-n">${[1, 5, 10, 20, 30].map(n => `<option>${n}</option>`).join('')}</select></label></div>
        <button class="btn primary" id="c-go">Create codes</button> <span id="c-msg" class="small"></span>
        ${lastCreated.length ? `<div class="created"><h3>New codes – write these down</h3><p class="small">PINs are scrambled in the database, so this is the only time you’ll see them (you can always set a new PIN).</p><table class="class-table"><tr><th>Code</th><th>Climber PIN</th><th>Parent PIN</th></tr>${lastCreated.map(c => `<tr><td><b>${esc(c.code)}</b></td><td class="pin">${c.pin}</td><td class="pin">${c.parentPin || ''}</td></tr>`).join('')}</table><div class="row"><button class="btn" id="c-print">🖨️ Print code slips</button><button class="btn ghost" id="c-clear">Hide</button></div></div>` : ''}
      </div>`;
    $('#t-refresh').onclick = classView;
    $('#t-lock').onclick = () => { TKEY = ''; try { sessionStorage.removeItem('mmc-teacher-key'); } catch (e) {} lastCreated = []; classView(); };
    v.querySelectorAll('[data-det]').forEach(b => b.onclick = () => details(list.find(p => p.code === b.dataset.det)));
    v.querySelectorAll('[data-pin]').forEach(b => b.onclick = async () => {
      const pin = newPin();
      try { await Cloud.rpc('mmc_teacher_set_pin', { p_key: TKEY, p_code: b.dataset.pin, p_pin: pin }); modal(`<h2>New PIN for ${esc(b.dataset.pin)}</h2><div class="pin big-pin">${pin}</div><p class="small">Write it down – it won’t be shown again. The old PIN no longer works.</p>`, [{ label: 'Done', primary: true }]); }
      catch (err) { modal(`<h2>Couldn’t set a PIN</h2><p>${esc(err.message)}</p>`, [{ label: 'OK' }]); }
    });
    v.querySelectorAll('[data-ppin]').forEach(b => b.onclick = async () => {
      const pin = newPin();
      try { await Cloud.rpc('mmc_teacher_set_parent_pin', { p_key: TKEY, p_code: b.dataset.ppin, p_pin: pin }); modal(`<h2>Parent PIN for ${esc(b.dataset.ppin)}</h2><div class="pin big-pin">${pin}</div><p class="small">Give this to the parent – it won’t be shown again. Parents use it in the Logbook to sign off practice. Any old parent PIN stops working.</p>`, [{ label: '🖨️ Print a parent slip', run: () => printSlips([{ code: b.dataset.ppin, parentPin: pin }]) }, { label: 'Done', primary: true, run: () => classView() }]); }
      catch (err) { modal(`<h2>Couldn’t set a parent PIN</h2><p>${esc(err.message)}</p>`, [{ label: 'OK' }]); }
    });
    v.querySelectorAll('[data-del]').forEach(b => b.onclick = () => modal(`<h2>Delete ${esc(b.dataset.del)}?</h2><p>The code and all of its saved progress will be permanently deleted. This cannot be undone.</p>`, [
      { label: 'Delete permanently', primary: true, run: async () => { try { await Cloud.rpc('mmc_teacher_delete', { p_key: TKEY, p_code: b.dataset.del }); } catch (err) { alert(err.message); } classView(); } },
      { label: 'Cancel' }]));
    $('#c-go').onclick = async () => {
      const pre = $('#c-pre').value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
      const n = +$('#c-n').value;
      const made = [];
      let k = 1;
      $('#c-go').disabled = true;
      try {
        while (made.length < n && k < 1000) {
          const code = pre + String(k).padStart(2, '0'); k++;
          if (used.has(code)) continue;
          $('#c-msg').textContent = `Creating ${code}…`;
          const pin = newPin(); let parentPin = newPin(); while (parentPin === pin) parentPin = newPin();
          await Cloud.rpc('mmc_teacher_add', { p_key: TKEY, p_code: code, p_pin: pin, p_parent_pin: parentPin });
          made.push({ code, pin, parentPin });
        }
      } catch (err) { $('#c-msg').textContent = err.message; }
      lastCreated = made.concat(lastCreated);
      classView();
    };
    const pr = $('#c-print'); if (pr) pr.onclick = () => printSlips(lastCreated);
    const cl = $('#c-clear'); if (cl) cl.onclick = () => { lastCreated = []; classView(); };
  }
  // this week's practice and whether a parent signed it (signatures come from the server's record only)
  function practiceCell(p, x) {
    const g = (p.signed || {})[x.wk];
    if (!x.days && !g) return '–';
    return `${x.days} day${x.days === 1 ? '' : 's'}${g ? ` <span class="signed-tag" title="Signed by a parent ${when(g.at)}">👪 ✓${g.days < x.days ? ` (${g.days})` : ''}</span>` : p.parent ? ' <span class="small muted">not signed</span>' : ''}`;
  }
  function details(p) {
    const st = (p.progress && p.progress.stages) || {}, cp = (p.progress && p.progress.checkpoints) || {};
    const tgt = (p.progress && p.progress.settings && p.progress.settings.target) || 10;
    const pr = (p.progress && p.progress.practice) || {}, sg = p.signed || {};
    const weeks = [...new Set(Object.keys(pr).concat(Object.keys(sg)))].sort().reverse().slice(0, 10);
    const pract = `<h3>🏋️ Practice (latest weeks)</h3>${weeks.length ? `<table class="class-table"><tr><th>Week of</th><th>Days ticked</th><th>Parent sign-off</th><th>Focus</th></tr>${weeks.map(k => { const w = pr[k] || {}, g = sg[k], n = (w.days || []).filter(Boolean).length; return `<tr><td>${k}</td><td>${n}</td><td>${g ? `👪 ✓ ${g.days} day${g.days === 1 ? '' : 's'} · ${when(g.at)}` : p.parent ? '–' : 'no parent PIN yet'}</td><td>${esc(w.focus || '')}</td></tr>`; }).join('')}</table>` : '<p class="small muted">No practice logged yet.</p>'}`;
    const x = summary(p.progress || {});
    const tb = LEVELS.filter(L => ((p.progress || {}).bonus || {})[L.id]);
    const playing = `<h3>🎁 Trailblazer prizes</h3><p class="small">${tb.length ? tb.map(L => `${esc(PRIZES[L.id].name)} (Level ${L.n}, ${esc(p.progress.bonus[L.id])})`).join(' · ') : 'None yet – they need everything on a level, including your sign-off.'}</p><h3>🎺 Playing</h3><p class="small">Pieces ticked “I can play this”: <b>${x.book}</b> · Rhythm Master ⭐⭐⭐: <b>${x.stars}</b> · Duets: <b>${x.duets}</b></p>`;
    modal(`<h2>${esc(p.code)}</h2><p class="small muted">Last active ${when(p.updated_at)} · steps needed per camp: ${tgt}${p.parent ? ' · parent PIN set' : ' · no parent PIN yet'}</p>${pract}${playing}
      <div class="det">${LEVELS.map(L => `<h3 style="color:${L.colour}">Level ${L.n}: ${esc(L.name)}</h3><table class="class-table"><tr><th>Camp</th><th>Steps</th><th>Right / tried</th><th></th></tr>
        ${L.stages.map(s => { const r = st[s.id] || {}; return `<tr><td>${esc(s.title)}</td><td>${r.pts != null ? (Math.round(r.pts * 2) / 2) : 0}</td><td>${r.correct || 0} / ${r.attempts || 0}</td><td>${r.mastered ? s.gear.e + ' ' + (r.date || '') : ''}</td></tr>`; }).join('')}
        ${sideOf(p.progress || {}, L.n).map(t => `<tr class="det-side"><td>${t.abrsm ? '🎓' : '🌲'} ${esc(t.title)}</td><td>${t.r && t.r.pts != null ? (Math.round(t.r.pts * 2) / 2) : ''}</td><td>${t.r ? `${t.r.correct || 0} / ${t.r.attempts || 0}` : ''}</td><td>${t.done ? t.e + ' ' + (t.date || '') : ''}</td></tr>`).join('')}
        <tr><td>🏁 Checkpoint</td><td colspan="2">${cp[L.id] ? 'best ' + cp[L.id].best + '/10' : '–'}</td><td>${cp[L.id] && cp[L.id].passed ? '✅ ' + (cp[L.id].date || '') : ''}</td></tr>
        <tr><td>👩‍🏫 Practical test</td><td colspan="2">${(() => { const so = signOff(p.progress || {}, L.n); return so.practical ? '✅ ' + esc(so.practical.date) + ' · ' + esc(so.practical.by) : '–'; })()}</td><td></td></tr>
        <tr><td>🎤 Performance</td><td colspan="2">${(() => { const so = signOff(p.progress || {}, L.n); return so.perf ? '✅ ' + esc(so.perf.date) + ' · ' + esc(so.perf.by) + (so.perf.what ? ' – ' + esc(so.perf.what) : '') : '–'; })()}</td><td>${levelDone(p.progress || {}, L.n) ? L.gear.e + ' Level complete' : ''}</td></tr></table>`).join('')}</div>`, [{ label: 'Close', primary: true }]);
  }
  function printSlips(list) {
    const w = window.open('', '_blank');
    if (!w) return;
    const url = location.href.replace(/teacher\.html.*$/, '').replace(/#.*$/, '');
    w.document.write(`<!doctype html><title>Climber codes</title><style>body{font-family:sans-serif}.s{display:inline-block;width:46%;margin:1%;border:2px dashed #999;border-radius:10px;padding:12px;box-sizing:border-box;page-break-inside:avoid}.s b{font-size:1.4em}</style>${list.map(c => (c.pin ? `<div class="s">🏔️ <b>The Musical Mountain Climb</b><br>Website: ${esc(url)}<br>Climber code: <b>${esc(c.code)}</b><br>PIN: <b>${c.pin}</b><br><small>Keep your PIN secret.</small></div>` : '') + (c.parentPin ? `<div class="s">👪 <b>For parents – The Musical Mountain Climb</b><br>Climber code: <b>${esc(c.code)}</b><br>Parent PIN: <b>${c.parentPin}</b><br><small>When your child has practised, open their <b>Logbook</b>, check the days ticked, then press <b>Parent: sign off</b> and type this PIN. Please keep it to yourself – it’s different from your child’s PIN.</small></div>` : '')).join('')}<script>print()<\/script>`);
    w.document.close();
  }

  Trails.init({ get S() { return S; }, save, earn, checkFiveDays, modal, go, celebrate, bindGo, LEVELS, TEACHER, levelOpen, levelPassed, checkPassed, signOff: n => signOff(S, n), levelComplete, mastered, weekKey });
  render();
  pullOnStart();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
