#!/usr/bin/env node
/* =========================================================
   Simulator sensor suhu kiosk FTW Monitor
   Mengirim pembacaan suhu dummy ke server lokal — berguna
   untuk menguji dashboard live sebelum ESP32 siap.

   Contoh:
     node tools/simulator.js                         kirim tiap 2 detik, bergiliran
     node tools/simulator.js --once                  kirim 1x untuk semua petugas
     node tools/simulator.js --interval 1000         ganti jeda (min. 500 ms)
     node tools/simulator.js --url http://192.168.1.10:3000/api/readings
     node tools/simulator.js --key rahasia-kiosk --device kiosk-sim
   ========================================================= */
'use strict';

const args = process.argv.slice(2);
const bendera = nama => args.includes('--' + nama);
function opsi(nama, bawaan) {
  const pref = '--' + nama + '=';
  const eq = args.find(a => a.startsWith(pref));
  if (eq) return eq.slice(pref.length);
  const i = args.indexOf('--' + nama);
  if (i >= 0 && args[i + 1] && !args[i + 1].startsWith('--')) return args[i + 1];
  return bawaan;
}

if (bendera('help') || bendera('h')) {
  console.log(`Simulator sensor suhu FTW Monitor

Pemakaian:
  node tools/simulator.js [opsi]

Opsi:
  --url <url>        URL endpoint (default: http://localhost:3000/api/readings)
  --key <api-key>    API key (default: env API_KEY atau "rahasia-kiosk")
  --device <id>      device_id yang dikirim (default: kiosk-sim)
  --interval <ms>    jeda antar kiriman saat mode berulang (default: 2000, min. 500)
  --once             kirim satu kali untuk semua petugas lalu selesai
  --help             tampilkan bantuan ini

Tekan Ctrl+C untuk berhenti.`);
  process.exit(0);
}

const URL_TUJUAN = opsi('url', 'http://localhost:3000/api/readings');
const API_KEY = opsi('key', process.env.API_KEY || 'rahasia-kiosk');
const DEVICE = opsi('device', 'kiosk-sim');
const SEKALI = bendera('once');
const jedaMentah = Number(opsi('interval', 2000));
const INTERVAL = Number.isFinite(jedaMentah) ? Math.max(500, Math.round(jedaMentah)) : 2000;

/* Data contoh petugas — samakan kartu dengan data di ftw-dashboard/js/app.js */
const PETUGAS = [
  { nama: 'Asep R.', kartu: '04:A1:2F:9C', suhu: 36.4 },
  { nama: 'Dede K.', kartu: '04:B7:11:3E', suhu: 36.8 },
  { nama: 'Wawan S.', kartu: '04:C2:5A:77', suhu: 37.9 },
  { nama: 'Eko P.', kartu: '04:D9:0B:42', suhu: 36.7 },
  { nama: 'Yayan M.', kartu: '04:E3:68:1D', suhu: 36.6 },
  { nama: 'Rudi H.', kartu: '04:F1:C4:8A', suhu: 36.5 }
];

const jam = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const suhuDenganDerau = dasar => {
  const v = dasar + (Math.random() - 0.5) * 0.3; // ±0,15 °C
  return Math.round(Math.max(30, Math.min(45, v)) * 10) / 10;
};

async function kirim(p) {
  const suhu = suhuDenganDerau(p.suhu);
  const body = { device_id: DEVICE, kartu: p.kartu, suhu };
  try {
    const res = await fetch(URL_TUJUAN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': API_KEY },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000)
    });
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      console.log(`[${jam()}] GAGAL ${p.nama} (${p.kartu}) suhu ${suhu.toFixed(1).replace('.', ',')} °C -> HTTP ${res.status}${data && data.error ? ' · ' + data.error : ''}`);
      return false;
    }
    console.log(`[${jam()}] OK    ${p.nama} (${p.kartu}) suhu ${suhu.toFixed(1).replace('.', ',')} °C -> HTTP ${res.status}`);
    return true;
  } catch (e) {
    console.log(`[${jam()}] GAGAL ${p.nama} -> ${e.name === 'TimeoutError' ? 'timeout 5 dtk' : e.message}`);
    console.log(`         Pastikan server sudah jalan (node server.js) dan URL benar: ${URL_TUJUAN}`);
    return false;
  }
}

(async () => {
  console.log('==============================================');
  console.log('  Simulator Sensor Suhu — FTW Monitor');
  console.log('==============================================');
  console.log(`Tujuan   : ${URL_TUJUAN}`);
  console.log(`Device   : ${DEVICE}`);
  console.log(`Mode     : ${SEKALI ? 'sekali kirim (semua petugas)' : 'berulang tiap ' + INTERVAL + ' ms (bergiliran)'}`);
  console.log('Hentikan : Ctrl+C');
  console.log('');

  if (SEKALI) {
    let berhasil = 0;
    for (const p of PETUGAS) {
      if (await kirim(p)) berhasil++;
      await new Promise(r => setTimeout(r, 120));
    }
    console.log('');
    console.log(`Selesai: ${berhasil}/${PETUGAS.length} pembacaan terkirim.`);
    process.exit(berhasil === PETUGAS.length ? 0 : 1);
  }

  let i = 0;
  let berhenti = false;
  process.on('SIGINT', () => {
    if (berhenti) process.exit(0);
    berhenti = true;
    console.log('\nSimulator dihentikan.');
    process.exit(0);
  });

  while (!berhenti) {
    await kirim(PETUGAS[i % PETUGAS.length]);
    i++;
    await new Promise(r => setTimeout(r, INTERVAL));
  }
})();
