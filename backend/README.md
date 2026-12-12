# Backend

API KuliahMate menggunakan Node.js, Express, ES Modules, dotenv, CORS, dan Helmet. Struktur `src/modules/` memisahkan route dan controller per modul; middleware error terpusat berada di `src/middleware/`.

## Menjalankan server

```powershell
npm install
npm run dev
```

Server berjalan pada `PORT` di `.env`. Pemeriksaan kesehatan tersedia di `GET /api/v1/health`. Prefix API dapat diubah melalui `API_PREFIX`; origin web yang diizinkan diatur dengan `CLIENT_ORIGIN`.

Salin `.env.example` menjadi `.env` untuk konfigurasi lokal. Jangan memasukkan `.env` atau kredensial ke Git.
