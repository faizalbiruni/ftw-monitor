/* =========================================================
   FTW Monitor — Dashboard PLN UP3 Garut
   Semua halaman (index, absensi, whatsapp, lainnya) dirender
   dari satu file JS dengan data contoh.
   Fit-to-Work (TL K3L) tetap dipakai di seluruh tampilan.
   ========================================================= */

/* ===== 1. DATA CONTOH (ganti di sini; semua halaman ikut berubah) ===== */
const P = [
  {jam:'06.48',nama:'Asep R.',kartu:'04:A1:2F:9C',suhu:36.4,nadi:78,spo2:98,tensi:'118/76',catatan:'APD lengkap',tidur:7,lelah:'Rendah',nyeri:false,apd:true,status:'FIT',hadir:'Hadir',wa:'Dilewati'},
  {jam:'06.51',nama:'Dede K.',kartu:'04:B7:11:3E',suhu:36.8,nadi:96,spo2:97,tensi:'132/84',catatan:'Tidur 5 jam',tidur:5,lelah:'Sedang',nyeri:false,apd:true,status:'NOTE',hadir:'Hadir',wa:'Terkirim'},
  {jam:'06.53',nama:'Wawan S.',kartu:'04:C2:5A:77',suhu:37.9,nadi:104,spo2:94,tensi:'148/94',catatan:'Kelelahan tinggi',tidur:4,lelah:'Tinggi',nyeri:false,apd:true,status:'UNFIT',hadir:'Hadir',wa:'Terkirim'},
  {jam:'06.58',nama:'Eko P.',kartu:'04:D9:0B:42',suhu:36.7,nadi:71,spo2:98,tensi:'116/74',catatan:'APD lengkap',tidur:7,lelah:'Rendah',nyeri:false,apd:true,status:'FIT',hadir:'Hadir',wa:'Dilewati'},
  {jam:'07.04',nama:'Yayan M.',kartu:'04:E3:68:1D',suhu:36.6,nadi:74,spo2:99,tensi:'120/80',catatan:'APD tidak lengkap',tidur:6.5,lelah:'Rendah',nyeri:false,apd:false,status:'FIT',hadir:'Terlambat',wa:'Dilewati'},
  {jam:'07.09',nama:'Rudi H.',kartu:'04:F1:C4:8A',suhu:36.5,nadi:82,spo2:98,tensi:'124/82',catatan:'Nyeri otot, APD kurang',tidur:6,lelah:'Sedang',nyeri:true,apd:false,status:'NOTE',hadir:'Terlambat',wa:'Gagal'},
  {jam:'-',nama:'Hendra T.',kartu:'04:A8:3D:15',suhu:null,nadi:null,spo2:null,tensi:'-',catatan:'-',tidur:null,lelah:null,nyeri:false,apd:true,status:null,hadir:'Belum',wa:'Dilewati'}
];
const WA = [
  {jam:'06.53',penerima:'TL K3L',isi:'Wawan S. · UNFIT',status:'Terkirim',detik:2.8},
  {jam:'06.53',penerima:'Pengawas ULP',isi:'Wawan S. · UNFIT',status:'Dibaca',detik:3.1},
  {jam:'06.51',penerima:'TL K3L',isi:'Dede K. · FIT WITH NOTE',status:'Dibaca',detik:2.4},
  {jam:'07.09',penerima:'TL K3L',isi:'Rudi H. · FIT WITH NOTE',status:'Gagal',detik:null}
];
const HARI = [['Rabu, 18 Nov',7,7],['Kamis, 19 Nov',6,7],['Jumat, 20 Nov',7,7]];
/* Tren tanda vital: rata-rata petugas per sesi pemeriksaan (data contoh) */
const TREN = {
  jam: ['06.45','07.15','08.00','09.30','11.00','13.00'],
  suhu: [36.5, 36.8, 36.6, 36.9, 37.1, 37.3],
  nadi: [78, 84, 80, 88, 92, 96],
  spo2: [98, 97, 98, 97, 96, 94],
  sistol: [118, 126, 122, 128, 126, 128],
  diastol: [76, 82, 80, 84, 82, 84]
};
const KIOSK = {
  wifi: {status:'Terhubung', ssid:'FTW-Garut-Mandiri'},
  sinyal: -58,
  heartbeat: '07.02.15',
  heartbeatDetik: 12,
  sensor: [
    {nama:'Suhu MLX90614', status:'Normal', info:'Pembacaan terakhir 36,4 °C'},
    {nama:'Nadi / SpO2 MAX30102', status:'Normal', info:'78 bpm 98%'},
    {nama:'RFID RC522', status:'Normal', info:'Kartu terakhir 04:A1:2F:9C'},
    {nama:'Tensimeter', status:'Peringatan', info:'Perlu kalibrasi ulang'}
  ]
};
const MENU = [['index.html','Dashboard'],['absensi.html','Absensi Safety Briefing'],['lainnya.html?p=hasil','Hasil Fit-to-Work'],
  ['lainnya.html?p=ergonomi','Asesmen Ergonomi'],['whatsapp.html','Notifikasi WhatsApp'],['lainnya.html?p=laporan','Laporan & Evidence SMK3L'],
  ['lainnya.html?p=personel','Data Personel'],['lainnya.html?p=kiosk','Perangkat Kiosk']];
const TXT = {FIT:'FIT',NOTE:'FIT WITH NOTE',UNFIT:'UNFIT',Hadir:'Hadir',Terlambat:'Terlambat',Belum:'Belum hadir',Terkirim:'Terkirim',Dibaca:'Dibaca',Gagal:'Gagal',Dilewati:'Dilewati'};

/* ===== 2. KOMPONEN KECIL ===== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const chip = k => k ? `<span class="chip ${k}">${TXT[k]}</span>` : '-';
const n = f => P.filter(f).length;
const hadir = () => n(p => p.hadir !== 'Belum');
const kpi = (l, v, s, c = '#0B5C8E', ic = '📊', key = '') => `<div class="card stat${key ? ' clickable' : ''}"${key ? ` role="button" tabindex="0" title="Klik untuk melihat daftar petugas" aria-label="Lihat daftar: ${l}" onclick="bukaDaftar('${key}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bukaDaftar('${key}')}"` : ''}><div class="stat-ic" style="background:${c}1a;color:${c}">${ic}</div><div class="stat-tx"><div class="muted">${l}</div><div class="num" style="color:${c}">${v}</div><div class="muted">${s}</div></div></div>`;
const head = (t, s, b = '') => `<div class="head"><div><h1>${t}</h1><div class="sub">${s}</div></div>${b}</div>`;
const table = (cols, rows) => `<div class="scroll"><table><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const bar = (l, a, b) => `<div class="row"><span>${l}</span><b>${a} / ${b}</b></div><div class="bar"><i style="width:${b ? Math.round(a / b * 100) : 0}%"></i></div>`;
const tgl = new Date().toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
const periksa = () => P.filter(p => p.suhu);
const COLS = ['Jam','Petugas','Suhu','Nadi','SpO2','Tensi','Catatan asesmen','Status','WhatsApp'];
const rowTensi = p => `${p.tensi}${p.tensiManual ? ' <span class="tag-manual">manual</span>' : ''} <button class="mini-edit" type="button" title="Input tensi manual untuk ${p.nama}" aria-label="Input tensi manual ${p.nama}" onclick="bukaTensi('${p.kartu}')">✎</button>`;
const rowCatatan = p => `${esc(p.catatan)}${p.catatanManual ? ' <span class="tag-manual">manual</span>' : ''} <button class="mini-edit" type="button" title="Edit catatan asesmen ${p.nama}" aria-label="Edit catatan asesmen ${p.nama}" onclick="bukaTensi('${p.kartu}','catatan')">✎</button>`;
const rowWA = p => `<div class="wa-cell">${chip(p.wa || 'Dilewati')}<button class="mini-btn" type="button" title="Kirim ulang pesan WhatsApp untuk ${p.nama}" aria-label="Kirim ulang pesan WhatsApp ${p.nama}" onclick="kirimUlangWA('${p.kartu}')">↻ Kirim ulang</button></div>`;
const rowP = p => [p.jam, `<b>${p.nama}</b>`, p.suhu + ' °C', p.nadi + ' bpm', p.spo2 + '%', rowTensi(p), rowCatatan(p), chip(p.status), rowWA(p)];
let filter = 'semua';

/* ===== Daftar petugas per kategori (ditampilkan saat kartu KPI diklik) ===== */
const DAFTAR = {
  hadir: {judul: 'Hadir Safety Briefing', sub: 'Petugas yang sudah melakukan tap kartu RFID pagi ini (termasuk yang terlambat).', filter: p => p.hadir !== 'Belum', info: p => `Tap kartu pukul ${p.jam} WIB · ${esc(p.catatan)}`},
  fit: {judul: 'Status FIT', sub: 'Laik bekerja tanpa catatan khusus.', filter: p => p.status === 'FIT', info: p => `Suhu ${p.suhu} °C · Nadi ${p.nadi} bpm · ${esc(p.catatan)}`},
  note: {judul: 'Status FIT WITH NOTE', sub: 'Laik bekerja dengan catatan yang perlu dievaluasi TL K3L.', filter: p => p.status === 'NOTE', info: p => `Suhu ${p.suhu} °C · Nadi ${p.nadi} bpm · ${esc(p.catatan)}`},
  unfit: {judul: 'Status UNFIT', sub: 'Tidak laik bekerja dan wajib dilaporkan ke TL K3L serta Pengawas ULP.', filter: p => p.status === 'UNFIT', info: p => `Suhu ${p.suhu} °C · Nadi ${p.nadi} bpm · ${esc(p.catatan)}`},
  belum: {judul: 'Belum Hadir', sub: 'Belum melakukan tap kartu RFID hingga briefing dimulai (termasuk yang sakit atau izin).', filter: p => p.hadir === 'Belum', info: p => `Belum tap kartu ${p.kartu}`},
  terjadwal: {judul: 'Petugas Terjadwal', sub: 'Seluruh petugas shift pagi yang dijadwalkan mengikuti safety briefing.', filter: () => true, info: p => `Kartu ${p.kartu} · ${p.hadir === 'Belum' ? 'Belum tap kartu' : 'Tap pukul ' + p.jam + ' WIB'}`},
  tepat: {judul: 'Hadir Tepat Waktu', sub: 'Tap kartu RFID sebelum pukul 07.00 WIB.', filter: p => p.hadir === 'Hadir', info: p => `Tap ${p.jam} WIB · ${esc(p.catatan)}`},
  terlambat: {judul: 'Terlambat', sub: 'Tap kartu RFID setelah pukul 07.00 WIB.', filter: p => p.hadir === 'Terlambat', info: p => `Tap ${p.jam} WIB · ${esc(p.catatan)}`},
  tidur: {judul: 'Tidur kurang dari 6 jam', sub: 'Berdasarkan asesmen mandiri fisiologi kerja petugas.', filter: p => p.tidur !== null && p.tidur < 6, info: p => `Tidur ${p.tidur} jam · ${esc(p.catatan)}`},
  lelah: {judul: 'Kelelahan tinggi', sub: 'Tingkat kelelahan tinggi hasil asesmen mandiri.', filter: p => p.lelah === 'Tinggi', info: p => `Kelelahan ${p.lelah} · Tidur ${p.tidur} jam`},
  nyeri: {judul: 'Keluhan nyeri otot', sub: 'Petugas yang melaporkan keluhan nyeri otot.', filter: p => p.nyeri, info: p => `Nyeri otot: ya · ${esc(p.catatan)}`},
  apd: {judul: 'APD tidak lengkap', sub: 'Petugas hadir dengan alat pelindung diri tidak lengkap.', filter: p => p.hadir !== 'Belum' && !p.apd, info: p => `APD tidak lengkap · ${esc(p.catatan)}`}
};

const ringkasan = () => `<div class="card ringkasan"><h2>Ringkasan Fisiologi Kerja & Ergonomi</h2><div class="grid kpi">${kpi('Tidur kurang dari 6 jam', n(p => p.tidur !== null && p.tidur < 6), 'petugas', '#8A5A00', '⚠️', 'tidur')}${kpi('Kelelahan tinggi', n(p => p.lelah === 'Tinggi'), 'petugas', '#B3261E', '❌', 'lelah')}${kpi('Keluhan nyeri otot', n(p => p.nyeri), 'petugas', '#B3261E', '❌', 'nyeri')}${kpi('APD tidak lengkap', n(p => p.hadir !== 'Belum' && !p.apd), 'petugas', '#8A5A00', '⚠️', 'apd')}</div></div>`;

const kartuK = (judul, kelas, teks, detail) => `<div class="card"><div class="muted">${judul}</div><div class="mini-chip"><span class="chip ${kelas}">${teks}</span></div><div class="muted">${detail}</div></div>`;

/* komponen baru: distribusi status Fit-to-Work */
const distribusi = () => {
  const total = P.length;
  const items = [
    {label:'FIT', v:n(p => p.status === 'FIT'), c:'#1B7F4B', key:'fit'},
    {label:'FIT WITH NOTE', v:n(p => p.status === 'NOTE'), c:'#8A5A00', key:'note'},
    {label:'UNFIT', v:n(p => p.status === 'UNFIT'), c:'#B3261E', key:'unfit'}
  ];
  return `<div>${items.map(it => `<div class="dist-item clickable" role="button" tabindex="0" title="Klik untuk melihat daftar petugas" onclick="bukaDaftar('${it.key}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bukaDaftar('${it.key}')}"><div class="dist-row"><span class="muted">${it.label}</span><b>${it.v}</b></div><div class="bar"><i style="width:${total ? Math.round(it.v / total * 100) : 0}%"></i></div></div>`).join('')}</div>`;
};

/* komponen baru: grafik pemantauan tanda vital */
const tickFmt = v => String(v).replace('.', ',');
const VITALS = [
  {key:'suhu', label:'Suhu Tubuh', ikon:'🌡️', unit:'°C', color:'#E07B00', min:35.5, max:38.5, ticks:[36, 37, 38], band:[36, 37.5], normal:'36,0–37,5 °C', fmt:v => v.toFixed(1).replace('.', ','),
    series:[{name:'Rata-rata', data:TREN.suhu}]},
  {key:'nadi', label:'Denyut Nadi', ikon:'❤️', unit:'bpm', color:'#B3261E', min:50, max:110, ticks:[60, 80, 100], band:[60, 100], normal:'60–100 bpm', fmt:v => String(Math.round(v)),
    series:[{name:'Rata-rata', data:TREN.nadi}]},
  {key:'spo2', label:'SpO2', ikon:'🫁', unit:'%', color:'#0B5C8E', min:90, max:100, ticks:[90, 95, 100], band:[95, 100], normal:'95–100%', fmt:v => String(Math.round(v)),
    series:[{name:'Rata-rata', data:TREN.spo2}]},
  {key:'tensi', label:'Tekanan Darah', ikon:'🩺', unit:'mmHg', color:'#6A3FB5', min:50, max:145, ticks:[60, 90, 120, 140], bands:[[60, 85], [90, 130]], normal:'90–130 / 60–85 mmHg', fmt:v => String(Math.round(v)),
    series:[{name:'Sistol', data:TREN.sistol, color:'#6A3FB5', band:[90, 130]}, {name:'Diastol', data:TREN.diastol, color:'#0E9BC4', band:[60, 85]}]}
];
const svgChart = c => {
  const W = 280, H = 130, L = 32, R = 10, T = 10, B = 20;
  const len = TREN.jam.length;
  const x = i => L + i * (W - L - R) / (len - 1);
  const y = v => T + (c.max - v) / (c.max - c.min) * (H - T - B);
  const bands = c.bands || [c.band];
  const bandRects = bands.map(b => `<rect x="${L}" y="${y(b[1]).toFixed(1)}" width="${W - L - R}" height="${(y(b[0]) - y(b[1])).toFixed(1)}" fill="#1B7F4B" opacity="0.10"/>`).join('');
  const grid = c.ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" stroke="#E3EAF2" stroke-width="1"/><text x="${L - 6}" y="${(y(t) + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="#5A6B7A">${tickFmt(t)}</text>`).join('');
  const lines = c.series.map(s => {
    const col = s.color || c.color;
    const pts = s.data.map((v, i) => [x(i), y(v)]);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const area = `${d} L${x(len - 1).toFixed(1)} ${(H - B).toFixed(1)} L${x(0).toFixed(1)} ${(H - B).toFixed(1)} Z`;
    const dots = s.data.map((v, i) => {
      const bd = s.band || c.band;
      const luar = bd && (v < bd[0] || v > bd[1]);
      return `<circle cx="${pts[i][0].toFixed(1)}" cy="${pts[i][1].toFixed(1)}" r="${luar ? 4.2 : 3.1}" fill="${luar ? '#B3261E' : col}" stroke="#fff" stroke-width="1.4"><title>${TREN.jam[i]} · ${s.name} ${c.fmt(v)} ${c.unit}${luar ? ' (di luar rentang normal)' : ''}</title></circle>`;
    }).join('');
    return `<path d="${area}" fill="${col}" opacity="0.08"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>${dots}`;
  }).join('');
  const xLabels = TREN.jam.map((lb, i) => `<text x="${x(i).toFixed(1)}" y="${H - 4}" text-anchor="middle" font-size="9" fill="#5A6B7A">${lb}</text>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik ${c.label}: tren ${c.series.map(s => s.name).join(' dan ')}">${bandRects}${grid}${lines}${xLabels}</svg>`;
};
const vitalStatus = c => {
  const latest = c.series.map(s => ({v: s.data[s.data.length - 1], band: s.band || c.band}));
  const luar = latest.some(o => o.band && (o.v < o.band[0] || o.v > o.band[1]));
  if (!luar) return ['FIT', 'Normal'];
  const parah = c.key === 'spo2' ? latest[0].v < 93
    : c.key === 'suhu' ? latest[0].v >= 38
    : c.key === 'nadi' ? (latest[0].v > 110 || latest[0].v < 50)
    : (latest[0].v >= 140 || latest[1].v >= 90);
  return parah ? ['UNFIT', 'Di luar batas'] : ['NOTE', 'Perlu perhatian'];
};
const latestVital = c => c.key === 'tensi'
  ? `${c.series[0].data[c.series[0].data.length - 1]}/${c.series[1].data[c.series[1].data.length - 1]}`
  : c.fmt(c.series[0].data[c.series[0].data.length - 1]);
const vital = () => {
  const panels = VITALS.map(c => {
    const [kls, st] = vitalStatus(c);
    const sumber = c.key === 'tensi'
      ? '<span class="vital-src manual">Input manual</span>'
      : '<span class="vital-src">Sensor otomatis</span>';
    const legend = c.series.map(s => `<span><i style="background:${s.color || c.color}"></i>${s.name}</span>`).join('') + sumber;
    const footKanan = c.key === 'tensi'
      ? `<button class="link-btn" type="button" onclick="bukaTensi()" title="Input hasil ukur tensimeter secara manual">✎ Input manual</button>`
      : `<span>${TREN.jam[0]}–${TREN.jam[TREN.jam.length - 1]}</span>`;
    return `<div class="vital-panel">
      <div class="vital-top">
        <div><div class="vital-label"><span class="vital-ic">${c.ikon}</span>${c.label}</div><div class="vital-val">${latestVital(c)}<small>${c.unit}</small></div></div>
        <span class="chip ${kls}">${st}</span>
      </div>
      <div class="vital-legend">${legend}</div>
      ${svgChart(c)}
      <div class="vital-foot"><span>Normal: ${c.normal}</span>${footKanan}</div>
    </div>`;
  }).join('');
  return `<div class="card vital-card">
    <div class="vital-head">
      <div><h2>Pemantauan Tanda Vital</h2><p class="muted">Suhu, nadi, SpO2 otomatis dari sensor kiosk · Tensi &amp; catatan asesmen diinput manual · Rata-rata per sesi (data contoh)</p></div>
      <span class="chip FIT">Pemantauan aktif</span>
    </div>
    <div class="vital-grid">${panels}</div>
  </div>`;
};
/* ---------- Status sensor live (SSE dari server lokal) ---------- */
const LIVE = {
  mode: /^https?:$/.test(location.protocol || '') && typeof EventSource !== 'undefined' ? 'live' : 'contoh',
  online: false, pernah: false, gagal: false,
  device: null, suhu: null, nadi: null, spo2: null, kartu: null, ts: null
};
const fmtSuhu = v => Number(v).toFixed(1).replace('.', ',');
const jamWIB = ts => {
  const d = new Date(ts);
  return isNaN(d.getTime()) ? '-' : d.toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit', second:'2-digit'}).replace(/\./g, ':');
};
const liveBar = () => {
  if (LIVE.mode !== 'live') {
    return `<div class="live-bar contoh"><span class="live-dot" aria-hidden="true"></span><div class="live-tx"><b>Mode data contoh</b><small>Untuk menerima suhu otomatis dari sensor kiosk, jalankan <code>node server.js</code> lalu buka dashboard lewat <code>http://localhost:3000/index.html</code>.</small></div></div>`;
  }
  if (!LIVE.online) {
    if (LIVE.pernah) {
      return `<div class="live-bar putus" role="status"><span class="live-dot" aria-hidden="true"></span><div class="live-tx"><b>Koneksi sensor terputus</b><small>Mencoba menyambung ulang otomatis ke server lokal…</small></div></div>`;
    }
    if (LIVE.gagal) {
      return `<div class="live-bar putus" role="status"><span class="live-dot" aria-hidden="true"></span><div class="live-tx"><b>Server sensor belum terjangkau</b><small>Pastikan <code>node server.js</code> berjalan, lalu muat ulang halaman ini.</small></div></div>`;
    }
    return `<div class="live-bar menyambung" role="status"><span class="live-dot" aria-hidden="true"></span><div class="live-tx"><b>Menyambungkan ke sensor…</b><small>Menunggu kanal data live dari server lokal.</small></div></div>`;
  }
  if (LIVE.suhu === null) {
    return `<div class="live-bar online" role="status"><span class="live-dot" aria-hidden="true"></span><div class="live-tx"><b>Sensor kiosk terhubung</b><small>Menunggu data suhu masuk dari ${esc(LIVE.device || 'kiosk')}…</small></div></div>`;
  }
  const kls = LIVE.suhu >= 38 ? 'UNFIT' : LIVE.suhu >= 37.5 ? 'NOTE' : 'FIT';
  const st = kls === 'FIT' ? 'Normal' : kls === 'NOTE' ? 'Perlu perhatian' : 'Di luar batas';
  const p = LIVE.kartu ? P.find(x => x.kartu === LIVE.kartu) : null;
  const ekstra = [
    p ? p.nama : '',
    typeof LIVE.nadi === 'number' ? LIVE.nadi + ' bpm' : '',
    typeof LIVE.spo2 === 'number' ? 'SpO2 ' + LIVE.spo2 + '%' : ''
  ].filter(Boolean).join(' · ');
  return `<div class="live-bar online" role="status"><span class="live-dot" aria-hidden="true"></span><div class="live-tx"><b>Sensor live · ${esc(LIVE.device || 'kiosk')} · Suhu ${fmtSuhu(LIVE.suhu)} °C</b><small>${ekstra ? esc(ekstra) + ' · ' : ''}pukul ${jamWIB(LIVE.ts)} WIB</small></div><span class="chip ${kls}">${st}</span></div>`;
};

const rekapKehadiran = () => {
  const items = [
    {key:'tepat', label:'Hadir tepat waktu', v:n(p => p.hadir === 'Hadir'), c:'#1B7F4B'},
    {key:'terlambat', label:'Terlambat', v:n(p => p.hadir === 'Terlambat'), c:'#8A5A00'},
    {key:'belum', label:'Belum hadir', v:n(p => p.hadir === 'Belum'), c:'#B3261E'}
  ];
  const telat = P.filter(p => p.hadir === 'Terlambat').map(p => p.nama).join(', ') || '-';
  const belum = P.filter(p => p.hadir === 'Belum').map(p => p.nama).join(', ') || '-';
  return `<div class="card rekap-card">
    <h2>Rekap Kehadiran</h2>
    <div class="grid half rekap-grid">
      <div class="rekap-col">
        <div class="sub-judul">Hari Ini</div>
        ${items.map(it => `<div class="row clickable" role="button" tabindex="0" title="Klik untuk melihat daftar petugas" onclick="bukaDaftar('${it.key}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bukaDaftar('${it.key}')}"><span>${it.label}</span><b>${it.v} / ${P.length}</b></div><div class="bar"><i style="width:${Math.round(it.v / P.length * 100)}%;background:${it.c}"></i></div>`).join('')}
        <div class="rekap-note"><div><b>Terlambat:</b> ${telat}</div><div><b>Belum hadir:</b> ${belum}</div><div class="rekap-hint">Klik baris untuk melihat daftar petugas.</div></div>
      </div>
      <div class="rekap-col">
        <div class="sub-judul">4 Hari Terakhir</div>
        ${HARI.map(h => bar(h[0], h[1], h[2])).join('')}${bar('Hari ini', hadir(), P.length)}
      </div>
    </div>
  </div>`;
};

/* ===== 3. ISI TIAP HALAMAN ===== */
const PAGES = {
  dash: () => head('Dashboard Kesiapan Kerja', tgl + (LIVE.mode === 'live' ? ' · Data sensor live' : ' · Data contoh'), '<button class="btn" onclick="location.href=\'lainnya.html?p=laporan\'">Ekspor Laporan</button>') +
    liveBar() +
    `<div class="grid kpi cols-5">${kpi('Hadir Safety Briefing', hadir() + ' / ' + P.length, 'Sudah tap kartu RFID', '#1B7F4B', '✅', 'hadir')}${kpi('FIT', n(p => p.status === 'FIT'), 'Laik bekerja', '#1B7F4B', '✅', 'fit')}${kpi('FIT WITH NOTE', n(p => p.status === 'NOTE'), 'Perlu evaluasi', '#8A5A00', '⚠️', 'note')}${kpi('UNFIT', n(p => p.status === 'UNFIT'), 'Tidak laik bekerja', '#B3261E', '❌', 'unfit')}${kpi('Belum Hadir', n(p => p.hadir === 'Belum'), 'Belum tap kartu', '#4A5B68', '⏳', 'belum')}</div>` +
    `<div class="card"><h2>Hasil Pemeriksaan Terbaru</h2><p class="table-hint muted">Suhu, nadi, dan SpO2 masuk otomatis dari sensor kiosk. Tensi dan catatan asesmen diisi manual lewat tombol <b>✎</b> pada kolom Tensi atau Catatan asesmen. Kolom WhatsApp menampilkan status pesan (Terkirim/Gagal/Dilewati) dengan tombol <b>↻ Kirim ulang</b>.</p>${table(COLS, periksa().map(rowP))}</div>` +
    vital() +
    `<div class="grid trio">
      <div class="card"><h2>Peringatan Dini WhatsApp</h2><div class="msg-grid">${P.filter(p => p.status === 'UNFIT' || p.status === 'NOTE').map(p =>
        `<div class="msg ${p.status}"><b>${TXT[p.status]} · ${p.nama} · ${p.jam}</b><br>Suhu ${p.suhu} °C, SpO2 ${p.spo2}%, tensi ${p.tensi}.</div>`).join('')}</div></div>
      <div class="card"><h2>Status Perangkat Kiosk (1 Unit)</h2>
        <div class="row"><span>Wi-Fi mandiri</span><b>${KIOSK.wifi.status}</b></div>
        <div class="row"><span>SSID</span><b>${KIOSK.wifi.ssid}</b></div>
        <div class="row"><span>Kekuatan sinyal</span><b>${KIOSK.sinyal} dBm (Kuat)</b></div>
        <div class="row"><span>Heartbeat terakhir</span><b>${KIOSK.heartbeat} WIB</b></div>
        <div class="row"><span>Sensor suhu, nadi, SpO2</span><b>Normal</b></div>
        <div class="row"><span>Tensimeter</span><b style="color:#8A5A00">Perlu kalibrasi</b></div></div>
      <div class="card"><h2>Distribusi Status Fit-to-Work</h2>${distribusi()}<p class="rekap-hint" style="margin-top:6px">Klik salah satu status untuk melihat daftar petugas.</p></div>
    </div>` +
    rekapKehadiran() +
    ringkasan(),

  absensi: () => head('Absensi Safety Briefing', tgl + ' · Apel pagi 07.00 WIB · Data contoh') +
    `<div class="grid kpi">${kpi('Terjadwal', P.length, 'Shift pagi', '#0B5C8E', '📋', 'terjadwal')}${kpi('Hadir tepat waktu', n(p => p.hadir === 'Hadir'), 'Tap sebelum 07.00', '#1B7F4B', '✅', 'tepat')}${kpi('Terlambat', n(p => p.hadir === 'Terlambat'), 'Tap setelah 07.00', '#8A5A00', '⚠️', 'terlambat')}${kpi('Belum hadir', n(p => p.hadir === 'Belum'), 'Belum tap kartu', '#B3261E', '❌', 'belum')}</div>` +
    `<div class="card"><h2>Daftar Kehadiran Hari Ini</h2>${table(['No','Petugas','ID Kartu RFID','Jam tap','Kehadiran','Hasil FTW'],
      P.map((p, i) => [i + 1, `<b>${p.nama}</b>`, `<code>${p.kartu}</code>`, p.jam, chip(p.hadir), chip(p.status)]))}</div>`,

  wa: () => { const ok = WA.filter(w => w.detik), rata = ok.length ? (ok.reduce((a, w) => a + w.detik, 0) / ok.length).toFixed(1) : '-';
    return head('Notifikasi WhatsApp', 'Gateway, template pesan, dan riwayat pengiriman · Data contoh', '<button class="btn" onclick="kirimUji()">Kirim Pesan Uji</button>') +
    `<div class="grid half"><div class="card"><h2>Status Gateway</h2>
      <div class="row"><span>Koneksi</span><b>Terhubung (contoh)</b></div>
      <div class="row"><span>Nomor pengirim</span><b>+62 8xx-xxxx-0000</b></div>
      <div class="row"><span>Rata-rata waktu kirim</span><b>${rata} dtk</b></div></div>
    <div class="card"><h2>Penerima</h2>
      <div class="row"><span>TL K3L</span><b>UNFIT + NOTE</b></div>
      <div class="row"><span>Pengawas ULP</span><b>UNFIT + NOTE</b></div>
      <div class="row"><span>Pegawai bersangkutan</span><b>Saran pemulihan</b></div></div>
    <div class="card"><h2>Template Pesan</h2><div class="wa">PERINGATAN FIT-TO-WORK
Nama: [nama]
Status: [status]
Suhu [suhu] °C · Nadi [nadi] bpm · SpO2 [spo2]%</div></div></div>
    <div class="card"><h2>Riwayat Pengiriman <span class="muted">(target H2: kurang dari 5 detik)</span></h2>${table(['Jam','Penerima','Isi','Status','Waktu kirim'],
      WA.map(w => [w.jam, w.penerima, w.isi, chip(w.status), w.detik ? `<b style="color:${w.detik < 5 ? '#176B40' : '#A3231B'}">${w.detik} dtk</b>` : '-']))}</div>`; },

  lain: () => { const p = new URLSearchParams(location.search).get('p');
    if (p === 'hasil') return head('Hasil Fit-to-Work', 'Filter berdasarkan status kesiapan kerja', `<select aria-label="Filter status" onchange="filter=this.value;render()">${[['semua','Semua status'],['FIT','FIT'],['NOTE','FIT WITH NOTE'],['UNFIT','UNFIT']].map(o => `<option value="${o[0]}" ${filter === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`) +
      `<div class="card">${table(COLS, periksa().filter(x => filter === 'semua' || x.status === filter).map(rowP))}</div>`;
    if (p === 'ergonomi') return head('Asesmen Ergonomi', 'Hasil asesmen mandiri petugas · Data contoh') + ringkasan() +
      `<div class="card"><h2>Hasil Asesmen</h2>${table(['Petugas','Jam tidur','Kelelahan','Nyeri otot','APD','Status'], periksa().map(x => [`<b>${x.nama}</b>`, x.tidur + ' jam', x.lelah, x.nyeri ? 'Ya' : 'Tidak', x.apd ? 'Lengkap' : 'Tidak lengkap', chip(x.status)]))}</div>`;
    if (p === 'kiosk') {
      const k = KIOSK;
      const kuat = k.sinyal >= -60 ? ['FIT','Kuat'] : k.sinyal >= -75 ? ['NOTE','Sedang'] : ['UNFIT','Lemah'];
      const hb = k.heartbeatDetik < 60 ? ['FIT','Online'] : k.heartbeatDetik < 180 ? ['NOTE','Tertunda'] : ['UNFIT','Terputus'];
      const kls = {Normal:'FIT', Peringatan:'NOTE', Error:'UNFIT'};
      const lebar = Math.max(0, Math.min(100, Math.round((k.sinyal + 100) / 60 * 100)));
      return head('Perangkat Kiosk', 'Status kiosk ESP32 (1 unit) · Data contoh') +
        `<div class="grid kpi">
          ${kartuK('Koneksi Wi-Fi mandiri', k.wifi.status === 'Terhubung' ? 'FIT' : 'UNFIT', k.wifi.status, 'Jaringan: ' + k.wifi.ssid)}
          <div class="card stat"><div class="stat-ic" style="background:#8A5A001a;color:#8A5A00">📶</div><div class="stat-tx"><div class="muted">Kekuatan sinyal</div><div style="margin:10px 0"><span class="chip ${kuat[0]}">${kuat[1]}</span> <b>${k.sinyal} dBm</b></div><div class="bar"><i style="width:${lebar}%"></i></div><div class="muted">Skala: -100 dBm (lemah) sampai 0 dBm (kuat)</div></div></div>
          ${kartuK('Heartbeat terakhir', hb[0], hb[1], k.heartbeat + ' WIB · ' + k.heartbeatDetik + ' detik lalu')}
        </div>
        <h2 class="section-title">Status Sensor & Modul</h2>
        <div class="grid kpi">${k.sensor.map(x => kartuK(x.nama, kls[x.status], x.status, x.info)).join('')}</div>`;
    }
    if (p === 'laporan') return head('Laporan & Evidence SMK3L', 'Unduh data pemeriksaan sebagai bukti audit') +
      `<div class="card"><h2>Ekspor Data</h2><p class="muted">Berkas CSV bisa dibuka di Excel.</p><button class="btn" onclick="unduh()">Unduh CSV</button></div>`;
    if (p === 'personel') return head('Data Personel', 'Daftar petugas dan kartu RFID') +
      `<div class="card">${table(['Nama','ID Kartu RFID','Status hari ini'], P.map(x => [`<b>${x.nama}</b>`, `<code>${x.kartu}</code>`, chip(x.hadir)]))}</div>`;
    return head(MENU.find(m => m[0].endsWith('p=' + p))?.[1] || 'Halaman', 'Halaman ini belum dibuat') +
      '<div class="card"><h2>Dalam pengembangan</h2><p class="muted">Tambahkan isinya di js/app.js pada bagian PAGES.lain.</p></div>'; }
};

/* ===== 4. AKSI & PENGGAMBARAN ===== */
let toastEl = null;
function toast(t) {
  if (toastEl) toastEl.remove();
  const d = document.createElement('div');
  d.className = 'toast';
  d.setAttribute('role', 'status');
  d.textContent = t;
  document.body.appendChild(d);
  toastEl = d;
  window.setTimeout(() => { d.classList.add('show'); }, 10);
  window.setTimeout(() => { d.classList.remove('show'); d.remove(); if (toastEl === d) toastEl = null; }, 3400);
}
function kirimUji() { // simulasi saja; pengiriman asli perlu server (lihat penjelasan di chat)
  WA.unshift({jam:new Date().toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'}), penerima:'TL K3L', isi:'Pesan uji', status:'Terkirim', detik:+(2 + Math.random() * 2).toFixed(1)});
  render();
  toast('Pesan uji dikirim ke TL K3L');
}
/* Kirim ulang pesan WhatsApp untuk satu petugas (simulasi) */
function kirimUlangWA(kartu) {
  const p = P.find(x => x.kartu === kartu);
  if (!p) return;
  const sebelumnya = p.wa || 'Dilewati';
  const jam = new Date().toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
  const detik = +(1.8 + Math.random() * 2.2).toFixed(1);
  const statusTeks = TXT[p.status] || 'Belum diperiksa';
  p.wa = 'Terkirim';
  p.waUlang = true;
  WA.unshift({jam, penerima:'TL K3L', isi:`${p.nama} · ${statusTeks}`, status:'Terkirim', detik});
  render();
  toast(`Pesan WhatsApp untuk ${p.nama} dikirim ulang (${sebelumnya} → Terkirim) · ${detik} dtk`);
}
function unduh() {
  const baris = [['Jam','Petugas','Suhu','Nadi','SpO2','Tensi','Catatan','Status'], ...periksa().map(p => [p.jam, p.nama, p.suhu, p.nadi, p.spo2, p.tensi, p.catatan, TXT[p.status]])];
  const a = Object.assign(document.createElement('a'), {href:URL.createObjectURL(new Blob([baris.map(r => r.join(',')).join('\n')], {type:'text/csv'})), download:'laporan-ftw.csv'});
  a.click();
  toast('Berkas CSV siap diunduh');
}
function escDaftar(e) { if (e.key === 'Escape') tutupDaftar(); }
function tutupDaftar() {
  const m = document.getElementById('modalDaftar');
  if (m) m.remove();
  document.removeEventListener('keydown', escDaftar);
}
function bukaDaftar(key) {
  const d = DAFTAR[key];
  if (!d) return;
  const rows = P.filter(d.filter);
  const item = p => `<li class="daftar-item">
      <div class="daftar-utama"><b>${p.nama}</b><code>${p.kartu}</code></div>
      <div class="daftar-chip">${chip(p.hadir)}${p.status ? chip(p.status) : ''}</div>
      <div class="daftar-info muted">${d.info ? d.info(p) : ''}</div>
    </li>`;
  document.body.insertAdjacentHTML('beforeend', `<div class="modal-overlay" id="modalDaftar" onclick="if(event.target===this)tutupDaftar()">
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalJudul">
      <div class="modal-head">
        <div><div class="modal-kicker">${d.judul}</div><h2 id="modalJudul">${rows.length} petugas</h2></div>
        <button class="modal-x" type="button" aria-label="Tutup daftar" onclick="tutupDaftar()">&times;</button>
      </div>
      <p class="muted modal-sub">${d.sub || ''}</p>
      ${rows.length ? `<ul class="daftar">${rows.map(item).join('')}</ul>` : '<div class="empty">Tidak ada petugas pada kategori ini.</div>'}
      <div class="modal-foot"><button class="btn" type="button" onclick="tutupDaftar()">Tutup</button></div>
    </div>
  </div>`);
  document.addEventListener('keydown', escDaftar);
  const x = document.querySelector('#modalDaftar .modal-x');
  if (x) x.focus();
}
/* ---------- Input Tensi Manual (tensi diukur manual, bukan sensor) ---------- */
const parseTensi = t => {
  const m = /^\s*(\d{2,3})\s*\/\s*(\d{2,3})\s*$/.exec(t || '');
  return m ? [Number(m[1]), Number(m[2])] : null;
};
const angkaTensi = v => {
  const s = String(v ?? '').trim();
  return /^\d+$/.test(s) ? Number(s) : NaN;
};
const validasiTensi = (sys, dia) => {
  if (!Number.isInteger(sys) || !Number.isInteger(dia)) return 'Isi angka sistolik dan diastolik (bilangan bulat) terlebih dahulu.';
  if (sys < 70 || sys > 250) return 'Sistolik harus di antara 70–250 mmHg.';
  if (dia < 40 || dia > 150) return 'Diastolik harus di antara 40–150 mmHg.';
  if (sys <= dia) return 'Sistolik harus lebih besar daripada diastolik.';
  return '';
};
const LABEL_TENSI = {FIT:'Normal', NOTE:'Perlu perhatian', UNFIT:'Di luar batas'};
const kategoriTensi = (sys, dia) => {
  if (sys >= 140 || dia >= 90) return ['UNFIT', 'Perlu evaluasi TL K3L'];
  if (sys > 130 || dia > 85 || sys < 90 || dia < 60) return ['NOTE', 'Sedikit di luar rentang normal'];
  return ['FIT', 'Dalam rentang normal'];
};
function escTensi(e) { if (e.key === 'Escape') tutupTensi(); }
function tutupTensi() {
  const m = document.getElementById('modalTensi');
  if (m) m.remove();
  document.removeEventListener('keydown', escTensi);
}
function pratinjauTensi() {
  const sysEl = document.getElementById('tensiSistol');
  const diaEl = document.getElementById('tensiDiastol');
  const el = document.getElementById('tensiPreview');
  if (!sysEl || !diaEl || !el) return;
  const sys = angkaTensi(sysEl.value);
  const dia = angkaTensi(diaEl.value);
  if (!sysEl.value.trim() && !diaEl.value.trim()) {
    el.innerHTML = '<span class="muted">Masukkan angka sistolik dan diastolik untuk melihat kategori.</span>';
    return;
  }
  const pesan = validasiTensi(sys, dia);
  if (pesan) { el.innerHTML = `<span class="muted">${pesan}</span>`; return; }
  const [kls, ket] = kategoriTensi(sys, dia);
  el.innerHTML = `<span class="chip ${kls}">${LABEL_TENSI[kls]}</span> <span class="muted">· ${ket}</span>`;
}
function prefillTensi() {
  const sel = document.getElementById('tensiPetugas');
  if (!sel) return;
  const p = P.find(x => x.kartu === sel.value);
  const sysEl = document.getElementById('tensiSistol');
  const diaEl = document.getElementById('tensiDiastol');
  const catEl = document.getElementById('tensiCatatan');
  const err = document.getElementById('tensiError');
  const info = document.getElementById('tensiSaatIni');
  const m = p ? parseTensi(p.tensi) : null;
  if (sysEl) sysEl.value = m ? String(m[0]) : '';
  if (diaEl) diaEl.value = m ? String(m[1]) : '';
  if (catEl) catEl.value = p && p.catatan && p.catatan !== '-' ? p.catatan : '';
  if (err) { err.hidden = true; err.textContent = ''; }
  if (info) info.textContent = p
    ? `Nilai saat ini: ${p.tensi || '-'} mmHg${p.tensiManual ? ' (input manual)' : ' (data contoh)'} · ${p.jam === '-' ? 'Belum diperiksa' : 'Diperiksa pukul ' + p.jam + ' WIB'}`
    : '';
  pratinjauTensi();
}
function bukaTensi(kartu, fokus) {
  if (document.getElementById('modalTensi')) tutupTensi();
  const list = periksa();
  if (!list.length) { toast('Belum ada petugas yang diperiksa'); return; }
  const pilih = kartu && list.some(p => p.kartu === kartu) ? kartu : list[0].kartu;
  const opsi = list.map(p => `<option value="${p.kartu}"${p.kartu === pilih ? ' selected' : ''}>${p.nama} · ${p.kartu}</option>`).join('');
  const keCatatan = fokus === 'catatan';
  document.body.insertAdjacentHTML('beforeend', `<div class="modal-overlay" id="modalTensi" onclick="if(event.target===this)tutupTensi()">
    <div class="modal-card modal-tensi" role="dialog" aria-modal="true" aria-labelledby="judulTensi">
      <div class="modal-head">
        <div><div class="modal-kicker">Pemeriksaan · Input Manual</div><h2 id="judulTensi">Input Tensi &amp; Catatan Asesmen</h2></div>
        <button class="modal-x" type="button" aria-label="Tutup form pemeriksaan" onclick="tutupTensi()">&times;</button>
      </div>
      <p class="muted modal-sub">Suhu, nadi, dan SpO2 terisi otomatis dari sensor kiosk. Tekanan darah (hasil ukur tensimeter) dan catatan asesmen diisi manual di sini. <em>(Simulasi — data tersimpan selama halaman terbuka.)</em></p>
      <form class="form-tensi" onsubmit="event.preventDefault();simpanTensi()">
        <label class="field"><span>Petugas</span>
          <select id="tensiPetugas" onchange="prefillTensi()">${opsi}</select>
          <small class="muted" id="tensiSaatIni"></small>
        </label>
        <div class="field-row">
          <label class="field"><span>Sistolik (mmHg)</span>
            <input id="tensiSistol" type="number" min="70" max="250" step="1" inputmode="numeric" placeholder="mis. 120" oninput="pratinjauTensi()" required>
          </label>
          <label class="field"><span>Diastolik (mmHg)</span>
            <input id="tensiDiastol" type="number" min="40" max="150" step="1" inputmode="numeric" placeholder="mis. 80" oninput="pratinjauTensi()" required>
          </label>
        </div>
        <div class="tensi-preview" id="tensiPreview" aria-live="polite"></div>
        <label class="field"><span>Catatan asesmen <span class="tag-manual">manual</span></span>
          <textarea id="tensiCatatan" rows="2" maxlength="120" placeholder="mis. Tidur 5 jam, APD tidak lengkap" aria-describedby="tensiCatatanInfo"></textarea>
          <small class="muted" id="tensiCatatanInfo">Diisi manual oleh petugas / TL K3L · maks. 120 karakter · kosongkan untuk tanda “–”.</small>
        </label>
        <div class="form-error" id="tensiError" role="alert" hidden></div>
        <div class="modal-foot">
          <button class="btn btn-ghost" type="button" onclick="tutupTensi()">Batal</button>
          <button class="btn" type="submit">Simpan Pemeriksaan</button>
        </div>
      </form>
    </div>
  </div>`);
  document.addEventListener('keydown', escTensi);
  prefillTensi();
  const target = document.getElementById(keCatatan ? 'tensiCatatan' : 'tensiSistol');
  if (target) target.focus();
}
function simpanTensi() {
  const sel = document.getElementById('tensiPetugas');
  const sysEl = document.getElementById('tensiSistol');
  const diaEl = document.getElementById('tensiDiastol');
  const catEl = document.getElementById('tensiCatatan');
  const err = document.getElementById('tensiError');
  if (!sel || !sysEl || !diaEl) return;
  const sys = angkaTensi(sysEl.value);
  const dia = angkaTensi(diaEl.value);
  const pesan = validasiTensi(sys, dia);
  if (pesan) {
    if (err) { err.textContent = pesan; err.hidden = false; }
    (!Number.isInteger(sys) || sys < 70 || sys > 250 ? sysEl : diaEl).focus();
    return;
  }
  const p = P.find(x => x.kartu === sel.value);
  if (!p) {
    if (err) { err.textContent = 'Petugas tidak ditemukan.'; err.hidden = false; }
    return;
  }
  p.tensi = `${sys}/${dia}`;
  p.tensiManual = true;
  if (catEl) {
    p.catatan = catEl.value.replace(/\s+/g, ' ').trim() || '-';
    p.catatanManual = true;
  }
  // Perbarui titik terakhir grafik tensi dengan rata-rata petugas yang diperiksa
  const semua = periksa().map(x => parseTensi(x.tensi)).filter(Boolean);
  if (semua.length) {
    TREN.sistol[TREN.sistol.length - 1] = Math.round(semua.reduce((a, x) => a + x[0], 0) / semua.length);
    TREN.diastol[TREN.diastol.length - 1] = Math.round(semua.reduce((a, x) => a + x[1], 0) / semua.length);
  }
  tutupTensi();
  render();
  const [kls, ket] = kategoriTensi(sys, dia);
  const hasil = `${LABEL_TENSI[kls]}${kls === 'FIT' ? '' : ' — ' + ket.charAt(0).toLowerCase() + ket.slice(1)}`;
  toast(`Pemeriksaan ${p.nama} disimpan · Tensi ${sys}/${dia} mmHg: ${hasil}${p.catatan !== '-' ? ' · Catatan: ' + p.catatan : ''}`);
}
function render() { $('main').innerHTML = PAGES[document.body.dataset.page](); }
function pasangSidebar() {
  const cur = (location.pathname.split('/').pop() || 'index.html') + location.search;
  const user = (typeof authUsername === 'function' && authUsername()) || 'admin';
  $('#sidebar').innerHTML = `<div class="logo"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#FFC72C"/><path d="M22 7 12 22h7l-2 11 11-16h-7z" fill="#0B5C8E"/></svg><div><b>FTW Monitor</b><div style="font-size:12px;opacity:.85">PLN UP3 Garut</div></div></div>
  <nav>${MENU.map(m => `<a href="${m[0]}" class="${m[0] === cur ? 'active' : ''}">${m[1]}</a>`).join('')}</nav>
  <div class="side-foot">
    <div class="side-user">
      <span class="side-avatar" aria-hidden="true">${esc((user.charAt(0) || 'A').toUpperCase())}</span>
      <div><small>Admin</small><b id="sideUserNama">${esc(user)}</b></div>
    </div>
    <button class="side-logout" type="button" onclick="keluarAdmin()" title="Keluar dari dashboard">Keluar</button>
  </div>`;
}

/* ---------- Integrasi data sensor live dari server lokal ---------- */
function terapkanReading(d) {
  if (!d || typeof d.suhu !== 'number' || !Number.isFinite(d.suhu)) return;
  LIVE.online = true;
  LIVE.pernah = true;
  LIVE.gagal = false;
  LIVE.device = d.device_id || LIVE.device || 'kiosk';
  LIVE.suhu = d.suhu;
  LIVE.nadi = typeof d.nadi === 'number' ? d.nadi : null;
  LIVE.spo2 = typeof d.spo2 === 'number' ? d.spo2 : null;
  LIVE.kartu = d.kartu || null;
  LIVE.ts = d.ts || new Date().toISOString();
  if (d.kartu) {
    const p = P.find(x => x.kartu === d.kartu);
    if (p) {
      p.suhu = d.suhu;
      if (typeof d.nadi === 'number') p.nadi = d.nadi;
      if (typeof d.spo2 === 'number') p.spo2 = d.spo2;
    }
  }
  render();
}
function mulaiLiveSensor() {
  if (LIVE.mode !== 'live') return;
  const es = new EventSource('/api/stream');
  es.onopen = () => { LIVE.online = true; LIVE.pernah = true; LIVE.gagal = false; render(); };
  es.onmessage = ev => { try { terapkanReading(JSON.parse(ev.data)); } catch (e) { /* abaikan data rusak */ } };
  es.onerror = () => {
    LIVE.online = false; LIVE.gagal = true; render();
    // Sesi bisa saja habis / di-logout: cek lalu arahkan ke halaman login
    if (typeof cekSesiServer === 'function') cekSesiServer();
  };
}

async function mulaiDashboard() {
  pasangSidebar();
  render();
  mulaiLiveSensor();
  if (typeof cekStatusLogin === 'function') {
    const st = await cekStatusLogin();
    if (st && st.login && st.username) {
      const nama = document.getElementById('sideUserNama');
      if (nama) nama.textContent = st.username;
      const avatar = document.querySelector('.side-avatar');
      if (avatar) avatar.textContent = (st.username.charAt(0) || 'A').toUpperCase();
    }
  }
}

(async function mulai() {
  if (typeof jagaHalaman === 'function') {
    let boleh = false;
    try { boleh = await jagaHalaman(); } catch (e) { boleh = false; }
    if (!boleh) return;
  }
  await mulaiDashboard();
})();
