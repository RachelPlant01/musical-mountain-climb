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
  supabaseUrl: '',
  supabaseKey: '',
  // Code a teacher types to stamp "Level passed" in a pupil's logbook. Change it to anything you like.
  // (It only stops pupils stamping their own logbook – it is visible to anyone who reads this file.)
  teacherCode: 'SUMMIT'
};
