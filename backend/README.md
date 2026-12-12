# Backend

API KuliahMate menggunakan Node.js, Express, ES Modules, dotenv, CORS, Helmet, dan `mysql2/promise`. Struktur `src/modules/` memisahkan route dan controller per modul; middleware error terpusat berada di `src/middleware/`. Pool koneksi MySQL dikonfigurasi di `src/config/database.js` dan mengambil seluruh parameter koneksi dari environment.

## Menjalankan server

```powershell
npm install
npm run dev
```

Server berjalan pada `PORT` di `.env`. Pemeriksaan kesehatan tersedia di `GET /api/v1/health`. Prefix API dapat diubah melalui `API_PREFIX`; origin web yang diizinkan diatur dengan `CLIENT_ORIGIN`.

Salin `.env.example` menjadi `.env` untuk konfigurasi lokal. Jangan memasukkan `.env` atau kredensial ke Git.

Setelah MySQL berjalan dan database dibuat, validasi koneksinya dengan `npm run db:check`. Untuk koneksi TLS yang memverifikasi sertifikat server, atur `DB_SSL=true`.
