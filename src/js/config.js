/* =====================================================================
   Online progress (climber codes) — connection settings
   Leave both blank and the app works exactly as before (progress saved on
   the device only, no sign-in button).
   To switch on: create a Supabase project for this app, run
   server/supabase-setup.sql in it, then paste the Project URL and the
   publishable ("anon") key here and rebuild. Never put a secret or
   service_role key here – this file is public.
   ===================================================================== */
window.MMC_CONFIG = {
  supabaseUrl: 'https://mpicitklyclqayeptxjx.supabase.co',
  supabaseKey: 'sb_publishable_X1Ah-yO7zGPi3o3H17I9Mg_efu01V2g',
  // Code a teacher types to stamp "Level passed" in a pupil's logbook. Change it to anything you like.
  // (It only stops pupils stamping their own logbook – it is visible to anyone who reads this file.)
  teacherCode: 'SUMMIT',
  // Call and response tuning leeway for every device: 'gentle' (±4.5%), 'standard' (±3%) or 'strict' (±1.75%).
  // A teacher can still change it on one device in Settings.
  ccLeeway: 'gentle'
};
