/* =========================================================
   FTW Monitor — Server lokal + API penerima data sensor kiosk
   PLN UP3 Garut

   Jalankan : node server.js   (atau: npm start)
   Default  : http://localhost:3000/login.html (login admin dulu)
   Ubah API key, akun admin, dan port lewat environment variable:
     API_KEY, ADMIN_USER, ADMIN_PASS, PORT
   Data disimpan di memori (hilang jika server dimatikan).
   ========================================================= */
'use strict';

const express = require('express');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const API_KEY = process.env.API_KEY || 'rahasia-kiosk';
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;       // sesi login 8 jam
const COOKIE_SESI = 'ftw_session';
const BATAS_GAGAL = 5;                            // maks. gagal login per IP
const JENDELA_GAGAL_MS = 10 * 60 * 1000;          // dalam 10 menit
const MAX_HISTORY = 500;
const DASHBOARD_DIR = path.join(__dirname, 'ftw-dashboard');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

/* ---------- Sesi login admin (disimpan di memori) ---------- */
const sesi = new Map();   // token -> { username, exp }
const percobaan = new Map(); // ip -> { gagal, mulai }

const samakan = (a, b) => {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

function bacaCookie(req, nama) {
  const header = req.headers.cookie || '';
  for (const bagian of header.split(';')) {
    const i = bagian.indexOf('=');
    if (i < 0) continue;
    if (bagian.slice(0, i).trim() === nama) {
      const nilai = bagian.slice(i + 1).trim();
      try { return decodeURIComponent(nilai); } catch (e) { return nilai; }
    }
  }
  return null;
}

function sesiDariReq(req) {
  const token = bacaCookie(req, COOKIE_SESI);
  if (!token) return null;
  const s = sesi.get(token);
  if (!s) return null;
  if (s.exp <= Date.now()) { sesi.delete(token); return null; }
  return { token, ...s };
}

function buatSesi(username) {
  const token = crypto.randomBytes(32).toString('hex');
  sesi.set(token, { username, exp: Date.now() + SESSION_TTL_MS });
  return token;
}

function wajibLoginApi(req, res, next) {
  if (sesiDariReq(req)) return next();
  res.set('Cache-Control', 'no-store');
  return res.status(401).json({ ok: false, error: 'Belum login' });
}

/* Bersihkan sesi & catatan percobaan login yang kedaluwarsa */
const pembersih = setInterval(() => {
  const now = Date.now();
  for (const [t, s] of sesi) if (s.exp <= now) sesi.delete(t);
  for (const [ip, p] of percobaan) if (now - p.mulai > JENDELA_GAGAL_MS) percobaan.delete(ip);
}, 10 * 60 * 1000);
pembersih.unref();

/* ---------- Penyimpanan di memori ---------- */
let latest = null;
let urut = 0;
const history = [];
const clients = new Set(); // koneksi SSE dashboard

function kirimKeClient(rec) {
  const payload = `data: ${JSON.stringify(rec)}\n\n`;
  for (const res of clients) {
    try { res.write(payload); } catch (e) { clients.delete(res); }
  }
}

const angkaDalam = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const teksBersih = (v, maks = 40) => (typeof v === 'string' ? v.trim().slice(0, maks) : '');

/* ---------- API autentikasi admin ---------- */

// Login admin: tukar username + password dengan cookie sesi HttpOnly
app.post('/api/login', (req, res) => {
  const ip = req.ip || 'lokal';
  const now = Date.now();
  let p = percobaan.get(ip);
  if (p && now - p.mulai > JENDELA_GAGAL_MS) { percobaan.delete(ip); p = null; }
  if (p && p.gagal >= BATAS_GAGAL) {
    const sisa = Math.ceil((p.mulai + JENDELA_GAGAL_MS - now) / 60000);
    return res.status(429).json({ ok: false, error: `Terlalu banyak percobaan login. Coba lagi dalam ${Math.max(1, sisa)} menit.` });
  }
  const b = req.body || {};
  const user = typeof b.username === 'string' ? b.username.trim() : '';
  const pass = typeof b.password === 'string' ? b.password : '';
  if (!user || !pass) {
    return res.status(400).json({ ok: false, error: 'Username dan password wajib diisi.' });
  }
  const userCocok = samakan(user, ADMIN_USER);
  const passCocok = samakan(pass, ADMIN_PASS);
  const cocok = userCocok && passCocok;
  if (!cocok) {
    if (!p) { p = { gagal: 0, mulai: now }; percobaan.set(ip, p); }
    p.gagal += 1;
    const sisaCoba = BATAS_GAGAL - p.gagal;
    return res.status(401).json({
      ok: false,
      error: sisaCoba > 0
        ? `Username atau password salah. Sisa ${sisaCoba} percobaan.`
        : 'Terlalu banyak percobaan login. Coba lagi dalam 10 menit.'
    });
  }
  percobaan.delete(ip);
  // Perpanjang sesi lama bila token masih valid, atau buat token baru
  const token = buatSesi(user);
  res.cookie(COOKIE_SESI, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS
  });
  res.set('Cache-Control', 'no-store');
  console.log(`[login] ${user} dari ${ip}`);
  res.json({ ok: true, username: user });
});

// Logout: hapus sesi & kosongkan cookie
app.post('/api/logout', (req, res) => {
  const token = bacaCookie(req, COOKIE_SESI);
  if (token) sesi.delete(token);
  res.clearCookie(COOKIE_SESI, { path: '/' });
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true });
});

// Cek sesi yang sedang aktif
app.get('/api/me', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const s = sesiDariReq(req);
  if (!s) return res.status(401).json({ ok: false, error: 'Belum login' });
  res.json({ ok: true, username: s.username });
});

/* ---------- API ---------- */

// Terima satu pembacaan dari ESP32 / simulator
app.post('/api/readings', (req, res) => {
  if (req.get('X-API-Key') !== API_KEY) {
    return res.status(401).json({ ok: false, error: 'API key tidak valid' });
  }
  const b = req.body || {};
  if (!angkaDalam(b.suhu, 30, 45)) {
    return res.status(400).json({ ok: false, error: 'suhu wajib berupa angka 30–45 °C' });
  }
  let nadi = null;
  if (b.nadi !== undefined && b.nadi !== null) {
    if (!angkaDalam(b.nadi, 30, 220)) return res.status(400).json({ ok: false, error: 'nadi harus angka 30–220 bpm' });
    nadi = Math.round(b.nadi);
  }
  let spo2 = null;
  if (b.spo2 !== undefined && b.spo2 !== null) {
    if (!angkaDalam(b.spo2, 50, 100)) return res.status(400).json({ ok: false, error: 'spo2 harus angka 50–100%' });
    spo2 = Math.round(b.spo2);
  }

  const rec = {
    id: ++urut,
    device_id: teksBersih(b.device_id) || 'kiosk-01',
    kartu: teksBersih(b.kartu) || null,
    suhu: Math.round(b.suhu * 10) / 10,
    nadi,
    spo2,
    ts: new Date().toISOString()
  };

  latest = rec;
  history.push(rec);
  if (history.length > MAX_HISTORY) history.shift();
  kirimKeClient(rec);

  console.log(`[reading #${rec.id}] ${rec.device_id} · suhu ${rec.suhu.toFixed(1)} °C` +
    `${rec.kartu ? ' · kartu ' + rec.kartu : ''} · ${clients.size} dashboard terhubung`);
  res.status(201).json({ ok: true, rec });
});

// Pembacaan terakhir (untuk pengecekan cepat / polling)
app.get('/api/latest', wajibLoginApi, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(latest || { suhu: null });
});

// Riwayat pembacaan (maks. 500 terakhir)
app.get('/api/history', wajibLoginApi, (req, res) => {
  const limit = Math.min(MAX_HISTORY, Math.max(1, parseInt(req.query.limit, 10) || 50));
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, jumlah: history.length, data: history.slice(-limit) });
});

// Status server (publik; pembacaan terakhir hanya untuk admin yang login)
app.get('/api/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    ok: true,
    waktu: new Date().toISOString(),
    terhubung: clients.size,
    perluLogin: true,
    pembacaanTerakhir: sesiDariReq(req) ? latest : null
  });
});

// Siaran real-time ke dashboard (Server-Sent Events)
app.get('/api/stream', wajibLoginApi, (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.flushHeaders();
  res.write('retry: 2000\n\n');
  if (latest) res.write(`data: ${JSON.stringify(latest)}\n\n`);
  clients.add(res);
  req.on('close', () => { clients.delete(res); });
});

// Endpoint API yang tidak dikenal
app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'Endpoint API tidak ditemukan' }));

// Penanganan error (JSON rusak / body terlalu besar)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, error: 'Body terlalu besar' });
  }
  if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
    return res.status(400).json({ ok: false, error: 'Body JSON tidak valid' });
  }
  console.error('[error]', err && err.message);
  res.status(500).json({ ok: false, error: 'Terjadi kesalahan pada server' });
});

/* ---------- Dashboard statis (kecuali halaman login & aset publik) ---------- */
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const p = req.path;
  const publik = p === '/login.html' || p.startsWith('/css/') || p.startsWith('/js/') || p === '/favicon.ico';
  if (publik) return next();
  if (sesiDariReq(req)) return next();
  return res.redirect(302, '/login.html');
});
app.use(express.static(DASHBOARD_DIR, { extensions: ['html'] }));

/* ---------- Heartbeat SSE agar koneksi tidak diputus ---------- */
const heartbeat = setInterval(() => {
  for (const res of clients) {
    try { res.write(': ping\n\n'); } catch (e) { clients.delete(res); }
  }
}, 15000);

/* ---------- Jalankan server ---------- */
const server = app.listen(PORT, HOST, () => {
  console.log('==============================================');
  console.log('  FTW Monitor — server lokal & API sensor');
  console.log('==============================================');
  console.log(`Login     : http://localhost:${PORT}/login.html`);
  console.log(`Dashboard : http://localhost:${PORT}/index.html`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`LAN       : http://${net.address}:${PORT}/login.html`);
      }
    }
  }
  console.log(`Admin     : username "${ADMIN_USER}" · password ${ADMIN_PASS === 'admin123' ? '"admin123" (default — ganti lewat env ADMIN_PASS)' : '(dari environment ADMIN_PASS)'}`);
  console.log(`API       : POST http://localhost:${PORT}/api/readings  (header X-API-Key)`);
  console.log(`API key   : ${API_KEY === 'rahasia-kiosk' ? 'rahasia-kiosk (default — ganti lewat env API_KEY)' : '(dari environment API_KEY)'}`);
  console.log('Simulator : npm run sim   (jalankan di terminal terpisah)');
  console.log('Hentikan  : Ctrl+C');
});

function berhenti() {
  clearInterval(heartbeat);
  for (const res of clients) { try { res.end(); } catch (e) {} }
  clients.clear();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on('SIGINT', berhenti);
process.on('SIGTERM', berhenti);
