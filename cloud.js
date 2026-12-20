// PawPulse Care — Lightweight Zero-Dependency Supabase Cloud Sync
(function (global) {
  const SUPABASE_URL = "https://bslnayszropokkbrsfth.supabase.co";
  const SUPABASE_KEY = "sb_publishable_Iu9MjbGomiSZiq2-o0EIEw_e4-ZXsIs";
  const TABLE = "pawpulse_records";
  const ENDPOINT = `${SUPABASE_URL}/rest/v1/${TABLE}`;

  function headers(extra) {
    return Object.assign(
      {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
      },
      extra || {}
    );
  }

  async function fetchAll() {
    try {
      const res = await fetch(`${ENDPOINT}?select=id,kind,payload,updated_at&order=updated_at.desc`, {
        method: "GET",
        headers: headers(),
      });
      if (!res.ok) return { ok: false, status: res.status, rows: [] };
      const rows = await res.json();
      return { ok: true, rows: Array.isArray(rows) ? rows : [] };
    } catch (err) {
      return { ok: false, error: err, rows: [] };
    }
  }

  async function upsert(id, kind, payload) {
    try {
      const res = await fetch(`${ENDPOINT}?on_conflict=id`, {
        method: "POST",
        headers: headers({ Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify([{ id: String(id), kind: String(kind), payload, updated_at: new Date().toISOString() }]),
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  async function remove(id) {
    try {
      const res = await fetch(`${ENDPOINT}?id=eq.${encodeURIComponent(String(id))}`, {
        method: "DELETE",
        headers: headers(),
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  global.PawPulseCloud = { fetchAll, upsert, remove, SUPABASE_URL };
})(typeof window !== "undefined" ? window : globalThis);
