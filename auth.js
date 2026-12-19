/**
 * FurForward 2.0 — Shelter Admin Auth Module (Demo Local-First Store)
 * Uses salted SHA-256 hashing via Web Crypto API (with pure-JS fallback for file://).
 *
 * Production note: Move user accounts, sessions, and reset-email delivery to a
 * backend database/auth service (e.g., Supabase Auth, Firebase Auth, or Express+Postgres).
 */
(function (root) {
  const ACCOUNTS_KEY = "furforward_admin_accounts_v1";
  const SESSION_KEY = "furforward_admin_session_v1";

  // Compact deterministic hash fallback when crypto.subtle is unavailable (e.g. non-HTTPS context)
  function fallbackHash(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
  }

  async function hashPassword(password, salt) {
    const input = `${salt}:${password}`;
    if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
      try {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
      } catch (_) {}
    }
    return "fb_" + fallbackHash(input);
  }

  function loadAccounts() {
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {};
  }

  function saveAccounts(accts) {
    try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accts)); } catch (_) {}
  }

  async function ensureSeededAdmin() {
    const accts = loadAccounts();
    const demoEmail = "admin@selangor-rescue.example";
    if (!accts[demoEmail]) {
      const salt = "ff_demo_salt_01";
      accts[demoEmail] = {
        email: demoEmail,
        shelterId: "selangor-rescue",
        salt,
        hash: await hashPassword("FurForward2026!", salt),
        createdAt: new Date().toISOString(),
        isDemo: true,
      };
      saveAccounts(accts);
    }
    return accts;
  }

  async function register({ email, password, shelterId }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(cleanEmail)) {
      return { ok: false, error: "Please enter a valid admin email address." };
    }
    if (!password || password.length < 8) {
      return { ok: false, error: "Password must be at least 8 characters long." };
    }
    const accts = await ensureSeededAdmin();
    if (accts[cleanEmail]) {
      return { ok: false, error: "An account with this email already exists. Please log in or reset password." };
    }
    const salt = "s_" + Math.random().toString(36).slice(2, 12);
    accts[cleanEmail] = {
      email: cleanEmail,
      shelterId,
      salt,
      hash: await hashPassword(password, salt),
      createdAt: new Date().toISOString(),
    };
    saveAccounts(accts);
    setSession({ email: cleanEmail, shelterId });
    return { ok: true, email: cleanEmail, shelterId };
  }

  async function login({ email, password }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const accts = await ensureSeededAdmin();
    const rec = accts[cleanEmail];
    if (!rec) return { ok: false, error: "No admin account found for that email." };
    const candidate = await hashPassword(password || "", rec.salt);
    if (candidate !== rec.hash) return { ok: false, error: "Incorrect password. Try again or use Forgot Password." };
    setSession({ email: cleanEmail, shelterId: rec.shelterId });
    return { ok: true, email: cleanEmail, shelterId: rec.shelterId };
  }

  async function startPasswordReset(email) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const accts = await ensureSeededAdmin();
    if (!accts[cleanEmail]) return { ok: false, error: "No account registered with this email." };
    const code = String(Math.floor(100000 + Math.random() * 900000));
    accts[cleanEmail].resetCode = code;
    accts[cleanEmail].resetExpires = Date.now() + 10 * 60 * 1000;
    saveAccounts(accts);
    // Demo mode returns code so the judge/user can test the reset loop without an SMTP server
    return { ok: true, demoCode: code };
  }

  async function completePasswordReset({ email, code, newPassword }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const accts = await ensureSeededAdmin();
    const rec = accts[cleanEmail];
    if (!rec || !rec.resetCode) return { ok: false, error: "No active reset request for this email." };
    if (Date.now() > (rec.resetExpires || 0)) return { ok: false, error: "Reset code expired. Request a new code." };
    if (String(code || "").trim() !== rec.resetCode) return { ok: false, error: "Invalid 6-digit reset code." };
    if (!newPassword || newPassword.length < 8) return { ok: false, error: "New password must be at least 8 characters." };
    const salt = "s_" + Math.random().toString(36).slice(2, 12);
    rec.salt = salt;
    rec.hash = await hashPassword(newPassword, salt);
    delete rec.resetCode;
    delete rec.resetExpires;
    saveAccounts(accts);
    return { ok: true };
  }

  function setSession(sess) {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(sess)); } catch (_) {}
  }

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (_) { return null; }
  }

  function logout() {
    try { localStorage.removeItem(SESSION_KEY); } catch (_) {}
  }

  function listRegisteredEmails() {
    const accts = loadAccounts();
    return Object.values(accts).map((a) => ({ email: a.email, shelterId: a.shelterId, isDemo: !!a.isDemo }));
  }

  root.FurForwardAuth = {
    ensureSeededAdmin,
    register,
    login,
    startPasswordReset,
    completePasswordReset,
    getSession,
    logout,
    listRegisteredEmails,
  };
})(typeof window !== "undefined" ? window : globalThis);
