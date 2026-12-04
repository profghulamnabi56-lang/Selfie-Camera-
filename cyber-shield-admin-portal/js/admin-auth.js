/* Standalone Admin Portal Authentication (Local Preview Only — Firebase Auth NOT CONNECTED) */
(function (global) {
  const SESSION_KEY = 'csl_admin_portal_session_v1';

  function getSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function login(username, passcode) {
    const u = (username || '').trim().toLowerCase();
    const p = (passcode || '').trim();
    if (!u || !p) {
      return { ok: false, error: 'Enter both administrator username and passcode.' };
    }
    if (u !== 'admin' || p !== 'CyberShield@2026') {
      return { ok: false, error: 'Invalid development-only preview credentials. Use admin / CyberShield@2026 (not for production).' };
    }
    const session = {
      role: 'administrator',
      username: 'Administrator',
      institution: 'IBN-E-SINA GIRLS SECONDARY SCHOOL YAZMAN',
      firebaseConnected: false,
      signedInAt: new Date().toISOString()
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, session };
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  function requireAdmin() {
    const s = getSession();
    if (!s || s.role !== 'administrator') {
      window.location.replace('login.html');
      return null;
    }
    return s;
  }

  global.AdminPortalAuth = { getSession, login, logout, requireAdmin };
})(window);
