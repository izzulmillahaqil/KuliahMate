# Database KuliahMate

Database menggunakan MySQL 8 dengan charset `utf8mb4` dan collation `utf8mb4_0900_ai_ci`. Skema berada di `schema.sql` dan dibuat idempoten agar dapat dijalankan ulang pada database pengembangan.

Skema mencakup `users`, `semesters`, `courses`, `class_schedules`, `tasks`, `notes`, `study_sessions`, dan `auth_sessions`. Relasi course menyertakan `user_id` di foreign key komposit, sehingga jadwal, tugas, catatan, atau sesi tidak dapat mengacu pada course milik pengguna lain. Sesi autentikasi yang dicabut dicatat sampai masa berlakunya berakhir. Penghapusan pengguna atau course menghapus data turunannya melalui `ON DELETE CASCADE`.

Jika database sudah dibuat sebelum Milestone 4, jalankan ulang file schema agar tabel `auth_sessions` dibuat. Pernyataan `CREATE TABLE IF NOT EXISTS` mempertahankan tabel dan data yang sudah ada.

Untuk database yang sudah memiliki tabel `semesters`, jalankan migrasi [005_semester_form_fields.sql](migrations/005_semester_form_fields.sql) agar `academic_year` dan `term` menjadi opsional. Kedua kolom tetap tersedia untuk pengembangan berikutnya, tetapi API Milestone 5 hanya meminta nama, tanggal mulai/akhir, dan status aktif.

Untuk database lama yang sudah memiliki tabel `tasks`, jalankan migrasi [008_task_types.sql](migrations/008_task_types.sql) satu kali agar jenis tugas/ujian dan indeks filter tersedia. Database baru memperoleh kolom tersebut langsung dari `schema.sql`.

```powershell
Get-Content -Raw database/migrations/005_semester_form_fields.sql | mysql -u root -p
Get-Content -Raw database/migrations/008_task_types.sql | mysql -u root -p
```

## Membuat database lokal

Jalankan MySQL 8, lalu masuk dengan akun administrator lokal:

```powershell
mysql -u root -p
```

Prompt `-p` meminta password secara interaktif. Di konsol MySQL, buat database dan akun aplikasi khusus dengan password lokal Anda:

```sql
CREATE DATABASE kuliahmate
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

CREATE USER 'kuliahmate'@'localhost' IDENTIFIED BY 'GANTI_DENGAN_PASSWORD_LOKAL';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON kuliahmate.* TO 'kuliahmate'@'localhost';
```

Ganti nilai contoh password hanya di konsol lokal. Jangan menyimpan password itu di repository. Jika aplikasi memakai akun database terpisah untuk runtime dan migrasi, berikan hak DDL hanya kepada akun migrasi.

## Menjalankan skema

Dari direktori root proyek, impor skema dengan akun administrator:

```powershell
Get-Content -Raw database/schema.sql | mysql -u root -p
```

Konfigurasikan koneksi backend secara terpisah dengan menyalin `backend/.env.example` menjadi `backend/.env`. Isi `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, dan `DB_PASSWORD` sesuai MySQL lokal. Aktifkan `DB_SSL=true` untuk koneksi TLS dengan verifikasi sertifikat. Jika database menggunakan CA privat atau sertifikat self-signed, arahkan `DB_SSL_CA` ke file sertifikat CA PEM yang dipercaya; sertifikat itu tidak perlu dimasukkan ke repository.

## Memeriksa koneksi backend

```powershell
cd backend
npm run db:check
```

Perintah ini mengambil koneksi dari pool, melakukan ping, lalu menutup pool. Kredensial tidak dicetak ke output.
