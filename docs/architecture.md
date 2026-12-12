# Gambaran Arsitektur

## Komponen

- `mobile/`: satu frontend React Native dan Expo untuk Android dan Web, menggunakan Expo Router dan NativeWind.
- `backend/`: API Node.js dan Express yang menangani logika server dan koneksi database.
- `database/`: dokumentasi serta aset skema untuk MySQL.
- `docs/`: dokumentasi teknis dan catatan pengembangan lintas komponen.

Frontend berkomunikasi dengan backend melalui API. Backend mengakses MySQL. Detail endpoint, autentikasi, dan skema data ditentukan pada milestone yang sesuai.

## Prinsip pengembangan

- Implementasi dilakukan bertahap mengikuti 12 milestone yang disetujui.
- Teks yang ditampilkan kepada pengguna ditulis dalam Bahasa Indonesia.
- Konfigurasi rahasia hanya disimpan di lingkungan lokal atau sistem deployment, tidak di Git.
