/* =========================================================
   FTW Monitor — Server lokal + API penerima data sensor kiosk
   PLN UP3 Garut

   Jalankan : node server.js   (atau: npm start)
   Default  : http://localhost:3000/index.html
   Ubah API key lewat environment variable API_KEY.
   Data disimpan di memori (hilang jika server dimatikan).
   ========================================================= */
'use strict';

const express = require('express');
const path = require('path');
const os = require('os');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const API_KEY = process.env.API_KEY || 'rahasia-kiosk';
const MAX_HISTORY = 500;
const DASHBOARD_DIR = path.join(__dirname, 'ftw-dashboard');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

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
app.get('/api/latest', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(latest || { suhu: null });
});

// Riwayat pembacaan (maks. 500 terakhir)
app.get('/api/history', (req, res) => {
  const limit = Math.min(MAX_HISTORY, Math.max(1, parseInt(req.query.limit, 10) || 50));
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, jumlah: history.length, data: history.slice(-limit) });
});

// Status server
app.get('/api/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, waktu: new Date().toISOString(), terhubung: clients.size, pembacaanTerakhir: latest });
});

// Siaran real-time ke dashboard (Server-Sent Events)
app.get('/api/stream', (req, res) => {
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

/* ---------- Dashboard statis ---------- */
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
  console.log(`Dashboard : http://localhost:${PORT}/index.html`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`LAN       : http://${net.address}:${PORT}/index.html`);
      }
    }
  }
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
