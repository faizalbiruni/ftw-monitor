# FTW Monitor — PLN UP3 Garut

Dashboard kesiapan kerja (Fit-to-Work) statis + server lokal untuk menerima data sensor kiosk (ESP32) secara live.

## Isi folder

| Berkas | Fungsi |
|---|---|
| `ftw-dashboard/` | Dashboard statis (HTML + `css/style.css` + `js/app.js`) |
| `ftw-dashboard/login.html` | Halaman login admin sebelum masuk dashboard |
| `ftw-dashboard/js/auth.js` | Logika login, cek sesi, dan logout di browser |
| `server.js` | Server lokal: menyajikan dashboard, login admin, menerima data sensor, menyiarkan live (SSE) |
| `tools/simulator.js` | Pengirim data suhu dummy (pengganti ESP32 untuk uji coba) |
| `package.json` | Daftar paket & skrip (`npm start`, `npm run sim`) |

## 1. Prasyarat

- Node.js 18 atau lebih baru (di PC ini sudah v25).
- Browser Chrome/Edge.
- Paket `express` (lihat langkah 2).

## 2. Instalasi

Buka terminal di folder proyek ini, lalu:

```powershell
npm install express
```

> Jika PowerShell menolak `npm` (execution policy), gunakan `npm.cmd install express`,
> atau jalankan dari Command Prompt (`cmd`), atau izinkan sekali:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## 3. Menjalankan (2 terminal)

**Terminal 1 — server + dashboard:**

```powershell
node server.js
```

Buka di browser: `http://localhost:3000/login.html` (atau `http://localhost:3000/`).

**Login admin bawaan:**

| Username | Password |
|---|---|
| `admin` | `admin123` |

Masukkan username & password di halaman login, lalu dashboard terbuka. Sebelum login, semua halaman dashboard (`index.html`, `absensi.html`, `whatsapp.html`, `lainnya.html`) dan API data akan diarahkan/ditolak server. Tombol **Keluar** ada di bagian bawah sidebar untuk logout.

Ganti akun admin lewat environment variable sebelum menjalankan server:

```powershell
$env:ADMIN_USER = "admin-upt"
$env:ADMIN_PASS = "password-kuat-anda"
node server.js
```

> Catatan: sesi login disimpan di memori server (berlaku 8 jam; restart server = semua admin harus login ulang).
> Bila dashboard dibuka langsung dari file (`file://`) atau di-hosting statis tanpa `server.js`, login diperiksa di browser memakai akun demo `admin` / `admin123`.

Dari perangkat lain di jaringan yang sama, gunakan alamat **LAN** yang dicetak server, misalnya `http://192.168.1.10:3000/login.html`. Jika belum bisa diakses, izinkan port 3000 di Windows Firewall (PowerShell sebagai Administrator):

```powershell
netsh advfirewall firewall add rule name="FTW Dashboard" dir=in action=allow protocol=TCP localport=3000
```

**Terminal 2 — simulator sensor suhu:**

```powershell
node tools/simulator.js
```

Simulator mengirim suhu dummy tiap 2 detik bergantian untuk 6 petugas. Di dashboard akan muncul bar **“Sensor live”** dan suhu pada baris petugas ikut berubah.

Bar status di atas dashboard menampilkan status koneksi dan suhu terakhir:

- **Normal** bila suhu < 37,5 °C
- **Perlu perhatian** bila suhu 37,5–< 38,0 °C
- **Di luar batas** bila suhu ≥ 38,0 °C

Pembacaan sensor memperbarui angka suhu (dan nadi/SpO2 bila dikirim) pada petugas sesuai `kartu`. Status Fit-to-Work, KPI, serta grafik rata-rata tanda vital tetap memakai data asesmen/contoh sampai alur asesmen lengkap terpasang.

Opsi simulator:

```powershell
node tools/simulator.js --once                     # kirim 1x untuk semua petugas lalu selesai
node tools/simulator.js --interval 1000            # kirim tiap 1 detik
node tools/simulator.js --url http://192.168.1.10:3000/api/readings
node tools/simulator.js --key rahasia-kiosk --device kiosk-sim
node tools/simulator.js --help
```

> Dashboard yang dibuka langsung dari file (`file:///.../login.html`) tetap berjalan dengan data contoh.
> Data live hanya aktif bila dashboard dibuka lewat `http://localhost:3000` (atau IP server).

## 4. API server

Semua endpoint ada di `http://<IP-PC>:3000`.

| Method | Endpoint | Keterangan |
|---|---|---|
| `POST` | `/api/login` | Login admin (`username`, `password`); memasang cookie sesi HttpOnly. |
| `POST` | `/api/logout` | Menghapus sesi admin. |
| `GET` | `/api/me` | Cek sesi admin yang aktif (`401` bila belum login). |
| `POST` | `/api/readings` | Menerima data sensor. Header `X-API-Key` wajib (tanpa sesi admin). |
| `GET` | `/api/latest` | Pembacaan terakhir. Wajib login admin. |
| `GET` | `/api/history?limit=50` | Riwayat pembacaan (maks. 500 di memori). Wajib login admin. |
| `GET` | `/api/stream` | Siaran real-time (SSE) untuk dashboard. Wajib login admin. |
| `GET` | `/api/health` | Status server & jumlah dashboard terhubung (publik). |

Endpoint dashboard (`/api/latest`, `/api/history`, `/api/stream`) memakai cookie sesi `ftw_session` yang dipasang oleh `/api/login`. Percobaan login yang salah dibatasi maksimal 5 kali per 10 menit per IP (setelah itu dibalas `429`).

Contoh body `POST /api/readings`:

```json
{
  "device_id": "kiosk-01",
  "kartu": "04:A1:2F:9C",
  "suhu": 36.4,
  "nadi": 78,
  "spo2": 98
}
```

- `suhu` wajib, angka 30–45 °C.
- `nadi` (30–220 bpm) dan `spo2` (50–100%) opsional.
- `kartu` opsional; jika diisi ID kartu petugas yang terdaftar, suhu/nadi/SpO2 pada baris petugas itu yang ikut berubah di dashboard.
- Respons sukses: `HTTP 201` dengan `{ "ok": true, "rec": { ... } }`.

Uji cepat dari PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/readings `
  -Headers @{'X-API-Key'='rahasia-kiosk'} -ContentType 'application/json' `
  -Body '{"device_id":"kiosk-01","kartu":"04:A1:2F:9C","suhu":36.4}'
```

## 5. Menghubungkan ESP32

Sketsa contoh siap pakai (sudah lolos uji kompilasi untuk **ESP32 Dev Module**):

```text
firmware/ftw_sensor/ftw_sensor.ino
```

Buka file itu di Arduino IDE, lalu ganti `WIFI_SSID`, `WIFI_PASS`, `SERVER_URL` (IP LAN PC server), dan `KARTU` (kartu RFID petugas). Alat yang dipakai:

| Komponen | Versi |
|---|---|
| Arduino IDE | 2.3.11 |
| Core board ESP32 (`esp32:esp32`) | 4.0.0 |
| Library `Adafruit MLX90614 Library` | 2.1.7 |
| Library `Adafruit BusIO` (dependensi) | 1.17.4 |

Di firmware ESP32, arahkan ke alamat LAN PC server:

```cpp
const char* SERVER_URL = "http://192.168.1.10:3000/api/readings";
const char* API_KEY    = "rahasia-kiosk";
```

```cpp
http.begin(SERVER_URL);
http.addHeader("Content-Type", "application/json");
http.addHeader("X-API-Key", API_KEY);
String body = String("{\"device_id\":\"kiosk-01\",\"kartu\":\"") + kartu +
              "\",\"suhu\":" + String(suhu, 1) + "}";
int code = http.POST(body);   // sukses bila HTTP 201 (2xx)
```

Pastikan ESP32 dan PC server berada di jaringan yang sama (Wi-Fi 2.4 GHz). Ganti API key sebelum dipakai di luar demo:

```powershell
$env:API_KEY = "kunci-rahasia-baru"
node server.js
# terminal lain:
node tools/simulator.js --key kunci-rahasia-baru
```

## 6. Catatan

- Data pembacaan disimpan **di memori** server; riwayat hilang saat server dimatikan. Untuk penyimpanan permanen, tambahkan database (misalnya SQLite/Neon).
- Tensi dan catatan asesmen tetap diinput manual di dashboard; saat ini perubahan manual hanya tersimpan di memori browser.
- Jika nanti dashboard di-hosting di HTTPS (misalnya Vercel), ESP32 harus mengirim ke endpoint HTTPS dan browser tidak bisa memanggil server `http://` lokal (mixed content).
- Server ini ditujukan untuk jaringan lokal kiosk; jangan buka port 3000 ke internet tanpa HTTPS dan penggantian password admin (`ADMIN_PASS`).
- Akun admin bawaan (`admin` / `admin123`) hanya untuk demo; ganti sebelum dipakai di lapangan. Cookie sesi belum bertanda `Secure` karena server LAN berjalan di HTTP biasa.
