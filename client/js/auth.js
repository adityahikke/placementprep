/**
 * auth.js — Authentication & session management
 * Handles: JWT storage, login form, logout, route guards.
 * Must be loaded BEFORE api.js on every page.
 */

const auth = (() => {
  const TOKEN_KEY = 'pp_token';
  const USER_KEY  = 'pp_user';

  // ── Token helpers ──────────────────────────────────────
  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY)) || null;
    } catch {
      return null;
    }
  }

  function setUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function isLoggedIn() {
    const token = getToken();
    if (!token) return false;

    // Decode JWT payload (client-side check only — server still validates)
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.exp && Date.now() / 1000 > payload.exp) {
        logout();
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  // ── Route guard ────────────────────────────────────────
  // Call at top of every protected page
  function requireAuth() {
    if (!isLoggedIn()) {
      window.location.href = '/index.html';
      return false;
    }
    return true;
  }

  // Redirect logged-in users away from login page
  function redirectIfAuthed() {
    if (isLoggedIn()) {
      window.location.href = '/dashboard.html';
    }
  }

  // ── Update nav with user info ──────────────────────────
  function populateNav() {
    const user = getUser();
    if (!user) return;

    const avatarEl = document.getElementById('nav-avatar');
    if (avatarEl) {
      avatarEl.textContent = user.name
        ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
        : user.studentId.slice(0, 2).toUpperCase();
      avatarEl.title = user.name || user.studentId;
    }

    const nameEl = document.getElementById('nav-user-name');
    if (nameEl) nameEl.textContent = user.name || user.studentId;
  }

  // ── Login handler (used on index.html) ────────────────
  async function handleLogin(e) {
    e.preventDefault();

    const studentIdInput = document.getElementById('studentId');
    const passwordInput  = document.getElementById('password');
    const submitBtn      = document.getElementById('login-btn');
    const errorEl        = document.getElementById('login-error');

    const studentId = studentIdInput.value.trim().toUpperCase();
    const password  = passwordInput.value;

    // Basic validation
    if (!studentId || !password) {
      showError(errorEl, 'Please fill in all fields.');
      return;
    }

    // Loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> Signing in...';
    errorEl.classList.remove('visible');

    try {
      const res = await api.auth.login(studentId, password);

      setToken(res.token);
      setUser(res.student);

      // Brief success state
      submitBtn.innerHTML = '✓ Success';
      submitBtn.style.background = 'var(--green-500)';

      setTimeout(() => {
        window.location.href = '/dashboard.html';
      }, 400);

    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Sign In';
      submitBtn.style.background = '';
      showError(errorEl, err.message || 'Login failed. Check your credentials.');
    }
  }

  function showError(el, msg) {
    if (!el) return;
    el.textContent = msg;
    el.classList.add('visible');
    // Shake animation on the form
    el.closest('form')?.classList.add('shake');
    setTimeout(() => el.closest('form')?.classList.remove('shake'), 500);
  }

  // ── Logout ─────────────────────────────────────────────
  async function handleLogout() {
    try { await api.auth.logout(); } catch {}
    logout();
    window.location.href = '/index.html';
  }

  // ── Bind logout buttons ────────────────────────────────
  function bindLogout() {
    document.querySelectorAll('[data-logout]').forEach(el => {
      el.addEventListener('click', handleLogout);
    });
  }

  return {
    getToken,
    setToken,
    getUser,
    setUser,
    isLoggedIn,
    logout,
    requireAuth,
    redirectIfAuthed,
    populateNav,
    handleLogin,
    handleLogout,
    bindLogout,
  };
})();

window.auth = auth;