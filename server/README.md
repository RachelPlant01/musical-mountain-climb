# Climber codes – online progress (test stage)

Pupils sign in with a **climber code** (e.g. `MMC-07`) and a **4-digit PIN**. Their climb then saves online, so they can carry on from any device. The teacher view's **👩‍🏫 Class** tab creates codes, shows where everyone is, resets PINs and deletes codes.

Until it's switched on (steps below), the app works as before and the sign-in button is hidden.

## What is stored (data minimisation)
| Stored online | Never sent |
|---|---|
| Climber code (not a name) | Climber's name, instrument, school (passport stays on the device) |
| PIN – bcrypt-hashed, unreadable | Who has which code – keep that on paper / your own records |
| Climbing progress: camps, gear, checkpoint scores, practice ticks, settings | |

Security: the tables are locked (row level security on, no policies). The public app key can only call the functions in `supabase-setup.sql`. Pupil functions need the right code + PIN (5 wrong PINs → 10-minute lock). Teacher functions need the teacher passphrase. PINs and the passphrase are stored only as bcrypt hashes.

Before any real pupil uses it: check with the school/council data protection officer (DPIA, privacy notice, data processing agreement with Supabase, retention – e.g. delete codes when pupils leave).

## Switching it on (about 10 minutes)
1. **Create a NEW Supabase project** at supabase.com → New project. Name it e.g. `musical-mountain`, region **West Europe (London)**, free plan. Don't reuse the `n5-maths` project: this app's key is public, and that project's tables are open to its key.
2. In the new project: **SQL Editor → New query**, paste all of `supabase-setup.sql`. At the very bottom, replace `CHANGE-ME-to-a-long-passphrase` with your own long teacher passphrase. Press **Run**.
3. **Project Settings → API** (or "API Keys"): copy the **Project URL** and the **publishable / anon** key. (Never the `service_role` / secret key.)
4. Put them in `src/js/config.js`:
   ```js
   window.MMC_CONFIG = { supabaseUrl: 'https://xxxx.supabase.co', supabaseKey: 'sb_publishable_…' };
   ```
5. Rebuild and publish: `python3 tools/build.py`, then commit and push (or ask Claude to).
6. Open `teacher.html` → **👩‍🏫 Class** → type your passphrase → **Create climber codes**. Print the code slips.

To change the teacher passphrase later, run just the last `insert … on conflict` statement again with the new passphrase.

## Tested
The SQL was tested in an in-memory Postgres (PGlite) with the same `anon` role setup as Supabase: anon can't read tables or call helper functions; wrong teacher key rejected; duplicate codes and bad PINs rejected; login/save/lockout/new PIN/delete all behave as expected. The app was tested end to end against a local stand-in for Supabase's API (create codes → pupil sign-in → progress saves → sign out clears the device → sign back in restores). Not yet tested against a real Supabase project.
