/* =========================================================
   FTW Monitor — autentikasi admin (sisi browser)
   - Lewat server (http/https): halaman, API data, dan SSE
     dilindungi server memakai cookie HttpOnly `ftw_session`.
     File ini mengecek sesi, menampilkan nama admin, dan logout.
   - Dibuka langsung (file://) atau di-hosting statis tanpa backend:
     login diperiksa di browser memakai akun demo di bawah, status
     disimpan di sessionStorage.
   ========================================================= */
'use strict';

/* Akun demo untuk mode tanpa server (file:// / hosting statis) */
const AUTH_DEMO = { username: 'admin', password: 'admin123' };
const AUTH_KEY = 'ftw_admin_sesi';
const AUTH_USER_KEY = 'ftw_admin_user';

function authLewatServer() {
  return /^https?:$/.test(location.protocol || '');
}

function authTersimpan() {
  try { return sessionStorage.getItem(AUTH_KEY) === '1'; } catch (e) { return false; }
}

function simpanAuthLokal(username) {
  try {
    sessionStorage.setItem(AUTH_KEY, '1');
    sessionStorage.setItem(AUTH_USER_KEY, username || AUTH_DEMO.username);
  } catch (e) { /* penyimpanan browser tidak tersedia */ }
}

function hapusAuthLokal() {
  try {
    sessionStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_USER_KEY);
  } catch (e) { /* abaikan */ }
}

function authUsername() {
  try { return sessionStorage.getItem(AUTH_USER_KEY) || ''; } catch (e) { return ''; }
}

/* Status login:
   pakaiServer = true  -> server punya endpoint /api/me (cookie sesi berlaku)
   pakaiServer = false -> mode lokal / hosting statis (sessionStorage) */
async function cekStatusLogin() {
  if (!authLewatServer()) {
    return { pakaiServer: false, login: authTersimpan(), username: authUsername() };
  }
  try {
    const r = await fetch('/api/me', { cache: 'no-store', headers: { Accept: 'application/json' } });
    if (r.status === 401) return { pakaiServer: true, login: false, username: '' };
    if (r.ok) {
      let username = '';
      try {
        const j = await r.json();
        username = (j && j.username) || '';
      } catch (e) { /* abaikan */ }
      if (username) {
        try { sessionStorage.setItem(AUTH_USER_KEY, username); } catch (e) { /* abaikan */ }
      }
      return { pakaiServer: true, login: true, username: username || authUsername() };
    }
    return { pakaiServer: false, login: authTersimpan(), username: authUsername() };
  } catch (e) {
    return { pakaiServer: false, login: authTersimpan(), username: authUsername() };
  }
}

/* Kompatibilitas: 'ok' | 'tidak' | 'lokal' */
async function statusLoginServer() {
  const st = await cekStatusLogin();
  return st.login ? 'ok' : (st.pakaiServer ? 'tidak' : 'lokal');
}

/* Dipanggil halaman dashboard: pastikan admin sudah login */
async function jagaHalaman() {
  if (!window.__ftwJagaTerpasang) {
    window.__ftwJagaTerpasang = true;
    window.addEventListener('pageshow', ev => {
      if (!ev.persisted) return;
      cekStatusLogin().then(st => {
        if (!st.login) { hapusAuthLokal(); location.replace('login.html'); }
      });
    });
  }
  const st = await cekStatusLogin();
  if (st.login) return true;
  hapusAuthLokal();
  location.replace('login.html');
  return false;
}

/* Cek sesi saat koneksi live bermasalah (sesi habis / di-logout) */
async function cekSesiServer() {
  const st = await cekStatusLogin();
  if (!st.login) {
    hapusAuthLokal();
    if (!/login\.html$/.test(location.pathname)) location.replace('login.html');
    return false;
  }
  return true;
}

async function keluarAdmin() {
  hapusAuthLokal();
  if (authLewatServer()) {
    try {
      await fetch('/api/logout', { method: 'POST', headers: { Accept: 'application/json' } });
    } catch (e) { /* tetap arahkan ke halaman login */ }
  }
  location.replace('login.html');
}

/* ---------- Halaman login (login.html) ---------- */
async function initLoginPage() {
  const form = document.getElementById('loginForm');
  if (!form) return;
  const userEl = document.getElementById('loginUser');
  const passEl = document.getElementById('loginPass');
  const errEl = document.getElementById('loginError');
  const btn = document.getElementById('loginBtn');
  const toggle = document.getElementById('loginShow');
  const infoEl = document.getElementById('loginInfo');
  const btnLabel = btn ? btn.textContent : 'Masuk';

  const tampilError = pesan => {
    if (!errEl) return;
    errEl.textContent = pesan;
    errEl.hidden = false;
  };
  const sembunyiError = () => {
    if (!errEl) return;
    errEl.hidden = true;
    errEl.textContent = '';
  };
  const sibuk = (on) => {
    if (btn) {
      btn.disabled = on;
      btn.textContent = on ? 'Memeriksa…' : btnLabel;
    }
    if (userEl) userEl.disabled = on;
    if (passEl) passEl.disabled = on;
  };

  if (toggle && passEl) {
    toggle.addEventListener('change', () => {
      passEl.type = toggle.checked ? 'text' : 'password';
    });
  }
  [userEl, passEl].forEach(el => {
    if (el) el.addEventListener('input', sembunyiError);
  });

  // Bila sesi masih aktif, langsung buka dashboard
  const awal = await cekStatusLogin();
  if (awal.login) {
    location.replace('index.html');
    return;
  }
  if (infoEl) {
    infoEl.textContent = awal.pakaiServer
      ? 'Server aktif — sesi login diamankan dengan cookie HttpOnly.'
      : 'Mode lokal (tanpa server) — akun demo: admin / admin123.';
  }

  async function cobaLoginLokal(username, password) {
    if (username === AUTH_DEMO.username && password === AUTH_DEMO.password) {
      simpanAuthLokal(username);
      location.replace('index.html');
      return true;
    }
    return false;
  }

  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const username = userEl ? userEl.value.trim() : '';
    const password = passEl ? passEl.value : '';
    if (!username || !password) {
      tampilError('Username dan password wajib diisi.');
      (username ? passEl : userEl)?.focus();
      return;
    }
    sembunyiError();
    sibuk(true);

    // Mode file:// : verifikasi di browser
    if (!authLewatServer()) {
      if (await cobaLoginLokal(username, password)) return;
      tampilError('Username atau password salah.');
      sibuk(false);
      if (passEl) { passEl.value = ''; passEl.focus(); }
      return;
    }

    try {
      const r = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ username, password })
      });
      let j = {};
      try { j = await r.json(); } catch (e) { /* respons bukan JSON */ }

      // Hosting statis tanpa backend: jatuh ke akun demo lokal
      if (r.status === 404 || r.status === 405) {
        if (await cobaLoginLokal(username, password)) return;
        tampilError('Username atau password salah.');
        sibuk(false);
        if (passEl) { passEl.value = ''; passEl.focus(); }
        return;
      }
      if (r.ok && j.ok) {
        try { sessionStorage.setItem(AUTH_USER_KEY, j.username || username); } catch (e) { /* abaikan */ }
        location.replace('index.html');
        return;
      }
      tampilError(j.error || 'Username atau password salah.');
    } catch (e) {
      tampilError('Server tidak dapat dihubungi. Pastikan server berjalan (node server.js), lalu coba lagi.');
    }
    sibuk(false);
    if (passEl) { passEl.value = ''; passEl.focus(); }
  });
}

if (typeof document !== 'undefined') {
  const mulaiLogin = () => { if (document.getElementById('loginForm')) initLoginPage(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulaiLogin);
  else mulaiLogin();
}
