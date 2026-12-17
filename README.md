# The Musical Mountain Climb (app)

A pupil app based on the *Musical Mountain Climb* logbook (Base Camp → Forest Path → Ridge Trail → The Summit), taking pupils up to SQA National 5 Music level. Theory and aural (listening) camps, scaffolded help, gear to collect, and a checkpoint (Unit test) at the end of every level.

## How pupils use it
- **Mountain**: the map and route. Each level has camps (stages). Camps unlock one at a time.
- **At a camp**: questions are generated fresh every time. Correct on your own = 1 step up the rope; correct with help or on a second try = ½ step. Reach the target (default 10 steps) to master the camp and earn its gear.
- **Help (scaffolding)**: “🪢 Take it step by step” breaks a question into small steps (e.g. intervals: name the bottom note → name the top note → count the letters). “💡 Need a hint?” gives hints, and listening hints have example buttons (major vs minor, perfect vs imperfect cadence, “climb the scale” for intervals, beat lights for 3/4 vs 4/4).
- **Checkpoint**: 10 questions from the level, no help, 8/10 to pass. Passing gives the level gear (Backpack, Compass, Climbing rope, Summit flag) and the band milestones from the logbook (Junior Band after Level 2, Senior Band after Level 3).
- **Coins & My climber**: right answers earn coins (2 on your own, 1 with help, 1 at a camp already mastered), plus 20 for mastering a camp and 50 for passing a checkpoint (5 for passing it again). In **🧗 My climber** pupils change their look for free and spend coins on hats, glasses, jackets, scarves, backpacks, instruments, pets and scenes; some items unlock only after a level's checkpoint. Tap an item to try it on before buying. Their climber appears on the mountain map and on the rope at each camp. Pupils with progress from before coins existed get coins back for what they have already climbed. The teacher view starts with 5,000 coins for demonstrating.
- **My instrument**: the first piece of equipment. New pupils start by choosing their instrument (flute, clarinet, saxophone, trumpet, horn, trombone, tuba, drum kit, tuned percussion or timpani), free. Their climber holds it, it is first in the kit bag, and it fills in the passport's Instrument box. Change it any time from the kit bag or 🧗 My climber.
- **Concert picture & music**: passing a level's checkpoint shows the pupil's climber playing in an ensemble that grows each level – Trio, Junior Band, Senior Band, then a Full Wind Band at the summit – with a short original Austrian-style oom-pah polka (synthesised, more players each level; the tune is played in the sound of the pupil's instrument family). Each picture is set where the climber has reached: Base Camp tents, a forest clearing, a rocky ridge at sunset, the snowy summit. While the music plays the band animates in time: the other players are drawn playing (wind and brass at the mouth with puffing cheeks, percussion hitting with sticks or mallets) and the pupil's climber conducts, waving both arms. A plane tows a "Well done! You reached Level N!" banner across the sky. Kept in the kit bag with ▶ Play and 💾 Save picture (PNG). Bands are defined in `BANDS` in `src/js/avatar.js`; the music is `band()` in `src/js/audio.js`.
- **Completing a level** needs all three: the app checkpoint (8/10 or more), the **practical unit test signed off by the teacher**, and the **performance confirmed by the teacher** (both in the Logbook’s Level sign-off). Only then does the pupil get the level’s gear, band milestone and concert picture, and the next level opens. The map shows a “Teacher sign-off” row under each checkpoint.
- **Side trails** (extra activities from the paper logbook, listed under each level on the map; they open with their level and never block a checkpoint). They earn **more coins** than the compulsory camps: double coins per right answer and 50 for mastering a side-trail camp, 50 for Draw a clef / Listening corner / Call and response (6 per perfect echo), 75 for a Composer’s Camp piece. Doing **everything** on a level (every camp, checkpoint, teacher sign-off and every side trail) earns a **150-coin Trailblazer bonus** and a 🏅 badge (amounts in `COINS` in `src/js/app.js`):
  - **Composer’s Camp** for every level (composition skills): L1 2-bar rhythm riff · L2 4-bar tune on 5 notes · L3 8-bar melody on 6 notes in 3/4 or 4/4 with p/f and a repeat sign · L4 16-bar melody (C major or A minor) with a bass line. Tap-to-place notes, playback, the logbook’s composition checklist, and printing for the manuscript pages.
  - **Draw a clef** (L1 theory) – trace, then draw a treble or bass clef; the drawing is checked against the clef shape.
  - **Call and response** (aural, every level) – the app plays a call (starting note first), the pupil plays it back and the app listens through the microphone and checks the notes (any octave; nothing is recorded or sent anywhere). Notes are each instrument’s first notes: B♭ instruments & horn written C D E…, trombone & tuba concert B♭ C D…, flute, tuned percussion & saxophones G A B…; L1 3 notes, L2 5, L3 6, L4 the octave. Rhythm version (play or clap back) for drum kit/timpani or anyone. The starting note sounds first as a soft bell (“just listen”), then the call (dots light up per note), then “Your turn – play all N notes, starting on X”. Tuning leeway: Gentle ±4.5% (default), Standard ±3%, Strict ±1.75% – teacher setting in ⚙️ Settings (teacher code) or `ccLeeway` in `src/js/config.js`; heard notes snap to the nearest of the pupil’s own notes; short blips and scoops are ignored; quiet playing is picked up. Six perfect echoes earn the gear. Note sets: `ccSet()` in `src/js/trails.js`.
  - **Listening corner** (L1 aural) – YouTube searches for experts on each instrument (edit `LISTEN` in `src/js/trails.js`) and a short written response.
  - **What’s my part?** (L3 aural) – the tune, the bass “oom”, the “pah” chords and the beat in the band’s polka, and which instruments play them.
  - **Tuning game** (L4 aural) – sharp, flat or in tune against a reference note.
  - **Tricky rhythms** (L4 aural) – clap-backs with triplets, syncopation and 6/8.
- **Logbook extras**: performance diary (each level’s performances, plus others), teacher sign-off of each level’s **practical unit test** and **performance** (needs the teacher code – `teacherCode` in `src/js/config.js`, default `SUMMIT`; no code in the teacher view), teacher’s top tip each week, instrument care and band kit tailored to the pupil’s instrument (including percussion), a “Pack for the concert” game, the **5-5-10 practice timer** (drone for long tones, metronome; ticks the day after 15+ minutes), and **🖨️ Print my logbook**.
- The map uses the logbook’s colour code (blue practical, green theory, red aural, teal composition, yellow test) and shows each level’s highlights from the logbook’s route page.
- **Kit bag**: all the gear collected. **Logbook**: climber’s passport, the 5-5-10 practice tracker and the instrument checklist from the logbook.
- **Settings**: treble/bass clef, steps needed per camp, sound, progress code (to move to another device), and a teacher “unlock everything” switch.

All sounds are synthesised in the browser, so there are no audio files and it works offline. Progress is saved in the pupil’s browser only.

## Teacher view
`teacher.html` (built automatically) is the same app with every camp and checkpoint open, plus **👁 Show answer**, **💡 Show all help**, **⏭ Another question** and a camp menu (previous / next / jump). Its progress is saved separately, so it never touches a pupil's progress on the same device. Live: https://rachelplant01.github.io/musical-mountain-climb/teacher.html

## Climber codes (online progress – test stage)
Optional sign-in with a climber code + PIN so progress saves online; teacher **Class** tab to create codes and see progress. Switched off until a Supabase project is connected – see `server/README.md`.

## Levels and camps
| Level | Camps | Level gear |
|---|---|---|
| 1 Base Camp | Note values 🥾 · Reading the stave 🗺️ · Echo the notes 🔦 · Clap it back ⛏️ | 🎒 Backpack |
| 2 Forest Path | Beats in a bar (4/4) 🧤 · Rests & six notes 🧥 · Dynamics & signs 🥽 · Step or leap? 🔭 · Loud or quiet? ⛺ · Echo 4 notes & 2-bar rhythms 🍫 | 🧭 Compass + Junior Band |
| 3 Ridge Trail | Scales & key signatures ⛑️ · Time signatures & dotted notes 🔗 · Italian terms 🏮 · Major or minor? 🕶️ · 3 or 4 beats? 🧣 · Quavers & dotted rhythms ⏱️ | 🪢 Climbing rope + Senior Band |
| 4 The Summit | Tones, semitones & accidentals 🪝 · Intervals on the stave 🪜 · Intervals by ear 📻 · Chords & progressions 🛷 · Cadences by ear ⌚ · Simple & compound time 🧊 · Nat 5 concepts 📸 · Concepts by ear ☕ | 🚩 Summit flag (Peak Performer) |

See `docs/Curriculum map.md` for how each camp matches the logbook and the SQA N3–N5 concept and literacy lists.

## Folders
```
Musical Mountain Climb/
  index.html            THE APP – built single file (do not edit by hand)
  src/                  source: index.html, css/style.css, js/
    js/audio.js         sound engine (Web Audio)
    js/notation.js      draws staves, notes, rests, key signatures, keyboard
    js/avatar.js        the climber avatar (SVG) and the coin shop items and prices
    js/content.js       levels, camps, gear and all the question generators
    js/app.js           screens, progress, scaffolding, checkpoints
  tools/build.py        builds index.html from src/
  docs/                 curriculum map + source documents (logbook scan, SQA N5 spec)
  manifest.webmanifest, sw.js, icon.svg   install-as-an-app + offline support
  streamlit_app.py, requirements.txt      Streamlit wrapper (same as the other apps)
```

## Making changes
Edit files in `src/`, then run:
```
python3 tools/build.py
```
To change gear, camp names or the number of camps, edit the `L1`–`L4` lists and `LEVELS` near the end of `src/js/content.js`.
To change shop items or prices, edit `ITEMS` in `src/js/avatar.js`; to change how many coins are earned, edit `COINS` near the top of `src/js/app.js`.
