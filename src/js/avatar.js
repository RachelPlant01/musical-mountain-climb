/* =====================================================================
   Musical Mountain Climb — the climber avatar and the coin shop catalogue
   Everything is drawn as SVG (no image files), so it works offline.
   To add an item: add it to ITEMS with a slot, emoji, price, optional
   `need` (the level whose checkpoint must be passed first) and a draw().
   ===================================================================== */
const Avatar = (() => {
  let uid = 0;
  const SKIN = ['#fde0c5', '#f3c79e', '#e0ac69', '#c68642', '#8d5524', '#5c3a1e'];
  const HAIR_COL = ['#2b1d14', '#6b4226', '#b5651d', '#e8c07a', '#d9480f', '#868e96', '#4263eb', '#e64980'];
  const HAIR = [{ id: 'short', n: 'Short' }, { id: 'long', n: 'Long' }, { id: 'curly', n: 'Curly' }, { id: 'bun', n: 'Bun' }, { id: 'spiky', n: 'Spiky' }, { id: 'buzz', n: 'Buzz cut' }];
  const DEFAULT = () => ({ skin: 1, hair: 'short', hairCol: 1, top: 'top-red', hat: null, face: null, neck: null, back: null, hand: null, pet: null, bg: 'bg-sky', feet: null, carry: null });

  const SLOTS = [
    { id: 'hat', n: 'Hats', e: '🎩', opt: true },
    { id: 'face', n: 'Faces', e: '👓', opt: true },
    { id: 'top', n: 'Jackets', e: '🧥' },
    { id: 'neck', n: 'Neck', e: '🧣', opt: true },
    { id: 'back', n: 'Back', e: '🎒', opt: true },
    { id: 'hand', n: 'Instruments', e: '🎺', opt: true },
    { id: 'pet', n: 'Pets', e: '🐐', opt: true },
    { id: 'bg', n: 'Scenes', e: '🌄' }
  ];

  const star = (cx, cy, R, r) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; p.push((cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1)); } return p.join(' '); };
  const vgrad = (id, stops, y1 = 0, y2 = 150) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const plainTop = (id, name, col, dark, price = 0, need = 0) => ({ id, slot: 'top', name, col, dark, price, need, sw: col });

  const ITEMS = [
    /* ---------- hats ---------- */
    { id: 'hat-beanie', slot: 'hat', name: 'Bobble hat', e: '🧶', price: 20, draw: () => `<path d="M37 44 Q37 21 60 21 Q83 21 83 44Z" fill="#e03131"/><path d="M46 26 L46 42 M54 22 L54 42 M66 22 L66 42 M74 26 L74 42" stroke="#c92a2a" stroke-width="2"/><rect x="35" y="39" width="50" height="9" rx="4.5" fill="#fff"/><circle cx="60" cy="19" r="6" fill="#fff"/>` },
    { id: 'hat-cap', slot: 'hat', name: 'Baseball cap', e: '🧢', price: 25, draw: () => `<path d="M38 43 Q38 23 60 23 Q82 23 82 43Z" fill="#1c7ed6"/><path d="M60 39 Q90 37 99 44 Q82 47 60 44Z" fill="#1864ab"/><circle cx="60" cy="23.5" r="2.2" fill="#1864ab"/>` },
    { id: 'hat-party', slot: 'hat', name: 'Party hat', e: '🥳', price: 30, draw: () => `<path d="M45 36 L60 4 L75 36Z" fill="#7048e8"/><path d="M50 26 L70 26 M54 17 L66 17" stroke="#ffd43b" stroke-width="3"/><circle cx="60" cy="4" r="4.5" fill="#ffd43b"/>` },
    { id: 'hat-phones', slot: 'hat', name: 'Headphones', e: '🎧', price: 35, draw: () => `<path d="M37 50 Q37 23 60 23 Q83 23 83 50" stroke="#343a40" stroke-width="5" fill="none"/><rect x="31" y="43" width="11" height="18" rx="5" fill="#e64980"/><rect x="78" y="43" width="11" height="18" rx="5" fill="#e64980"/>` },
    { id: 'hat-helmet', slot: 'hat', name: 'Climbing helmet', e: '⛑️', price: 40, need: 1, draw: () => `<path d="M35 45 Q35 19 60 19 Q85 19 85 45Z" fill="#f76707"/><rect x="33" y="41" width="54" height="7" rx="3.5" fill="#d9480f"/><circle cx="60" cy="31" r="5.5" fill="#fff3bf" stroke="#495057" stroke-width="2"/>` },
    { id: 'hat-explorer', slot: 'hat', name: 'Explorer hat', e: '🤠', price: 50, need: 1, draw: () => `<ellipse cx="60" cy="38" rx="33" ry="6" fill="#b8935a"/><path d="M42 38 Q43 20 60 20 Q77 20 78 38Z" fill="#c9a66b"/><rect x="42" y="32" width="36" height="5" fill="#6b4f2a"/>` },
    { id: 'hat-top', slot: 'hat', name: 'Top hat', e: '🎩', price: 60, need: 2, draw: () => `<rect x="44" y="6" width="32" height="30" rx="2" fill="#212529"/><rect x="44" y="27" width="32" height="5" fill="#c92a2a"/><ellipse cx="60" cy="36" rx="25" ry="4.5" fill="#212529"/>` },
    { id: 'hat-crown', slot: 'hat', name: 'Summit crown', e: '👑', price: 150, need: 4, draw: () => `<polygon points="39,38 39,18 50,29 60,12 70,29 81,18 81,38" fill="#fcc419" stroke="#f08c00" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="33" r="2.5" fill="#e03131"/><circle cx="60" cy="33" r="2.5" fill="#1c7ed6"/><circle cx="70" cy="33" r="2.5" fill="#2f9e44"/>` },

    /* ---------- faces ---------- */
    { id: 'face-cheeks', slot: 'face', name: 'Rosy cheeks', e: '😊', price: 10, draw: () => `<circle cx="46.5" cy="59" r="4.5" fill="#ff8787" opacity=".5"/><circle cx="73.5" cy="59" r="4.5" fill="#ff8787" opacity=".5"/>` },
    { id: 'face-glasses', slot: 'face', name: 'Round glasses', e: '👓', price: 20, draw: () => `<g stroke="#343a40" stroke-width="2" fill="rgba(255,255,255,.25)"><circle cx="52" cy="52" r="6.5"/><circle cx="68" cy="52" r="6.5"/></g><path d="M58.5 51 Q60 49.5 61.5 51 M45.5 51 L40 49 M74.5 51 L80 49" stroke="#343a40" stroke-width="2" fill="none"/>` },
    { id: 'face-paint', slot: 'face', name: 'Music note face paint', e: '🎵', price: 25, draw: () => `<g fill="#7048e8"><ellipse cx="71" cy="63" rx="2.6" ry="2" transform="rotate(-20 71 63)"/><rect x="73" y="54.5" width="1.4" height="8.5"/><path d="M74.4 54.5 q4 1.5 3 5 q-.5 -2.5 -3 -2.7z"/></g>` },
    { id: 'face-shades', slot: 'face', name: 'Cool sunglasses', e: '🕶️', price: 35, draw: () => `<rect x="43.5" y="47" width="16" height="10" rx="4" fill="#212529"/><rect x="60.5" y="47" width="16" height="10" rx="4" fill="#212529"/><path d="M43.5 50 L39 48.5 M76.5 50 L81 48.5" stroke="#212529" stroke-width="2"/><path d="M46 49.5 L50 49.5" stroke="#fff" stroke-width="1.4" opacity=".7"/>` },
    { id: 'face-stars', slot: 'face', name: 'Star glasses', e: '⭐', price: 45, need: 1, draw: () => `<g fill="#f783ac" stroke="#c2255c" stroke-width="1.5" stroke-linejoin="round"><polygon points="${star(51, 52, 9, 4.2)}"/><polygon points="${star(69, 52, 9, 4.2)}"/></g><circle cx="51" cy="52.5" r="1.8" fill="#212529"/><circle cx="69" cy="52.5" r="1.8" fill="#212529"/>` },
    { id: 'face-goggles', slot: 'face', name: 'Snow goggles', e: '🥽', price: 50, need: 2, draw: () => `<rect x="37" y="47" width="46" height="7" rx="3" fill="#343a40"/><ellipse cx="51.5" cy="51" rx="8.5" ry="6.5" fill="#ffa94d" opacity=".9" stroke="#495057" stroke-width="2"/><ellipse cx="68.5" cy="51" rx="8.5" ry="6.5" fill="#ffa94d" opacity=".9" stroke="#495057" stroke-width="2"/><path d="M47 48 L51 48" stroke="#fff" stroke-width="1.5" opacity=".8"/>` },

    /* ---------- jackets ---------- */
    plainTop('top-red', 'Red jacket', '#e03131', '#a51111'),
    plainTop('top-blue', 'Blue jacket', '#1c7ed6', '#1864ab'),
    plainTop('top-green', 'Green jacket', '#2f9e44', '#2b8a3e'),
    plainTop('top-purple', 'Purple jacket', '#7048e8', '#5f3dc4'),
    plainTop('top-orange', 'Orange jacket', '#f76707', '#d9480f', 15),
    plainTop('top-pink', 'Pink jacket', '#e64980', '#c2255c', 15),
    { id: 'top-gold', slot: 'top', name: 'Gold jacket', price: 60, need: 1, dark: '#e67700', sw: 'linear-gradient(#ffe066,#f59f00)', grad: id => vgrad(id, [[0, '#ffe066'], [1, '#f59f00']], 76, 114) },
    { id: 'top-band', slot: 'top', name: 'Band uniform', price: 100, need: 1, col: '#1d2a4d', dark: '#fcc419', sw: '#1d2a4d', extra: () => `<rect x="40" y="76" width="11" height="5" rx="2" fill="#fcc419"/><rect x="69" y="76" width="11" height="5" rx="2" fill="#fcc419"/><g fill="#fcc419"><circle cx="60" cy="87" r="2.3"/><circle cx="60" cy="96" r="2.3"/><circle cx="60" cy="105" r="2.3"/></g><path d="M52 76 L60 83 L68 76" stroke="#fff" stroke-width="2.5" fill="none"/>` },
    { id: 'top-rainbow', slot: 'top', name: 'Rainbow jumper', price: 80, need: 2, dark: 'rgba(255,255,255,.6)', sw: 'linear-gradient(#e03131,#f76707,#fcc419,#2f9e44,#1c7ed6,#7048e8)',
      grad: id => vgrad(id, [['0', '#e03131'], ['.17', '#e03131'], ['.17', '#f76707'], ['.34', '#f76707'], ['.34', '#fcc419'], ['.5', '#fcc419'], ['.5', '#2f9e44'], ['.67', '#2f9e44'], ['.67', '#1c7ed6'], ['.84', '#1c7ed6'], ['.84', '#7048e8'], ['1', '#7048e8']], 76, 114) },
    { id: 'top-puffy', slot: 'top', name: 'Summit down jacket', price: 120, need: 3, col: '#dee2e6', dark: '#868e96', sw: '#dee2e6', extra: () => `<path d="M40 87 H80 M39.5 98 H80.5 M40 109 H80" stroke="#adb5bd" stroke-width="2"/><rect x="47" y="73" width="26" height="7" rx="3.5" fill="#ced4da"/>` },

    /* ---------- neck ---------- */
    { id: 'neck-scarf', slot: 'neck', name: 'Stripy scarf', e: '🧣', price: 15, draw: () => `<rect x="45" y="70" width="30" height="9" rx="4.5" fill="#f03e3e"/><rect x="64" y="74" width="8" height="21" rx="3" fill="#f03e3e"/><path d="M52 70 V79 M60 70 V79 M64 86 H72" stroke="#fff" stroke-width="2.2"/>` },
    { id: 'neck-bow', slot: 'neck', name: 'Bow tie', e: '🎀', price: 20, draw: () => `<polygon points="60,79 49,73 49,85" fill="#c92a2a"/><polygon points="60,79 71,73 71,85" fill="#c92a2a"/><circle cx="60" cy="79" r="3" fill="#a51111"/>` },
    { id: 'neck-medal', slot: 'neck', name: 'Gold medal', e: '🏅', price: 70, need: 3, draw: () => `<path d="M51 75 L60 93 L69 75" stroke="#1c7ed6" stroke-width="4.5" fill="none"/><circle cx="60" cy="98" r="7" fill="#fcc419" stroke="#f08c00" stroke-width="2"/><polygon points="${star(60, 98.5, 4, 1.8)}" fill="#f08c00"/>` },

    /* ---------- back ---------- */
    { id: 'back-pack', slot: 'back', name: 'Rucksack', e: '🎒', price: 25, behind: () => `<rect x="32" y="80" width="56" height="33" rx="10" fill="#8b5a2b"/>`, front: () => `<path d="M47 77 V110 M73 77 V110" stroke="#5c3a1e" stroke-width="4"/>` },
    { id: 'back-rope', slot: 'back', name: 'Climbing rope', e: '🪢', price: 30, behind: () => `<g stroke="#c08a3e" stroke-width="4" fill="none"><circle cx="86" cy="94" r="13"/><circle cx="86" cy="94" r="8"/></g>`, front: () => `<path d="M44 78 L77 112" stroke="#c08a3e" stroke-width="4"/>` },
    { id: 'back-cape', slot: 'back', name: 'Hero cape', e: '🦸', price: 60, behind: () => `<path d="M42 77 L24 134 Q60 142 96 134 L78 77Z" fill="#c92a2a"/>`, front: () => `<circle cx="44" cy="79" r="3" fill="#fcc419"/><circle cx="76" cy="79" r="3" fill="#fcc419"/>` },
    { id: 'back-guitar', slot: 'back', name: 'Guitar on your back', e: '🎸', price: 90, need: 2, behind: () => `<g transform="rotate(-35 60 96)"><rect x="57" y="44" width="6" height="40" fill="#5c3a1e"/><rect x="55" y="40" width="10" height="7" rx="2" fill="#343a40"/><ellipse cx="60" cy="100" rx="17" ry="13" fill="#e8590c"/><ellipse cx="60" cy="88" rx="12" ry="9" fill="#e8590c"/><circle cx="60" cy="96" r="4" fill="#5c3a1e"/></g>`, front: () => `<path d="M44 78 L77 112" stroke="#343a40" stroke-width="3"/>` },
    { id: 'back-wings', slot: 'back', name: 'Eagle wings', e: '🦅', price: 150, need: 3, behind: () => `<g fill="#f8f9fa" stroke="#adb5bd" stroke-width="1.5"><path d="M44 84 Q14 62 4 76 Q10 82 6 88 Q14 92 10 100 Q26 104 44 100Z"/><path d="M76 84 Q106 62 116 76 Q110 82 114 88 Q106 92 110 100 Q94 104 76 100Z"/></g>` },

    /* ---------- instruments (held in the right hand) ---------- */
    { id: 'hand-baton', slot: 'hand', name: 'Conductor’s baton', e: '🪄', price: 25, draw: () => `<path d="M89 112 L108 86" stroke="#495057" stroke-width="4" stroke-linecap="round"/><path d="M89 112 L108 86" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` },
    { id: 'hand-recorder', slot: 'hand', name: 'Recorder', e: '🎶', price: 30, draw: () => `<rect x="86" y="84" width="6" height="40" rx="3" fill="#a0522d"/><path d="M85 124 h8 l1 4 h-10z" fill="#a0522d"/><g fill="#5c3a1e"><circle cx="89" cy="92" r="1"/><circle cx="89" cy="97" r="1"/><circle cx="89" cy="102" r="1"/></g>` },
    { id: 'hand-trumpet', slot: 'hand', name: 'Trumpet', e: '🎺', price: 50, draw: () => `<rect x="82" y="106" width="23" height="5" rx="2" fill="#fab005"/><g fill="#f59f00"><rect x="91" y="99" width="3" height="8"/><rect x="95" y="99" width="3" height="8"/><rect x="99" y="99" width="3" height="8"/></g><path d="M104 104 L115 98 L115 119 L104 113Z" fill="#fcc419" stroke="#f08c00" stroke-width="1"/>` },
    { id: 'hand-drum', slot: 'hand', name: 'Snare drum', e: '🥁', price: 60, draw: () => `<rect x="45" y="106" width="30" height="17" fill="#e03131"/><path d="M45 109 L52 121 L60 109 L68 121 L75 109" stroke="#fff" stroke-width="1.5" fill="none"/><ellipse cx="60" cy="123" rx="15" ry="3.5" fill="#c92a2a"/><ellipse cx="60" cy="106" rx="15" ry="3.5" fill="#f8f9fa" stroke="#adb5bd"/><path d="M31 112 L52 104 M89 112 L68 104" stroke="#c08a3e" stroke-width="2.5" stroke-linecap="round"/>` },
    { id: 'hand-violin', slot: 'hand', name: 'Violin', e: '🎻', price: 70, need: 1, draw: () => `<g transform="rotate(20 97 108)"><rect x="95" y="80" width="4" height="22" fill="#212529"/><ellipse cx="97" cy="104" rx="8" ry="6" fill="#a0522d"/><ellipse cx="97" cy="114" rx="9.5" ry="7.5" fill="#a0522d"/><path d="M94 108 q-1.5 2 0 4 M100 108 q1.5 2 0 4" stroke="#5c3a1e" stroke-width="1.2" fill="none"/></g>` },
    { id: 'hand-sax', slot: 'hand', name: 'Saxophone', e: '🎷', price: 80, need: 2, draw: () => `<path d="M90 84 L92 114 Q93 126 101 126 Q108 126 108 117 L108 110" stroke="#fab005" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="108" cy="108" rx="6.5" ry="3" fill="#f08c00"/><g fill="#e67700"><circle cx="91" cy="94" r="1.4"/><circle cx="91.5" cy="101" r="1.4"/><circle cx="92" cy="108" r="1.4"/></g><path d="M89 84 L86 80" stroke="#212529" stroke-width="3" stroke-linecap="round"/>` },

    /* ---------- pets (drawn at the climber's feet, around 0,0) ---------- */
    { id: 'pet-owl', slot: 'pet', name: 'Snowy owl', e: '🦉', price: 60, draw: () => `<polygon points="-9,-13 -6,-20 -3,-14" fill="#a0522d"/><polygon points="9,-13 6,-20 3,-14" fill="#a0522d"/><ellipse cx="0" cy="-3" rx="10" ry="13" fill="#a0522d"/><ellipse cx="0" cy="1" rx="6" ry="8" fill="#e9c39b"/><circle cx="-4" cy="-8" r="4" fill="#fff"/><circle cx="4" cy="-8" r="4" fill="#fff"/><circle cx="-4" cy="-8" r="1.8"/><circle cx="4" cy="-8" r="1.8"/><polygon points="-1.6,-5 1.6,-5 0,-2" fill="#f08c00"/><path d="M-4 10 v2 M4 10 v2" stroke="#f08c00" stroke-width="2"/>` },
    { id: 'pet-puppy', slot: 'pet', name: 'Puppy', e: '🐶', price: 70, draw: () => `<path d="M11 0 q7 -4 4 -10" stroke="#c68642" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="2" cy="2" rx="11" ry="7" fill="#c68642"/><rect x="-6" y="5" width="4" height="6" rx="2" fill="#c68642"/><rect x="6" y="5" width="4" height="6" rx="2" fill="#c68642"/><circle cx="-6" cy="-7" r="7" fill="#c68642"/><ellipse cx="-12" cy="-6" rx="3" ry="6" fill="#7a4a24"/><ellipse cx="0" cy="-6" rx="3" ry="6" fill="#7a4a24"/><circle cx="-8.5" cy="-8" r="1.2"/><circle cx="-3.5" cy="-8" r="1.2"/><circle cx="-6" cy="-4" r="1.6"/>` },
    { id: 'pet-goat', slot: 'pet', name: 'Mountain goat', e: '🐐', price: 80, need: 1, draw: () => `<path d="M-6 4 v7 M-1 5 v6 M5 5 v6 M9 4 v7" stroke="#868e96" stroke-width="2.5"/><ellipse cx="2" cy="0" rx="11" ry="7" fill="#f8f9fa" stroke="#adb5bd"/><path d="M-11 -13 q-5 -4 -2 -9 M-6 -13 q0 -6 4 -8" stroke="#868e96" stroke-width="2" fill="none"/><circle cx="-8" cy="-8" r="6" fill="#f8f9fa" stroke="#adb5bd"/><circle cx="-10" cy="-9" r="1.1"/><path d="M-9 -2.5 l-1 5 l2.5 -1.5z" fill="#adb5bd"/>` },
    { id: 'pet-husky', slot: 'pet', name: 'Husky dog', e: '🐺', price: 85, need: 1, draw: () => `<path d="M11 -1 q9 -5 4 -13 q-5 2 -2 8" fill="#868e96"/><ellipse cx="2" cy="2" rx="11" ry="7" fill="#868e96"/><ellipse cx="1" cy="5" rx="7" ry="3" fill="#f8f9fa"/><rect x="-6" y="5" width="4" height="7" rx="2" fill="#868e96"/><rect x="6" y="5" width="4" height="7" rx="2" fill="#868e96"/><rect x="-6" y="9" width="4" height="3" rx="1.5" fill="#f8f9fa"/><rect x="6" y="9" width="4" height="3" rx="1.5" fill="#f8f9fa"/><polygon points="-13,-9 -11.5,-19 -7,-12" fill="#868e96"/><polygon points="-5,-12 -0.5,-19 1,-9" fill="#868e96"/><polygon points="-11.5,-11 -11,-16 -8.5,-12" fill="#ffc9c9"/><polygon points="-3.5,-12 -1,-16 -0.5,-11" fill="#ffc9c9"/><circle cx="-6" cy="-7" r="7" fill="#868e96"/><ellipse cx="-6" cy="-4.5" rx="5" ry="4.5" fill="#f8f9fa"/><circle cx="-8.5" cy="-8" r="1.4" fill="#339af0"/><circle cx="-3.5" cy="-8" r="1.4" fill="#339af0"/><circle cx="-6" cy="-4" r="1.6" fill="#212529"/>` },
    { id: 'pet-penguin', slot: 'pet', name: 'Penguin', e: '🐧', price: 90, need: 2, draw: () => `<ellipse cx="-9" cy="-1" rx="3" ry="7" fill="#212529" transform="rotate(15 -9 -1)"/><ellipse cx="9" cy="-1" rx="3" ry="7" fill="#212529" transform="rotate(-15 9 -1)"/><ellipse cx="0" cy="-3" rx="9" ry="13" fill="#212529"/><ellipse cx="0" cy="0" rx="6" ry="9" fill="#fff"/><circle cx="-3" cy="-10" r="2" fill="#fff"/><circle cx="3" cy="-10" r="2" fill="#fff"/><circle cx="-3" cy="-10" r="1"/><circle cx="3" cy="-10" r="1"/><polygon points="-2,-7 2,-7 0,-4" fill="#f08c00"/><ellipse cx="-4" cy="10" rx="3" ry="1.5" fill="#f08c00"/><ellipse cx="4" cy="10" rx="3" ry="1.5" fill="#f08c00"/>` },
    { id: 'pet-reindeer', slot: 'pet', name: 'Reindeer', e: '🦌', price: 100, need: 2, draw: () => `<path d="M-6 4 v8 M-1 5 v7 M5 5 v7 M9 4 v8" stroke="#7a4a24" stroke-width="2.6"/><ellipse cx="2" cy="0" rx="12" ry="7" fill="#a0522d"/><circle cx="13" cy="-3" r="2.3" fill="#f8f9fa"/><path d="M-4 -3 L-6 -10" stroke="#a0522d" stroke-width="6" stroke-linecap="round"/><path d="M-5 -13 Q-3 -19 -1 -23 M-3.5 -17 L1 -19 M-9 -13 Q-11 -19 -13 -23 M-10.5 -17 L-15 -19" stroke="#7a4a24" stroke-width="1.8" fill="none" stroke-linecap="round"/><ellipse cx="-3" cy="-12" rx="2.4" ry="1.3" fill="#7a4a24" transform="rotate(-30 -3 -12)"/><circle cx="-7" cy="-9" r="5.5" fill="#a0522d"/><ellipse cx="-11" cy="-7" rx="3.4" ry="2.7" fill="#c68642"/><circle cx="-13.6" cy="-7.4" r="2.1" fill="#e03131"/><circle cx="-7" cy="-10.5" r="1.1" fill="#212529"/>` },
    { id: 'pet-yeti', slot: 'pet', name: 'Baby yeti', e: '❄️', price: 200, need: 4, draw: () => `<g transform="translate(1 11) scale(1.2) translate(0 -11)"><g fill="#f8f9fa" stroke="#ced4da"><ellipse cx="-11" cy="-1" rx="3.5" ry="7"/><ellipse cx="11" cy="-1" rx="3.5" ry="7"/><ellipse cx="0" cy="-4" rx="12" ry="15"/><circle cx="-5" cy="-18" r="3.5"/><circle cx="0" cy="-19.5" r="3.5"/><circle cx="5" cy="-18" r="3.5"/></g><ellipse cx="0" cy="-9" rx="7" ry="6" fill="#74c0fc"/><circle cx="-3" cy="-10" r="1.3"/><circle cx="3" cy="-10" r="1.3"/><path d="M-3 -6 q3 2.5 6 0" stroke="#212529" stroke-width="1.3" fill="none"/></g>` },

    /* ---------- scenes ---------- */
    { id: 'bg-sky', slot: 'bg', name: 'Blue sky', e: '☀️', price: 0, draw: u => `<defs>${vgrad(u + 'b', [[0, '#a5d8ff'], [1, '#e7f5ff']])}</defs><rect width="120" height="150" fill="url(#${u}b)"/><circle cx="99" cy="20" r="9" fill="#ffd43b"/><g fill="#fff"><ellipse cx="24" cy="24" rx="12" ry="5"/><ellipse cx="32" cy="20" rx="8" ry="5"/></g><path d="M0 132 Q60 122 120 132 V150 H0Z" fill="#8ce99a"/>` },
    { id: 'bg-forest', slot: 'bg', name: 'Forest path', e: '🌲', price: 30, draw: u => `<defs>${vgrad(u + 'b', [[0, '#d3f9d8'], [1, '#b2f2bb']])}</defs><rect width="120" height="150" fill="url(#${u}b)"/><g fill="#2b8a3e">${[[8, 70], [24, 58], [100, 62], [114, 74], [40, 80], [84, 82]].map(([x, y]) => `<path d="M${x} ${y} l12 ${140 - y - 10} h-24z"/>`).join('')}</g><path d="M0 132 Q60 124 120 132 V150 H0Z" fill="#69db7c"/>` },
    { id: 'bg-sunset', slot: 'bg', name: 'Sunset', e: '🌅', price: 40, draw: u => `<defs>${vgrad(u + 'b', [[0, '#7048e8'], [.5, '#f783ac'], [1, '#ffa94d']])}</defs><rect width="120" height="150" fill="url(#${u}b)"/><circle cx="88" cy="112" r="20" fill="#ffd43b" opacity=".9"/><path d="M0 130 Q40 118 80 128 Q104 124 120 130 V150 H0Z" fill="#5c940d"/>` },
    { id: 'bg-night', slot: 'bg', name: 'Starry night', e: '🌙', price: 50, draw: u => `<defs>${vgrad(u + 'b', [[0, '#10163a'], [1, '#364fc7']])}</defs><rect width="120" height="150" fill="url(#${u}b)"/><g fill="#fff">${[[12, 14], [30, 34], [52, 10], [78, 30], [108, 50], [16, 66], [102, 86], [64, 22]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1 : 1.6}"/>`).join('')}</g><circle cx="96" cy="22" r="10" fill="#fff3bf"/><circle cx="101" cy="18" r="9" fill="#1b2560"/><path d="M0 132 Q60 124 120 132 V150 H0Z" fill="#2b8a3e"/>` },
    { id: 'bg-peak', slot: 'bg', name: 'Snowy peaks', e: '🏔️', price: 60, need: 2, draw: u => `<defs>${vgrad(u + 'b', [[0, '#74c0fc'], [1, '#e7f5ff']])}</defs><rect width="120" height="150" fill="url(#${u}b)"/><polygon points="-5,134 28,56 52,100 80,36 125,126 125,134" fill="#adb5bd"/><polygon points="28,56 36,74 28,70 22,76 19,72" fill="#fff"/><polygon points="80,36 92,60 84,56 78,62 72,54" fill="#fff"/><path d="M0 132 Q60 126 120 132 V150 H0Z" fill="#f1f3f5"/>` },
    { id: 'bg-stage', slot: 'bg', name: 'Concert stage', e: '🎭', price: 80, need: 3, draw: () => `<rect width="120" height="150" fill="#2b0a14"/><polygon points="46,0 74,0 104,136 16,136" fill="#fff3bf" opacity=".22"/><path d="M0 0 H22 Q12 70 18 150 H0Z" fill="#c92a2a"/><path d="M120 0 H98 Q108 70 102 150 H120Z" fill="#c92a2a"/><path d="M6 0 Q2 70 6 150 M114 0 Q118 70 114 150" stroke="#a51111" stroke-width="3" fill="none"/><path d="M0 0 H120 V8 Q110 14 100 8 Q90 14 80 8 Q70 14 60 8 Q50 14 40 8 Q30 14 20 8 Q10 14 0 8Z" fill="#a51111"/><rect y="134" width="120" height="16" fill="#8b5a2b"/>` }
  ];
  /* ---------- MY instrument: the climber's very first piece of equipment ----------
     Every pupil picks the instrument they play, free, before the climb starts.
     It is held in the right hand (drawn before the hand, so the hand sits on top). */
  const MINE = [
    { id: 'my-flute', name: 'Flute', draw: () => `<g transform="rotate(-38 89 112)"><rect x="64" y="109.5" width="56" height="5" rx="2.5" fill="#dee2e6" stroke="#868e96" stroke-width="1"/><rect x="112" y="108.5" width="3" height="7" rx="1" fill="#adb5bd"/><g fill="#868e96"><circle cx="74" cy="112" r="1.3"/><circle cx="80" cy="112" r="1.3"/><circle cx="86" cy="112" r="1.3"/><circle cx="96" cy="112" r="1.3"/><circle cx="102" cy="112" r="1.3"/></g><ellipse cx="68" cy="112" rx="1.6" ry="1.1" fill="#495057"/></g>` },
    { id: 'my-clarinet', name: 'Clarinet', draw: () => `<g transform="rotate(14 92 106)"><rect x="90.5" y="76" width="3" height="6" rx="1" fill="#495057"/><rect x="89" y="81" width="6" height="42" rx="2" fill="#212529"/><path d="M89 122 L86 132 H98 L95 122Z" fill="#212529"/><g fill="#ced4da"><rect x="88.5" y="94" width="7" height="1.6"/><rect x="88.5" y="107" width="7" height="1.6"/><circle cx="92" cy="88" r="1.1"/><circle cx="92" cy="100" r="1.1"/><circle cx="92" cy="113" r="1.1"/><circle cx="92" cy="118" r="1.1"/></g></g>` },
    { id: 'my-sax', name: 'Saxophone', draw: () => `<path d="M90 84 L92 114 Q93 126 101 126 Q108 126 108 117 L108 110" stroke="#fab005" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="108" cy="108" rx="6.5" ry="3" fill="#f08c00"/><g fill="#e67700"><circle cx="91" cy="94" r="1.4"/><circle cx="91.5" cy="101" r="1.4"/><circle cx="92" cy="108" r="1.4"/></g><path d="M89 84 L86 80" stroke="#212529" stroke-width="3" stroke-linecap="round"/>` },
    { id: 'my-trumpet', name: 'Trumpet', draw: () => `<rect x="82" y="106" width="23" height="5" rx="2" fill="#fab005"/><g fill="#f59f00"><rect x="91" y="99" width="3" height="8"/><rect x="95" y="99" width="3" height="8"/><rect x="99" y="99" width="3" height="8"/></g><path d="M104 104 L115 98 L115 119 L104 113Z" fill="#fcc419" stroke="#f08c00" stroke-width="1"/>` },
    { id: 'my-horn', name: 'Horn', draw: () => `<circle cx="99" cy="108" r="11" stroke="#f59f00" stroke-width="3.5" fill="none"/><circle cx="99" cy="108" r="5.5" stroke="#fab005" stroke-width="2.5" fill="none"/><path d="M106 116 L112 123 Q117 129 113 133 Q107 133 104 128 L101 120Z" fill="#fcc419" stroke="#f08c00" stroke-width="1"/><ellipse cx="111" cy="130" rx="5" ry="3.5" transform="rotate(-40 111 130)" fill="#e67700"/><g fill="#adb5bd"><circle cx="93" cy="102" r="1.6"/><circle cx="96" cy="100" r="1.6"/><circle cx="99.5" cy="99.5" r="1.6"/></g>` },
    { id: 'my-trombone', name: 'Trombone', draw: () => `<path d="M76 113 H111 Q115 113 115 116.5 Q115 120 111 120 H76" stroke="#f59f00" stroke-width="2.2" fill="none"/><path d="M82 104 H101 M82 104 Q78 104 78 108 V113" stroke="#fab005" stroke-width="2.6" fill="none"/><path d="M100 101 L113 95 L113 113 L100 107Z" fill="#fcc419" stroke="#f08c00" stroke-width="1"/><rect x="90" y="111" width="2.5" height="11" fill="#e67700"/>` },
    { id: 'my-tuba', name: 'Tuba', draw: () => `<rect x="93" y="95" width="16" height="35" rx="8" fill="#fab005" stroke="#f08c00" stroke-width="1"/><path d="M94 97 L88 83 H114 L108 97Z" fill="#fcc419" stroke="#f08c00" stroke-width="1"/><ellipse cx="101" cy="83" rx="13" ry="3" fill="#e67700"/><path d="M93 116 Q86 116 86 122 Q86 128 93 128" stroke="#f59f00" stroke-width="3" fill="none"/><g fill="#adb5bd"><rect x="96" y="104" width="2.6" height="8"/><rect x="100" y="104" width="2.6" height="8"/><rect x="104" y="104" width="2.6" height="8"/></g>` },
    { id: 'my-drumkit', name: 'Drum kit', draw: () => `<path d="M112 92 V122 M108 134 L112 122 L116 134" stroke="#868e96" stroke-width="1.5" fill="none"/><ellipse cx="112" cy="92" rx="8" ry="2" fill="#fcc419" stroke="#f08c00" stroke-width="1"/><circle cx="101" cy="124" r="12" fill="#e03131"/><circle cx="101" cy="124" r="9" fill="#f8f9fa" stroke="#adb5bd"/><circle cx="101" cy="124" r="3.5" fill="#e03131"/><rect x="92" y="102" width="15" height="9" rx="2" fill="#e03131"/><ellipse cx="99.5" cy="102" rx="7.5" ry="2" fill="#f8f9fa" stroke="#adb5bd"/><path d="M89 112 L104 97" stroke="#c08a3e" stroke-width="2.5" stroke-linecap="round"/>` },
    { id: 'my-tuned', name: 'Tuned percussion', draw: () => `<path d="M84 134 L88 126 M116 134 L112 126" stroke="#495057" stroke-width="2"/><g fill="#b5651d" stroke="#7a4a24" stroke-width=".7">${[16, 14.5, 13, 11.5, 10, 8.5].map((h, i) => `<rect x="${84 + i * 5.3}" y="${126 - h}" width="4.3" height="${h}" rx="1"/>`).join('')}</g><rect x="82" y="125" width="36" height="2.5" fill="#495057"/><path d="M89 112 L104 100" stroke="#5c3a1e" stroke-width="2" stroke-linecap="round"/><circle cx="105" cy="99" r="3" fill="#e64980"/>` },
    { id: 'my-timpani', name: 'Timpani', draw: () => `<path d="M90 132 L92 124 M114 132 L112 124" stroke="#495057" stroke-width="2"/><path d="M86 112 H118 Q117 128 102 130 Q87 128 86 112Z" fill="#c47a3a" stroke="#8b5a2b" stroke-width="1"/><path d="M92 115 Q102 124 112 115" stroke="#e8a56b" stroke-width="1.5" fill="none" opacity=".8"/><ellipse cx="102" cy="112" rx="16" ry="4" fill="#f8f9fa" stroke="#adb5bd"/><path d="M89 112 L101 97" stroke="#5c3a1e" stroke-width="2" stroke-linecap="round"/><circle cx="102" cy="96" r="3.2" fill="#f1f3f5" stroke="#adb5bd"/>` }
  ].map(x => Object.assign(x, { slot: 'hand', price: 0, mine: true, floor: ['my-drumkit', 'my-tuned', 'my-timpani'].includes(x.id) }));
  ITEMS.push(...MINE);
  // Shop items that are the same as a climber's own instrument are hidden for that climber.
  { const d = { 'hand-trumpet': 'my-trumpet', 'hand-sax': 'my-sax' }; ITEMS.forEach(i => { if (d[i.id]) i.dup = d[i.id]; }); }
  ITEMS.forEach(i => { i.price = i.price || 0; i.need = i.need || 0; });
  // A small picture of just the instrument (for buttons and the kit bag).
  const icon = (x, w = 48) => `<svg class="inst-icon" viewBox="62 74 60 64" width="${w}" height="${Math.round(w * 64 / 60)}" aria-hidden="true">${x.draw('ic' + (++uid))}</svg>`;
  /* ---------- GEAR earned on the climb (camps, checkpoints, side trails) ----------
     Worn from the kit bag, free. Keyed by the gear's name. Slots: hat, face, neck, top, back, pet, plus
     feet (boots) and carry (held in the left hand – the right hand holds the pupil's instrument). */
  const SHOP = id => ITEMS.find(i => i.id === id);
  const emo = (e, x, y, size) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central">${e}</text>`;
  const held = e => ({ slot: 'carry', draw: () => emo(e, 37, 117, 15) });
  const onBack = e => ({ slot: 'back', behind: () => emo(e, 93, 90, 26) });
  const GEAR_LOOK = {
    'Walking boots': { slot: 'feet', draw: () => `<rect x="41" y="122" width="19" height="15" rx="4" fill="#6b3f1d"/><rect x="60" y="122" width="19" height="15" rx="4" fill="#6b3f1d"/><path d="M45 126 h9 M45 130 h9 M64 126 h9 M64 130 h9" stroke="#f1c27d" stroke-width="1.4"/><rect x="40" y="134" width="21" height="4" rx="2" fill="#343a40"/><rect x="59" y="134" width="21" height="4" rx="2" fill="#343a40"/>` },
    'Crampons': { slot: 'feet', draw: () => `<rect x="41" y="124" width="19" height="13" rx="4" fill="#6b3f1d"/><rect x="60" y="124" width="19" height="13" rx="4" fill="#6b3f1d"/><path d="M41 137 l2.5 5 l2.5 -5 l2.5 5 l2.5 -5 l2.5 5 l2.5 -5 l2.5 5 M60 137 l2.5 5 l2.5 -5 l2.5 5 l2.5 -5 l2.5 5 l2.5 -5 l2.5 5" stroke="#868e96" stroke-width="1.6" fill="none"/>` },
    'Head torch': { slot: 'hat', draw: () => `<path d="M60 36 L46 10 L74 10Z" fill="#fff3bf" opacity=".6"/><path d="M39 44 Q60 34 81 44" stroke="#343a40" stroke-width="4" fill="none"/><rect x="54" y="33" width="12" height="9" rx="2" fill="#495057"/><circle cx="60" cy="37.5" r="3.2" fill="#ffe066"/>` },
    'Climbing helmet': { slot: 'hat', like: 'hat-helmet' },
    'Headphones': { slot: 'hat', like: 'hat-phones' },
    'Snow goggles': { slot: 'face', like: 'face-goggles' },
    'Sunglasses': { slot: 'face', like: 'face-shades' },
    'Woolly scarf': { slot: 'neck', like: 'neck-scarf' },
    'Composer’s medal': { slot: 'neck', like: 'neck-medal' },
    'Waterproof jacket': { slot: 'top', col: '#0b7285', dark: '#e3fafc', sw: '#0b7285', extra: () => `<path d="M45 78 Q60 70 75 78" stroke="#095c6b" stroke-width="4" fill="none"/><rect x="44" y="94" width="10" height="7" rx="2" fill="#095c6b"/><rect x="66" y="94" width="10" height="7" rx="2" fill="#095c6b"/>` },
    'Backpack': { slot: 'back', like: 'back-pack' },
    'Climbing rope': { slot: 'back', like: 'back-rope' },
    'Summit flag': { slot: 'back', behind: () => `<line x1="90" y1="34" x2="84" y2="104" stroke="#495057" stroke-width="2.5" stroke-linecap="round"/><path d="M90 35 L112 41 L89 49Z" fill="#e03131"/>` },
    'Tent': onBack('⛺'), 'Ice ladder': onBack('🪜'), 'Rescue sledge': onBack('🛷'),
    'Parrot pal': { slot: 'pet', draw: () => emo('🦜', 0, -6, 24) },
    'Warm gloves': { slot: 'carry', over: true, draw: () => `<g fill="#c92a2a"><circle cx="31" cy="112" r="6.3"/><circle cx="89" cy="112" r="6.3"/><rect x="25.5" y="104" width="11" height="4" rx="2" fill="#f8f9fa"/><rect x="83.5" y="104" width="11" height="4" rx="2" fill="#f8f9fa"/></g>` },
    'Altimeter watch': { slot: 'carry', over: true, draw: () => `<rect x="26" y="102.5" width="11" height="6" rx="2" fill="#212529" transform="rotate(8 31 105)"/><circle cx="31.5" cy="105.5" r="2.2" fill="#74c0fc"/>` }
  };
  ['Trail map', 'Pickaxe', 'Telescope', 'Energy bar', 'Carabiner', 'Lantern', 'Stopwatch', 'Ice hook', 'Two-way radio', 'Summit camera', 'Flask of cocoa',
   'Band folder', 'Tuning fork', 'Signal drum', 'Pencil case', 'Echo shell', 'Alpine horn', 'Summit bell', 'Composer’s notebook', 'Song scroll', 'Fountain pen', 'Compass', 'Lightning badge', 'Speed-reading medal'].forEach(n => { GEAR_LOOK[n] = { slot: 'carry', held: true }; });
  // make a wearable item for a piece of gear (e = its emoji)
  function gearItem(name, e) {
    const L = GEAR_LOOK[name]; if (!L) return null;
    const id = 'gear-' + name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '');
    if (BY[id]) return BY[id];
    const like = L.like && SHOP(L.like);
    const it = Object.assign({ id, name, e, gear: true, price: 0, need: 0 }, like ? { draw: like.draw, behind: like.behind, front: like.front, col: like.col, dark: like.dark } : {}, L.held ? held(e) : {}, L, { slot: L.slot });
    delete it.like; delete it.held;
    ITEMS.push(it); BY[id] = it; return it;
  }
  const BY = Object.fromEntries(ITEMS.map(i => [i.id, i]));

  function hairFront(style, c) {
    const cap = `<path d="M39 50 Q37 27 60 27 Q83 27 81 50 Q77 38 60 37 Q45 37 39 50Z" fill="${c}"/>`;
    if (style === 'curly') return `<g fill="${c}">${[[40, 47], [42, 38], [48, 31], [56, 28], [64, 28], [72, 31], [78, 38], [80, 47]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join('')}</g>`;
    if (style === 'bun') return `<circle cx="60" cy="24" r="8" fill="${c}"/>` + cap;
    if (style === 'spiky') return `<path d="M38 50 L39 34 L46 38 L48 25 L55 33 L60 20 L65 33 L72 25 L74 38 L81 34 L82 50 Q74 38 60 38 Q46 38 38 50Z" fill="${c}"/>`;
    if (style === 'buzz') return `<path d="M40 46 Q40 29 60 29 Q80 29 80 46 Q71 36 60 36 Q49 36 40 46Z" fill="${c}" opacity=".85"/>`;
    return cap; // short and long
  }

  /* ---------- Playing poses for the band picture ----------
     L and R are where the left and right hands go; the arms are drawn from the shoulders to them.
     wind = puffed cheeks; sticks = [x1,y1,x2,y2] for each hand (percussion), which hit in time. */
  const stick = (x1, y1, x2, y2, head) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#5c3a1e" stroke-width="2.2" stroke-linecap="round"/>${head ? `<circle cx="${x2}" cy="${y2}" r="${head[0]}" fill="${head[1]}" stroke="#868e96" stroke-width=".8"/>` : ''}`;
  const PLAY = {
    'my-flute': { wind: 1, L: [72, 63], R: [100, 59], draw: () => `<g transform="rotate(-6 56 63)"><rect x="46" y="60.5" width="68" height="5" rx="2.5" fill="#dee2e6" stroke="#868e96" stroke-width="1"/><ellipse cx="58" cy="61" rx="3" ry="1.6" fill="#adb5bd"/><g fill="#868e96"><circle cx="76" cy="63" r="1.3"/><circle cx="82" cy="63" r="1.3"/><circle cx="88" cy="63" r="1.3"/><circle cx="98" cy="63" r="1.3"/><circle cx="104" cy="63" r="1.3"/></g></g>` },
    'my-clarinet': { wind: 1, L: [63, 81], R: [66, 100], draw: () => `<g transform="rotate(-8 60 61)"><rect x="58" y="58" width="4" height="6" rx="1" fill="#495057"/><rect x="57" y="63" width="6" height="48" rx="2" fill="#212529"/><path d="M57 110 L54 122 H66 L63 110Z" fill="#212529"/><g fill="#ced4da"><rect x="56.5" y="76" width="7" height="1.6"/><rect x="56.5" y="92" width="7" height="1.6"/><circle cx="60" cy="84" r="1.1"/><circle cx="60" cy="100" r="1.1"/></g></g>` },
    'my-sax': { wind: 1, L: [70, 80], R: [73, 100], draw: () => `<path d="M60 62 L65 66 L68 70" stroke="#e67700" stroke-width="2.5" fill="none"/><path d="M68 70 L72 104 Q74 122 86 120 Q94 118 94 108 L94 100" stroke="#fab005" stroke-width="8" fill="none" stroke-linecap="round"/><ellipse cx="94" cy="98" rx="7" ry="3.2" fill="#f08c00"/><g fill="#e67700"><circle cx="70" cy="84" r="1.4"/><circle cx="71" cy="91" r="1.4"/><circle cx="72" cy="98" r="1.4"/></g><path d="M58.5 60.5 L61 63" stroke="#212529" stroke-width="3" stroke-linecap="round"/>` },
    'my-trumpet': { wind: 1, L: [72, 65], R: [80, 54], draw: () => `<rect x="60" y="59" width="34" height="5" rx="2" fill="#fab005"/><g fill="#f59f00"><rect x="74" y="51" width="3" height="9"/><rect x="78" y="51" width="3" height="9"/><rect x="82" y="51" width="3" height="9"/></g><path d="M93 56 L108 49 L108 74 L93 67Z" fill="#fcc419" stroke="#f08c00" stroke-width="1"/>` },
    'my-horn': { wind: 1, L: [77, 70], R: [95, 99], draw: () => `<path d="M61 62 Q70 64 74 70" stroke="#f59f00" stroke-width="2.5" fill="none"/><circle cx="82" cy="78" r="11" stroke="#f59f00" stroke-width="3.5" fill="none"/><circle cx="82" cy="78" r="5.5" stroke="#fab005" stroke-width="2.5" fill="none"/><path d="M88 86 L96 94 Q101 100 97 104 Q91 104 88 99 L85 91Z" fill="#fcc419" stroke="#f08c00" stroke-width="1"/><g fill="#adb5bd"><circle cx="76" cy="72" r="1.6"/><circle cx="79" cy="70" r="1.6"/></g>` },
    'my-trombone': { wind: 1, L: [72, 60], R: [108, 69], draw: () => `<path d="M62 64 H112 Q116 64 116 67.5 Q116 71 112 71 H70" stroke="#f59f00" stroke-width="2.2" fill="none"/><path d="M74 64 Q70 56 76 54 H90" stroke="#fab005" stroke-width="2.6" fill="none"/><path d="M89 51 L104 44 L104 64 L89 57Z" fill="#fcc419" stroke="#f08c00" stroke-width="1"/>` },
    'my-tuba': { wind: 1, L: [66, 100], R: [76, 86], draw: () => `<path d="M62 62 Q70 64 72 74" stroke="#f59f00" stroke-width="3" fill="none"/><rect x="88" y="54" width="12" height="26" fill="#fab005"/><path d="M86 56 L82 38 H110 L104 56Z" fill="#fcc419" stroke="#f08c00" stroke-width="1"/><ellipse cx="96" cy="38" rx="14" ry="3" fill="#e67700"/><rect x="64" y="74" width="30" height="44" rx="13" fill="#fab005" stroke="#f08c00" stroke-width="1"/><g fill="#adb5bd"><rect x="70" y="84" width="2.6" height="9"/><rect x="74" y="84" width="2.6" height="9"/><rect x="78" y="84" width="2.6" height="9"/></g>` },
    'my-drumkit': { L: [48, 94], R: [74, 94], sticks: [[42, 87, 58, 104], [80, 87, 62, 104]], draw: () => `<path d="M98 84 V134" stroke="#868e96" stroke-width="1.5"/><ellipse cx="98" cy="84" rx="11" ry="2.5" fill="#fcc419" stroke="#f08c00"/><path d="M50 118 L46 134 M70 118 L74 134 M60 118 V134" stroke="#868e96" stroke-width="1.5"/><rect x="44" y="104" width="32" height="12" fill="#e03131"/><path d="M44 107 L50 114 L56 107 L62 114 L68 107 L76 114" stroke="#fff" stroke-width="1.2" fill="none"/><ellipse cx="60" cy="116" rx="16" ry="3.5" fill="#c92a2a"/><ellipse cx="60" cy="104" rx="16" ry="3.5" fill="#f8f9fa" stroke="#adb5bd"/>` },
    'my-tuned': { L: [46, 96], R: [74, 96], sticks: [[40, 89, 53, 106, [3, '#e64980']], [80, 89, 67, 106, [3, '#e64980']]], draw: () => `<path d="M36 113 L32 134 M84 113 L88 134" stroke="#495057" stroke-width="2"/><g fill="#b5651d" stroke="#7a4a24" stroke-width=".6">${[10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5].map((h, i) => `<rect x="${32 + i * 7}" y="${110 - h}" width="6" height="${h}" rx="1"/>`).join('')}</g><rect x="30" y="110" width="60" height="3" fill="#495057"/>` },
    'my-timpani': { L: [46, 94], R: [74, 94], sticks: [[40, 87, 52, 104, [3.4, '#ffe8cc']], [80, 87, 68, 104, [3.4, '#ffe8cc']]], draw: () => `<path d="M46 126 L43 136 M74 126 L77 136" stroke="#495057" stroke-width="2"/><path d="M40 108 H80 Q79 126 60 128 Q41 126 40 108Z" fill="#c47a3a" stroke="#8b5a2b" stroke-width="1"/><ellipse cx="60" cy="108" rx="20" ry="4.5" fill="#f8f9fa" stroke="#adb5bd"/>` }
  };
  // An arm from a shoulder to a hand point (with anything the hand holds), as a group that can move from the shoulder.
  function armTo(sx, sy, [hx, hy], fill, skin, cls, holds = '') {
    const dx = hx - sx, dy = hy - sy, len = Math.max(8, Math.hypot(dx, dy)), ang = Math.atan2(-dx, dy) * 180 / Math.PI;
    return `<g class="arm ${cls}"><rect x="${sx - 6}" y="${sy}" width="12" height="${len.toFixed(1)}" rx="6" fill="${fill}" transform="rotate(${ang.toFixed(1)} ${sx} ${sy})"/>${holds}<circle cx="${hx}" cy="${hy}" r="5" fill="${skin}"/></g>`;
  }

  // The SVG contents (no outer <svg>), so it can be placed inside another SVG such as the mountain map.
  function inner(av, o = {}) {
    av = Object.assign(DEFAULT(), av || {});
    const u = 'av' + (++uid);
    const part = slot => { const x = av[slot] && BY[av[slot]]; return x && x.slot === slot ? x : null; };
    const skin = SKIN[av.skin] || SKIN[1], hc = HAIR_COL[av.hairCol] || HAIR_COL[1];
    const top = part('top') || BY['top-red'];
    const back = part('back'), hat = part('hat'), face = part('face'), neck = part('neck'), hand = part('hand'), feet = part('feet'), carry = part('carry');
    const pet = o.pet === false ? null : part('pet');
    const P = o.play && hand && PLAY[hand.id];   // drawn playing their instrument (band picture)
    const fill = top.grad ? `url(#${u}t)` : top.col;
    let s = top.grad ? `<defs>${top.grad(u + 't')}</defs>` : '';
    if (o.bg !== false) s += `<defs><clipPath id="${u}c"><rect width="120" height="150" rx="14"/></clipPath></defs><g clip-path="url(#${u}c)">${(part('bg') || BY['bg-sky']).draw(u)}</g>`;
    if (back && back.behind) s += back.behind(u);
    if (av.hair === 'long') s += `<path d="M37 48 Q35 25 60 25 Q85 25 83 48 L87 90 Q60 97 33 90Z" fill="${hc}"/>`;
    s += `<rect x="47" y="106" width="11" height="26" rx="4" fill="#34405e"/><rect x="62" y="106" width="11" height="26" rx="4" fill="#34405e"/>
      <rect x="43" y="128" width="16" height="9" rx="4" fill="#7a4a24"/><rect x="61" y="128" width="16" height="9" rx="4" fill="#7a4a24"/>
      ${o.conduct || P ? '' : `<rect x="29" y="80" width="12" height="31" rx="6" fill="${fill}" transform="rotate(8 35 80)"/><rect x="79" y="80" width="12" height="31" rx="6" fill="${fill}" transform="rotate(-8 85 80)"/>`}
      <rect x="55" y="66" width="10" height="14" rx="3" fill="${skin}"/><rect x="39" y="76" width="42" height="38" rx="12" fill="${fill}"/>
      <line x1="60" y1="80" x2="60" y2="112" stroke="${top.dark || 'rgba(0,0,0,.25)'}" stroke-width="2"/>`;
    if (feet && !P) s += feet.draw(u);
    if (top.extra) s += top.extra(u);
    if (back && back.front) s += back.front(u);
    if (neck) s += neck.draw(u);
    if (pet && !P && !o.conduct) s += `<g transform="translate(17 127)">${pet.draw(u)}</g>`;
    if (P) {
      // arms and instrument are drawn last, in front of the face
    } else if (o.conduct) {
      if (hand && hand.floor) s += hand.draw(u);
      s += `<g class="arm arm-l"><rect x="29" y="80" width="12" height="31" rx="6" fill="${fill}" transform="rotate(8 35 80)"/><circle cx="31" cy="112" r="5" fill="${skin}"/></g><g class="arm arm-r"><rect x="79" y="80" width="12" height="31" rx="6" fill="${fill}" transform="rotate(-8 85 80)"/>${hand && !hand.floor ? hand.draw(u) : ''}<circle cx="89" cy="112" r="5" fill="${skin}"/></g>`;
    } else {
      if (hand) s += hand.draw(u);
      if (carry && !carry.over) s += carry.draw(u);
      s += `<circle cx="31" cy="112" r="5" fill="${skin}"/><circle cx="89" cy="112" r="5" fill="${skin}"/>`;
      if (carry && carry.over) s += carry.draw(u);
    }
    s += `
      <circle cx="39.5" cy="52" r="4.5" fill="${skin}"/><circle cx="80.5" cy="52" r="4.5" fill="${skin}"/><circle cx="60" cy="50" r="21" fill="${skin}"/>
      <circle cx="52" cy="52" r="2.7" fill="#212529"/><circle cx="68" cy="52" r="2.7" fill="#212529"/><circle cx="53" cy="51" r=".9" fill="#fff"/><circle cx="69" cy="51" r=".9" fill="#fff"/>
      <path d="M53 60 Q60 66 67 60" stroke="#212529" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    s += hairFront(av.hair, hc);
    if (face) s += face.draw(u);
    if (hat) s += hat.draw(u);
    if (P) {
      if (P.wind) s += `<g class="puff"><circle cx="47.5" cy="61" r="5.5" fill="${skin}" stroke="rgba(0,0,0,.15)"/><circle cx="72.5" cy="61" r="5.5" fill="${skin}" stroke="rgba(0,0,0,.15)"/></g>`;
      s += P.draw(u);
      const st = P.sticks || [];
      s += armTo(35, 80, P.L, fill, skin, P.sticks ? 'arm-l hit' : 'arm-l', st[0] ? stick(...st[0]) : '') + armTo(85, 80, P.R, fill, skin, P.sticks ? 'arm-r hit' : 'arm-r', st[1] ? stick(...st[1]) : '');
    }
    if (pet && (P || o.conduct)) s += `<g transform="translate(17 127)">${pet.draw(u)}</g>`;
    return s;
  }
  function svg(av, o = {}) {
    return `<svg class="avatar ${o.cls || ''}" viewBox="0 0 120 150" ${o.w ? `width="${o.w}" height="${Math.round(o.w * 1.25)}"` : ''} role="img" aria-label="${o.label || 'Your climber'}">${inner(av, o)}</svg>`;
  }
  /* ---------- The concert picture at the end of each level ----------
     The climber (with their own look and instrument) plays in an ensemble that
     grows level by level, up to a full wind band at the summit. 'ME' marks the climber. */
  const BANDS = {
    1: { name: 'Trio', rows: [{ w: 150, y: 300, list: ['my-flute', 'ME', 'my-trumpet'] }] },
    2: { name: 'Junior Band', rows: [{ w: 100, y: 226, g: 0.99, list: ['my-trumpet', 'my-horn', 'my-trombone', 'my-tuba'] }, { w: 112, y: 322, g: 0.88, list: ['my-clarinet', 'my-flute', 'ME', 'my-sax', 'my-clarinet'] }] },
    3: { name: 'Senior Band', uniform: true, rows: [{ w: 82, y: 224, list: ['my-timpani', 'my-trumpet', 'my-trombone', 'my-tuba', 'my-trumpet', 'my-drumkit'] }, { w: 98, y: 320, list: ['my-flute', 'my-clarinet', 'my-sax', 'ME', 'my-clarinet', 'my-horn', 'my-flute'] }] },
    4: { name: 'Full Wind Band', uniform: true, rows: [
      { w: 60, y: 192, list: ['my-timpani', 'my-trumpet', 'my-trumpet', 'my-trumpet', 'my-trombone', 'my-trombone', 'my-trombone', 'my-tuba', 'my-tuba', 'my-drumkit'] },
      { w: 70, y: 254, list: ['my-tuned', 'my-sax', 'my-sax', 'my-sax', 'my-horn', 'my-horn', 'my-horn', 'my-horn', 'my-clarinet', 'my-tuned'] },
      { w: 76, y: 330, list: ['my-flute', 'my-flute', 'my-clarinet', 'my-clarinet', 'ME', 'my-clarinet', 'my-clarinet', 'my-flute', 'my-flute'] }] }
  };
  const TOPS = ['top-red', 'top-blue', 'top-green', 'top-purple', 'top-orange', 'top-pink'];
  /* Where on the mountain each concert happens. back = behind the band, ground = the tiers
     the rows stand on (back to front), edge = the lip of each tier, front = scenery in front. */
  const pine = (x, base, h, c) => { let t = `<rect x="${x - 4}" y="${base - h * 0.25}" width="8" height="${h * 0.25}" fill="#6b4226"/>`; for (let i = 0; i < 3; i++) { const y = base - h * 0.2 - i * h * 0.2, hw = h * (0.32 - i * 0.07); t += `<polygon points="${x - hw},${y} ${x},${y - h * 0.38} ${x + hw},${y}" fill="${c}"/>`; } return t; };
  const SCENES = {
    1: { // Base Camp: tents, campfire and the whole mountain still to climb
      back: u => `<defs>${vgrad(u + 'w', [[0, '#4dabf7'], [1, '#d0ebff']], 0, 290)}</defs><rect width="640" height="360" fill="url(#${u}w)"/>
        <circle cx="560" cy="58" r="22" fill="#ffd43b"/><g fill="#fff" opacity=".9"><ellipse cx="96" cy="52" rx="30" ry="10"/><ellipse cx="120" cy="45" rx="20" ry="10"/><ellipse cx="450" cy="84" rx="26" ry="8"/></g>
        <polygon points="-20,290 110,150 250,290" fill="#adb5bd"/><polygon points="390,290 540,128 690,290" fill="#adb5bd"/>
        <polygon points="110,290 320,40 530,290" fill="#868e96"/><polygon points="320,40 354,100 337,93 322,108 306,92 287,100" fill="#fff"/>
        <path d="M320 40 V20" stroke="#495057" stroke-width="2"/><polygon points="320,20 337,25 320,30" fill="#e03131"/>
        <polygon points="30,290 90,206 150,290" fill="#f76707"/><polygon points="90,206 77,290 103,290" fill="#a5440b"/>
        <polygon points="492,290 552,210 612,290" fill="#2f9e44"/><polygon points="552,210 539,290 565,290" fill="#1b5e20"/>`,
      ground: ['#69db7c'], edge: '#51cf66',
      front: () => `<g transform="translate(78 336)"><rect x="-20" y="-4" width="40" height="7" rx="3" fill="#8b5a2b" transform="rotate(18)"/><rect x="-20" y="-4" width="40" height="7" rx="3" fill="#6b4226" transform="rotate(-18)"/>
        <path d="M-12 -2 Q-14 -20 -4 -32 Q-2 -20 4 -26 Q2 -14 12 -22 Q14 -8 12 -2Z" fill="#f76707"/><path d="M-6 -2 Q-6 -14 0 -22 Q2 -12 6 -14 Q7 -6 6 -2Z" fill="#ffd43b"/></g>
        <g stroke="#2b8a3e" stroke-width="2" fill="none"><path d="M560 352 l-4 -10 M564 352 l0 -12 M568 352 l4 -10"/><path d="M150 356 l-3 -8 M153 356 l0 -10 M156 356 l3 -8"/></g>`
    },
    2: { // Forest Path: a sunny clearing among the pines
      back: u => `<defs>${vgrad(u + 'w', [[0, '#c3fae8'], [1, '#ebfbee']], 0, 220)}</defs><rect width="640" height="360" fill="url(#${u}w)"/>
        <g opacity=".5">${Array.from({ length: 20 }, (_, i) => pine(-10 + i * 35, 214, 90 + (i * 37) % 50, '#2f9e44')).join('')}</g>
        ${Array.from({ length: 14 }, (_, i) => pine(10 + i * 48, 216, 120 + (i * 53) % 60, '#2b8a3e')).join('')}
        <polygon points="60,0 120,0 290,212 220,212" fill="#fff9db" opacity=".35"/><polygon points="200,0 236,0 400,212 350,212" fill="#fff9db" opacity=".3"/>`,
      ground: ['#8ce99a', '#69db7c'], edge: '#b2f2bb',
      front: () => `${pine(-4, 368, 300, '#1b5e20')}${pine(644, 368, 300, '#1b5e20')}
        <g><rect x="92" y="340" width="5" height="10" fill="#f8f9fa"/><path d="M84 341 Q94 326 105 341Z" fill="#e03131"/><circle cx="91" cy="336" r="1.6" fill="#fff"/><circle cx="98" cy="338" r="1.3" fill="#fff"/></g>
        <g fill="#fcc419"><circle cx="540" cy="344" r="3"/><circle cx="556" cy="350" r="3"/></g><g fill="#e64980"><circle cx="530" cy="352" r="3"/></g>`
    },
    3: { // Ridge Trail: rocky ledges at sunset
      back: u => `<defs>${vgrad(u + 'w', [[0, '#5f3dc4'], [0.55, '#f783ac'], [1, '#ffc078']], 0, 230)}</defs><rect width="640" height="360" fill="url(#${u}w)"/>
        <circle cx="585" cy="132" r="26" fill="#ffd43b" opacity=".95"/>
        <polygon points="0,214 50,150 110,188 190,112 270,176 350,104 430,168 510,124 590,176 640,150 640,230 0,230" fill="#7048e8" opacity=".55"/>
        <polygon points="0,222 80,176 160,208 250,160 330,200 420,166 520,206 600,178 640,196 640,230 0,230" fill="#5f3dc4" opacity=".75"/>`,
      ground: ['#a8957f', '#8c7b6b'], edge: '#cbb9a3',
      front: () => `<g fill="#6f6257"><ellipse cx="40" cy="346" rx="44" ry="22"/><ellipse cx="606" cy="344" rx="46" ry="24"/></g><g fill="#857669"><ellipse cx="80" cy="352" rx="24" ry="12"/></g>
        <g fill="#adb5bd" stroke="#868e96"><ellipse cx="618" cy="324" rx="14" ry="6"/><ellipse cx="618" cy="314" rx="10" ry="5"/><ellipse cx="618" cy="306" rx="6" ry="4"/></g>`
    },
    4: { // The Summit: snow, the summit flag, and clouds below
      back: u => `<defs>${vgrad(u + 'w', [[0, '#1864ab'], [1, '#a5d8ff']], 0, 190)}</defs><rect width="640" height="360" fill="url(#${u}w)"/>
        <circle cx="86" cy="50" r="34" fill="#fff3bf" opacity=".35"/><circle cx="86" cy="50" r="20" fill="#fff3bf"/>
        <polygon points="440,180 480,130 520,180" fill="#868e96"/><polygon points="480,130 490,146 480,142 471,148" fill="#fff"/><polygon points="100,182 130,146 160,182" fill="#868e96"/><polygon points="130,146 138,158 130,155 123,159" fill="#fff"/>
        <g fill="#fff" opacity=".95">${Array.from({ length: 12 }, (_, i) => `<ellipse cx="${i * 58}" cy="${180 + (i % 3) * 3}" rx="44" ry="14"/>`).join('')}</g>
        <path d="M610 178 V96" stroke="#495057" stroke-width="3"/><path d="M610 98 Q628 92 640 100 L640 120 Q628 112 610 118Z" fill="#e03131"/>`,
      ground: ['#dee2e6', '#e9ecef', '#f8f9fa'], edge: '#ffffff',
      front: () => `<g fill="#fff"><ellipse cx="30" cy="352" rx="60" ry="18"/><ellipse cx="616" cy="350" rx="60" ry="20"/></g>
        <g fill="#fff">${[[540, 40], [580, 76], [180, 104], [420, 96]].map(([x, y]) => `<polygon points="${x},${y - 5} ${x + 1.5},${y - 1.5} ${x + 5},${y} ${x + 1.5},${y + 1.5} ${x},${y + 5} ${x - 1.5},${y + 1.5} ${x - 5},${y} ${x - 1.5},${y - 1.5}"/>`).join('')}</g>`
    }
  };
  // A little plane towing a "well done" banner across the sky (it flies while the music plays).
  function plane(n) {
    const msg = `Well done! You reached Level ${n}!`, bw = 250;
    return `<g transform="translate(150 32)"><g class="fly">
      <path d="M44 0 Q52 -1 60 -2 M44 0 Q52 1 60 2" stroke="#495057" stroke-width="1" fill="none"/>
      <path d="M60 -15 H${60 + bw} Q${66 + bw} -8 ${60 + bw} 0 Q${66 + bw} 8 ${60 + bw} 15 H60 Q64 0 60 -15Z" fill="#fff" stroke="#e03131" stroke-width="2"/>
      <text x="${60 + bw / 2}" y="5.5" text-anchor="middle" font-size="15" font-weight="800" font-family="Arial, sans-serif" fill="#c92a2a">${msg}</text>
      <path d="M34 -3 L44 -16 L48 -16 L44 -1Z" fill="#c92a2a"/><path d="M36 2 L46 6 L44 2Z" fill="#a51111"/>
      <ellipse cx="22" cy="0" rx="23" ry="7.5" fill="#e03131"/><path d="M12 2 L26 2 L32 12 L24 12Z" fill="#a51111"/>
      <path d="M8 -6 Q14 -12 20 -6Z" fill="#a5d8ff" stroke="#495057" stroke-width=".8"/>
      <circle cx="0" cy="0" r="3" fill="#495057"/><ellipse class="prop" cx="-1" cy="0" rx="1.6" ry="11" fill="#495057" opacity=".75"/></g></g>`;
  }
  function ensemble(av, n, seed = 1) {
    const B = BANDS[n], W = 640, H = 360, u = 'en' + (++uid);
    let r = ((seed | 0) * 7919 + n * 104729) >>> 0;
    const rnd = () => (r = (Math.imul(r, 1103515245) + 12345) >>> 0) / 4294967296, pick = a => a[Math.floor(rnd() * a.length)];
    const SC = SCENES[n];
    let s = `<svg class="band" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your climber playing in the ${B.name} at ${['', 'Base Camp', 'the Forest Path', 'the Ridge Trail', 'the Summit'][n]}">
      <defs><radialGradient id="${u}s"><stop offset="0" stop-color="#fff9db" stop-opacity=".8"/><stop offset="1" stop-color="#fff9db" stop-opacity="0"/></radialGradient></defs>${SC.back(u)}${plane(n)}`;
    let me = null, label = '';
    B.rows.forEach((row, ri) => {
      const ry = row.y - 14;
      s += `<rect x="0" y="${ry}" width="${W}" height="${H - ry}" fill="${SC.ground[ri] || SC.ground[SC.ground.length - 1]}"/><rect x="0" y="${ry}" width="${W}" height="3" fill="${SC.edge}" opacity=".6"/>`;
      const k = row.list.length, gap = row.w * (row.g || 0.8), x0 = W / 2 - (k - 1) * gap / 2;
      row.list.forEach((inst, i) => {
        const isMe = inst === 'ME', w = isMe ? row.w * 1.12 : row.w, h = w * 1.25;
        const cx = x0 + i * gap, dx = (cx - W / 2) / (W / 2), y = row.y + 10 * dx * dx, top = y - h * 0.913;
        const look = isMe ? Object.assign({}, av) : { skin: Math.floor(rnd() * 6), hair: pick(HAIR).id, hairCol: Math.floor(rnd() * 6), top: B.uniform ? 'top-band' : pick(TOPS), face: rnd() < 0.15 ? 'face-glasses' : null, hat: null, neck: null, back: null, hand: inst, pet: null };
        if (isMe) {
          s += `<ellipse cx="${cx}" cy="${y}" rx="${w * 0.6}" ry="${w * 0.12}" fill="url(#${u}s)"/>`;
          label = `<g><rect x="${cx - 26}" y="${y + 4}" width="52" height="18" rx="9" fill="#fcc419" stroke="#f08c00"/><text x="${cx}" y="${y + 17.5}" text-anchor="middle" font-size="12" font-weight="800" font-family="Arial, sans-serif" fill="#212529">★ You</text></g>`;
        }
        s += `<g class="pl${isMe ? ' me' : ''}" style="animation-delay:-${(rnd() * 0.8).toFixed(2)}s"><svg x="${(cx - w / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="0 0 120 150" overflow="visible">${inner(look, { bg: false, pet: false, conduct: isMe, play: !isMe })}</svg></g>`;
      });
    });
    s += SC.front(u);
    return s + label + '</svg>';
  }

  return { SKIN, HAIR_COL, HAIR, SLOTS, ITEMS, BY, MINE, BANDS, DEFAULT, inner, svg, icon, ensemble, gearItem };
})();
