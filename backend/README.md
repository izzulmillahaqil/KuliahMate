# Backend

API KuliahMate menggunakan Node.js, Express, ES Modules, dotenv, CORS, Helmet, `mysql2/promise`, bcrypt, dan JWT. Struktur `src/modules/` memisahkan route dan controller per modul; middleware error terpusat berada di `src/middleware/`. Pool koneksi MySQL dikonfigurasi di `src/config/database.js` dan mengambil seluruh parameter koneksi dari environment.

## Menjalankan server

```powershell
npm install
npm run dev
```

Server berjalan pada `PORT` di `.env`. Pemeriksaan kesehatan tersedia di `GET /api/v1/health`. Prefix API dapat diubah melalui `API_PREFIX`; origin web yang diizinkan diatur dengan `CLIENT_ORIGIN`.

Salin `.env.example` menjadi `.env` untuk konfigurasi lokal. Isi `JWT_SECRET` dengan nilai acak minimal 32 byte. Contoh PowerShell untuk membuatnya:

```powershell
$random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 48
$random.GetBytes($bytes)
$random.Dispose()
[Convert]::ToBase64String($bytes)
```

Simpan hasil hanya di `backend/.env` lokal. Jangan memasukkan `.env` atau kredensial ke Git.

Setelah MySQL berjalan dan database dibuat, validasi koneksinya dengan `npm run db:check`. Untuk koneksi TLS yang memverifikasi sertifikat server, atur `DB_SSL=true`.

Endpoint autentikasi tersedia di `/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/me`, dan `/api/v1/auth/logout`. Jalankan `npm test` untuk menguji alur register, login, sesi, validasi, logout, dan pembatasan login memakai repository database tiruan.

Jalankan ulang `database/schema.sql` setelah mengambil perubahan Milestone 4 agar tabel `auth_sessions` tersedia. JWT berlaku selama tujuh hari; logout mencabut sesi pada database.

Manajemen semester tersedia pada `/api/v1/semesters` melalui `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`, dan `PATCH /:id/activate`. Semua query menggunakan `user_id` dari sesi. Semester yang masih memiliki mata kuliah tidak dapat dihapus. Pada database lama, jalankan migrasi `database/migrations/005_semester_form_fields.sql` sebelum menggunakan API ini.

Manajemen mata kuliah tersedia pada `/api/v1/courses` melalui `GET`, `POST`, `GET /:id`, `PUT /:id`, dan `DELETE /:id`. API hanya menerima semester milik pengguna yang sedang masuk. Kode mata kuliah unik per pengguna dan semester; SKS berupa bilangan bulat 1–30. Penghapusan mata kuliah mengikuti aturan foreign key schema dan ikut menghapus jadwal, tugas, catatan, serta sesi belajar yang merujuk kepadanya. Jalankan `npm test` untuk pengujian CRUD, validasi, duplikasi, dan isolasi pengguna.

Manajemen jadwal tersedia pada `/api/v1/schedules` melalui `GET`, `POST`, `GET /:id`, `PUT /:id`, dan `DELETE /:id`. Hari menggunakan angka 1 (Senin) sampai 7 (Minggu); waktu memakai format 24 jam `HH:MM`. Waktu selesai harus setelah waktu mulai dan jadwal milik pengguna yang bertabrakan pada hari sama ditolak dengan HTTP 409. Pengujian juga memeriksa jadwal berdempetan, validasi, kepemilikan, dan CRUD.

Manajemen tugas dan ujian tersedia pada `/api/v1/tasks`: `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`, dan `PATCH /:id/status`. Filter daftar menerima `status`, `taskType`, `priority`, serta `courseId`; hasil diurutkan menurut tenggat. Tenggat memakai ISO 8601 dengan zona waktu dan disimpan sebagai UTC. Jalankan migrasi `database/migrations/008_task_types.sql` satu kali pada database lama sebelum memakai API. Tes mencakup filter, validasi tenggat, perubahan status, CRUD, dan isolasi pengguna.

Manajemen catatan tersedia pada `/api/v1/notes` melalui `GET`, `POST`, `GET /:id`, `PUT /:id`, dan `DELETE /:id`. Pencarian daftar memakai parameter `q` dan mencakup judul serta isi; filter mata kuliah memakai `courseId` atau `unassigned=true`. Catatan hanya dapat ditautkan ke mata kuliah milik pengguna. Jalankan `npm test` untuk memeriksa CRUD, pencarian, filter, dan isolasi pengguna.

Dashboard tersedia pada `/api/v1/dashboard/summary`, `/today`, `/upcoming`, dan `/statistics`, seluruhnya memerlukan sesi. Ringkasan menghitung jumlah mata kuliah, status tugas, tugas terlambat, dan persentase selesai dari data database. Jadwal hari ini mengikuti zona waktu pada profil pengguna; tugas/ujian mendatang mencakup tujuh hari ke depan. Statistik mingguan mengelompokkan sesi belajar dari tujuh hari lokal terakhir.
