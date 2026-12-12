# Dokumentasi API KuliahMate

Base path: `/api/v1`. Backend berjalan di port `3000` secara default. Endpoint bisnis memerlukan autentikasi dan hanya mengakses data milik pengguna yang masuk. `GET /health` bersifat publik.

## Sesi dan respons

Permintaan dan respons menggunakan JSON. Untuk klien web, login/register mengirim sesi sebagai cookie `HttpOnly`, `SameSite=Lax`; kirim permintaan dengan kredensial cookie. Untuk klien native tanpa header `Origin`, respons login/register berisi `accessToken`; kirim sebagai `Authorization: Bearer <accessToken>`. Token dibatasi oleh issuer, audience, masa berlaku, dan sesi yang dapat dicabut melalui logout.

Respons sukses mengikuti `{ "success": true, "data": { ... } }`. Kegagalan mengikuti `{ "success": false, "error": { "message": "..." } }`, dengan status HTTP seperti 400 untuk validasi, 401 untuk sesi tidak sah, 403 untuk asal tidak diizinkan, 404 untuk resource tidak ditemukan, 409 untuk konflik, dan 429 untuk batas percobaan masuk. Validasi body menolak properti yang tidak dikenal.

## Health

| Metode | Path | Auth | Keterangan |
|---|---|---|---|
| GET | `/health` | Tidak | Status API dan timestamp |

Contoh: `GET http://localhost:3000/api/v1/health`.

## Autentikasi

| Metode | Path | Auth | Body |
|---|---|---|---|
| POST | `/auth/register` | Tidak | `{ "fullName": "Nama", "email": "nama@example.com", "password": "..." }` |
| POST | `/auth/login` | Tidak | `{ "email": "nama@example.com", "password": "..." }` |
| GET | `/auth/me` | Ya | — |
| POST | `/auth/logout` | Ya | — |

`POST /auth/register` mengembalikan 201. Login membatasi lima percobaan gagal dalam jendela 15 menit per klien. Logout mencabut sesi saat ini dan menghapus cookie web.

## Semester

| Metode | Path | Body |
|---|---|---|
| GET | `/semesters` | — |
| POST | `/semesters` | `{ "name": "Semester Ganjil", "startDate": "2026-08-01", "endDate": "2026-12-31", "isActive": false }` |
| GET | `/semesters/:id` | — |
| PUT | `/semesters/:id` | Body sama dengan POST |
| DELETE | `/semesters/:id` | — |
| PATCH | `/semesters/:id/activate` | — |

Tanggal memakai format `YYYY-MM-DD`; tanggal akhir harus sama atau setelah tanggal mulai. Hanya satu semester per pengguna dapat aktif. Penghapusan ditolak bila semester memiliki data akademik.

## Mata kuliah

| Metode | Path | Body |
|---|---|---|
| GET | `/courses` | — |
| POST | `/courses` | `{ "courseCode": "IF101", "name": "Algoritma", "lecturerName": "Nama Dosen", "credits": 3, "color": "#2563EB", "semesterId": "1" }` |
| GET | `/courses/:id` | — |
| PUT | `/courses/:id` | Body sama dengan POST |
| DELETE | `/courses/:id` | — |

`courseCode` dan `lecturerName` boleh `null` atau dihilangkan. SKS bilangan bulat 1–30, warna berupa HEX enam digit, dan `semesterId` harus merujuk semester milik pengguna. Kode mata kuliah duplikat ditangani sebagai konflik sesuai batas unik database.

## Jadwal kuliah

| Metode | Path | Body |
|---|---|---|
| GET | `/schedules` | — |
| POST | `/schedules` | `{ "courseId": "1", "dayOfWeek": 1, "startsAt": "08:00", "endsAt": "09:40", "classroom": "A-101" }` |
| GET | `/schedules/:id` | — |
| PUT | `/schedules/:id` | Body sama dengan POST |
| DELETE | `/schedules/:id` | — |

Hari `1` sampai `7` berarti Senin sampai Minggu. Waktu memakai format 24 jam `HH:MM`; waktu akhir harus setelah waktu mulai. Jadwal bertumpang tindih pada hari yang sama ditolak. `classroom` boleh `null` atau dihilangkan.

## Tugas dan ujian

| Metode | Path | Body/parameter |
|---|---|---|
| GET | `/tasks` | Filter opsional di bawah |
| POST | `/tasks` | `{ "title": "Laporan", "description": "...", "taskType": "tugas", "dueAt": "2026-12-20T17:00:00+07:00", "priority": "sedang", "status": "belum", "courseId": "1" }` |
| GET | `/tasks/:id` | — |
| PUT | `/tasks/:id` | `title`, `description`, `taskType`, `dueAt`, `priority`, `courseId` |
| PATCH | `/tasks/:id/status` | `{ "status": "dikerjakan" }` |
| DELETE | `/tasks/:id` | — |

Filter `GET /tasks`: `status=belum|dikerjakan|selesai`, `taskType=tugas|ujian|proyek|kuis|lainnya`, `priority=rendah|sedang|tinggi`, `courseId=<id>`, dan `sort=deadline` (default). Tenggat harus berupa tanggal-waktu ISO 8601 dengan zona waktu atau `null`; deskripsi dan course boleh `null`/dihilangkan. Status tugas baru default `belum`.

## Catatan

| Metode | Path | Body/parameter |
|---|---|---|
| GET | `/notes` | Filter opsional di bawah |
| POST | `/notes` | `{ "title": "Ringkasan", "content": "Isi catatan", "courseId": "1" }` |
| GET | `/notes/:id` | — |
| PUT | `/notes/:id` | Body sama dengan POST |
| DELETE | `/notes/:id` | — |

Filter: `q` mencari judul dan isi (maksimum 120 karakter), `courseId=<id>`, atau `unassigned=true` untuk catatan tanpa mata kuliah. `courseId` dan `unassigned` tidak dapat dipakai bersamaan. Isi catatan maksimum 100.000 karakter; course boleh `null` atau dihilangkan.

## Dashboard

| Metode | Path | Keterangan |
|---|---|---|
| GET | `/dashboard/summary` | Ringkasan semester, mata kuliah, dan status tugas |
| GET | `/dashboard/today` | Jadwal hari ini |
| GET | `/dashboard/upcoming` | Tugas/ujian mendatang (jendela tujuh hari) |
| GET | `/dashboard/statistics` | Aktivitas akademik mingguan dan penyelesaian |

Semua nilai dihitung dari data tersimpan dan dibatasi ke pengguna terautentikasi.

## Contoh native dengan token

```http
GET /api/v1/auth/me HTTP/1.1
Host: localhost:3000
Authorization: Bearer <accessToken>
Accept: application/json
```

Skema validasi lengkap dan aturan bisnis dapat dilihat pada `backend/src/modules/*/*.schemas.js` serta service/repository modul terkait.
