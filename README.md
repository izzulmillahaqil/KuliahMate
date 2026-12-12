# KuliahMate

KuliahMate adalah aplikasi pendamping perkuliahan untuk mengelola semester, mata kuliah, jadwal, tugas, catatan, dan aktivitas belajar. Satu frontend React Native mendukung Android dan web, sedangkan Express menyediakan API dan MySQL menyimpan data per pengguna.

## Fitur

- Akun, sesi masuk/keluar, dan rute API terlindungi.
- Pengelolaan semester, termasuk penanda semester aktif.
- Pengelolaan mata kuliah, jadwal mingguan, tugas/ujian, dan catatan kuliah.
- Beranda dengan jadwal hari ini, tenggat mendatang, ringkasan, dan statistik aktivitas.
- Pencarian dan filter untuk catatan serta tugas.
- Antarmuka Bahasa Indonesia dengan navigasi dan tata letak responsif.

## Teknologi

- Frontend: React Native, Expo SDK 57, Expo Router, JavaScript, NativeWind, Lucide React Native, Axios.
- Backend: Node.js 22.13+, Express 5, mysql2, Zod, bcrypt, JWT.
- Database: MySQL 8, InnoDB.
- Target frontend: Android dan web dari basis kode bersama.

## Tangkapan layar

Belum ada tangkapan layar yang disertakan. Tambahkan gambar yang diambil dari aplikasi aktual ke `docs/screenshots/` dan tautkan di bagian ini setelah tersedia.

## Instalasi

Prasyarat: Node.js 22.13 atau lebih baru, npm, MySQL 8 untuk penggunaan penuh, dan Android Studio/emulator jika mengembangkan Android.

```powershell
cd backend
npm install
cd ..\mobile
npm install
```

Frontend dan backend memiliki `package.json` masing-masing; tidak ada workspace npm root. Jangan menambahkan `.env` ke Git.

## Database

1. Buat database dan akun MySQL lokal mengikuti [panduan database](database/README.md).
2. Terapkan `database/schema.sql` ke database `kuliahmate`.
3. Untuk database lama, jalankan migrasi yang relevan sebagaimana dijelaskan di panduan database, termasuk migrasi semester dan jenis tugas bila tabel lama belum memiliki kolom tersebut.
4. Isi konfigurasi backend dan jalankan `npm run db:check` dari `backend`.

Contoh impor di PowerShell dari root:

```powershell
Get-Content -Raw database/schema.sql | mysql -u root -p
```

## Environment

Salin `backend/.env.example` menjadi `backend/.env`, lalu isi konfigurasi lokal. `JWT_SECRET` harus berupa nilai acak rahasia yang kuat (setidaknya 32 byte). Aktifkan `DB_SSL=true` pada koneksi jarak jauh dan sediakan CA tepercaya melalui `DB_SSL_CA` bila diperlukan. Jangan commit file `.env`, kredensial, token, atau sertifikat privat.

Salin `mobile/.env.example` menjadi `mobile/.env` bila perlu mengubah URL API. `EXPO_PUBLIC_API_URL` bukan tempat untuk menyimpan rahasia karena nilainya disertakan dalam aplikasi klien. Default `localhost` sesuai browser di komputer yang sama; Android emulator biasanya memerlukan `http://10.0.2.2:3000/api/v1`, sedangkan perangkat fisik memerlukan alamat IP komputer yang dapat dijangkau.

## Menjalankan backend

```powershell
cd backend
npm run dev
```

API memakai prefix `/api/v1`. Periksa `GET http://localhost:3000/api/v1/health` untuk memastikan server merespons. Periksa koneksi MySQL dengan `npm run db:check`.

## Pengembangan Android

Pastikan server API berjalan dan URL API dapat dijangkau dari emulator/perangkat.

```powershell
cd mobile
npm run android
```

Perintah tersebut menjalankan Expo dan membuka proyek pada emulator/perangkat Android yang tersedia. Gunakan `npm start` bila ingin memilih target dari Expo Dev Tools.

## Pengembangan web

```powershell
cd mobile
npm run web
```

Expo menjalankan aplikasi web pada alamat lokal yang ditampilkan di terminal. Pastikan `CLIENT_ORIGIN` backend mengizinkan origin frontend yang digunakan.

## Pengujian dan pemeriksaan

Tes backend dijalankan dengan Node test runner. Tes layanan memakai repositori tiruan; tes tersebut tidak memerlukan database dan bukan pengganti tes integrasi MySQL.

```powershell
cd backend
npm test
npm run db:check
```

`db:check` memerlukan MySQL dan konfigurasi lingkungan yang valid. Saat dokumentasi ini diperbarui, `npm test` berhasil: 11 tes lulus, mencakup autentikasi, validasi, kepemilikan data, CRUD modul, overlap jadwal, dan perhitungan dashboard. Koneksi MySQL langsung belum dapat diverifikasi di lingkungan audit karena negosiasi TLS/sertifikat database gagal. Audit advisori `npm audit` juga tidak memperoleh respons endpoint registri dari lingkungan ini. Belum dilakukan pemeriksaan console browser atau screenshot visual otomatis.

## Dokumentasi API

Daftar endpoint, perlindungan autentikasi, parameter, dan bentuk permintaan tersedia di [docs/API.md](docs/API.md). Semua endpoint bisnis memerlukan sesi autentikasi.

## Batasan yang diketahui

- Belum ada tes integrasi yang menjalankan API terhadap server MySQL sungguhan.
- Tes otomatis frontend, pemeriksaan browser console, dan tangkapan layar Android/web belum tersedia.
- Pemeriksaan advisori dependensi memerlukan akses ke npm registry; audit tidak berhasil terhubung pada pemeriksaan terakhir.
- `study_sessions` tersedia pada skema, sedangkan pencatatan sesi belajar belum menjadi modul API pada cakupan saat ini.
- Pengaturan dan profil lanjutan di luar data akun dasar belum menjadi modul lengkap.

## Roadmap

- Tambahkan tes integrasi dengan MySQL terisolasi dan fixture yang dapat dibuang.
- Tambahkan pemeriksaan otomatis frontend untuk Android dan web serta audit aksesibilitas.
- Lengkapi fitur sesi belajar dan pengaturan akun.
- Siapkan tangkapan layar aktual dan dokumentasi rilis.

## Struktur proyek

```text
backend/    Express API, modul, dan tes
database/   Skema MySQL dan migrasi
docs/       Dokumentasi teknis dan API
mobile/     Aplikasi Expo untuk Android dan web
```
