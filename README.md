# KuliahMate

KuliahMate adalah aplikasi pendamping kuliah yang akan dikembangkan bertahap dalam 12 milestone. Satu codebase frontend akan mendukung Android dan Web.

## Struktur proyek

```text
KuliahMate/
├── mobile/       # Frontend React Native dan Expo Router (Android dan Web)
├── backend/      # REST API Node.js dan Express
├── database/     # Dokumentasi dan aset skema MySQL
└── docs/         # Dokumentasi proyek
```

Struktur ini adalah fondasi proyek. Fitur aplikasi dan dependensi akan ditambahkan pada milestone yang sesuai.

## Teknologi

- Frontend: React Native, Expo, Expo Router, JavaScript, NativeWind
- Backend: Node.js, Express
- Database: MySQL

## Konfigurasi lingkungan

Salin `.env.example` yang relevan menjadi `.env` lokal dan isi nilainya untuk lingkungan pengembangan. Jangan pernah memasukkan file `.env` atau kredensial ke Git. Untuk frontend, variabel `EXPO_PUBLIC_*` dapat terlihat oleh pengguna aplikasi; jangan simpan rahasia di sana.

## Dokumentasi

- [Gambaran arsitektur](docs/architecture.md)
- [Panduan pengembangan](docs/development.md)
- [Catatan database](database/README.md)
- [Catatan frontend](mobile/README.md)
- [Catatan backend](backend/README.md)

## Status

Milestone 7: autentikasi, manajemen semester, mata kuliah, dan jadwal kuliah tersedia. Jadwal dimiliki oleh pengguna, terhubung ke mata kuliah miliknya, dan tidak boleh bertabrakan pada hari yang sama.
