/* =====================================================================
   Musical Mountain Climb — talking to the progress database
   Only calls the database functions in server/supabase-setup.sql.
   ===================================================================== */
const Cloud = (() => {
  const C = window.MMC_CONFIG || {};
  const ready = !!(C.supabaseUrl && C.supabaseKey);
  async function rpc(fn, args) {
    const headers = { 'Content-Type': 'application/json', apikey: C.supabaseKey };
    if (/^eyJ/.test(C.supabaseKey)) headers.Authorization = 'Bearer ' + C.supabaseKey;
    let r;
    try {
      r = await fetch(C.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers, body: JSON.stringify(args) });
    } catch (e) { throw new Error('Can’t reach the server – check the internet connection.'); }
    const text = await r.text();
    let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) {}
    if (!r.ok) throw new Error((data && (data.message || data.hint)) || ('Server error ' + r.status));
    return data;
  }
  return { ready, rpc };
})();
