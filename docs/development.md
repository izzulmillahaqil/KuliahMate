# Panduan Pengembangan

## Menjalankan aplikasi

Frontend dan backend dikelola terpisah. Pasang dependensi pada direktori masing-masing sebelum menjalankan skripnya.

```powershell
cd backend
npm install
npm run dev
```

```powershell
cd mobile
npm install
npm run web
```

Untuk Android, jalankan `npm run android` dari `mobile/` dengan emulator atau perangkat Android yang tersedia.

## Konfigurasi lokal

1. Salin `backend/.env.example` ke `backend/.env` jika menyiapkan konfigurasi backend.
2. Salin `mobile/.env.example` ke `mobile/.env` jika menyiapkan URL API frontend.
3. Ganti nilai contoh sesuai lingkungan lokal. Jangan commit file `.env`.

Backend menyediakan health check di `GET /api/v1/health`, autentikasi di `/api/v1/auth`, dan modul semester, mata kuliah, jadwal, tugas, catatan, serta dashboard pada prefix `/api/v1`. Daftar endpoint dan kontrak permintaannya ada di [API.md](API.md).

## Pemeriksaan

Jalankan tes layanan backend dengan `npm test` dari `backend/`. Tes memakai repositori tiruan. Untuk menguji koneksi MySQL lokal, atur environment backend yang valid dan jalankan `npm run db:check`; perintah ini perlu database yang dapat dijangkau.
