# Climber codes, class list and parent sign-off

When this is switched on:

- **Pupils** sign in with a **climber code** (e.g. `MMC-07`) and a **4-digit PIN**. Their climb saves online, so they can carry on from any device.
- **Parents** get a separate **parent PIN**. In the pupil's **Logbook** they check the practice days ticked that week and press **Parent: sign off**. The signature is stored on the server, so a pupil can't tick it themselves.
- **Teachers** open `teacher.html` → **👩‍🏫 Class** to see every code with:
  - where the pupil is on the mountain
  - camps done and levels passed
  - pieces ticked, Rhythm Master stars and duet marks
  - **practice this week and whether a parent signed it**
  - a **Details** page for each pupil

  From there they can also make codes, print slips, set new PINs and new parent PINs, and delete codes.

Until it's switched on (steps below), the app works as before and none of this shows.

## What is stored (data minimisation)
| Stored online | Never sent |
|---|---|
| Climber code (not a name) | Climber's name, instrument, school (the passport stays on the device) |
| PIN and parent PIN, both bcrypt-hashed (scrambled, unreadable) | Who has which code: keep that on paper or in your own records |
| Climbing progress: camps, gear, checkpoint scores, practice ticks, settings | |
| The date a parent signed off a week, and how many days they signed | |

**Security**
- The tables are locked (row level security on, no policies). The public app key can only call the functions in `supabase-setup.sql`.
- Pupil functions need the right code and PIN. After 5 wrong PINs the code is locked for 10 minutes.
- Parent sign-off needs the parent PIN, which must be different from the pupil's PIN. After 5 wrong parent PINs, sign-off is locked for 10 minutes; the pupil can still sign in.
- Teacher functions need the teacher passphrase.
- Parent signatures are kept in their own column. Only the parent PIN can write them, and the pupil's saved progress cannot change them.

**Before any real pupil uses it:** check with the school or council data protection officer. They'll want a DPIA, a privacy notice for parents, a data processing agreement with Supabase, and a retention plan (for example, delete codes when pupils leave).

## Switching it on (about 10 minutes)
1. **Create a new Supabase project** at supabase.com → New project. Name it `musical-mountain`, choose the region **West Europe (London)** and the free plan.
2. In the new project, open **SQL Editor → New query** and paste all of `supabase-setup.sql`. At the very bottom, replace `CHANGE-ME-to-a-long-passphrase` with your own long teacher passphrase. Press **Run**.
   - Already ran an older version? Run the whole new file again. It keeps existing codes and progress and only adds the parent sign-off parts.
3. Go to **Project Settings → API** (or "API Keys"). Copy the **Project URL** and the **publishable / anon** key. Never copy the `service_role` / secret key.
4. Put them in `src/js/config.js`:
   ```js
   supabaseUrl: 'https://xxxx.supabase.co', supabaseKey: 'sb_publishable_…'
   ```
5. Rebuild and publish: `python3 tools/build.py`, then commit and push (or ask Claude to).
6. Open `teacher.html` → **👩‍🏫 Class**, type your passphrase, then **Create codes**. Print the slips. Each pupil gets a climber slip and a **separate parent slip**.

To change the teacher passphrase later, run the last `insert … on conflict` statement again with the new passphrase.

## Tested
The SQL was run in a real Postgres (PGlite 0.6 with pgcrypto) set up with Supabase's `anon` role. A local stand-in for Supabase's API was used to test the app end to end.

These checks passed:
- The `anon` role can't read the tables or call the helper functions.
- A wrong teacher key is refused.
- A parent PIN the same as the pupil's PIN is refused.
- The pupil's PIN can't sign as a parent.
- 5 wrong parent PINs lock parent sign-off but not the pupil.
- A bad week is refused.
- A signature faked in the pupil's saved progress is ignored.

In the app, this flow was tested:
1. The teacher creates codes with parent PINs.
2. The pupil signs in, ticks practice days, and the parent signs them off.
3. When the pupil ticks another day, the Logbook asks for the parent to sign again.
4. The teacher's class list shows "4 days 👪 ✓ (3)", and the Details page shows the week and its signature.
5. The teacher sets a new parent PIN.

Not yet tested against a real Supabase project.
