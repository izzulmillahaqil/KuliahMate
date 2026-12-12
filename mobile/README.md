# Aplikasi Mobile dan Web

Frontend bersama ini menggunakan React Native, Expo SDK 57, Expo Router, JavaScript, NativeWind, Lucide React Native, dan Axios. Targetnya Android dan Web.

Token Android disimpan melalui Expo SecureStore. Web menggunakan cookie sesi `HttpOnly` sehingga JavaScript tidak membaca JWT; pastikan API dan frontend memakai origin yang dikonfigurasi backend.

Status sesi dipulihkan saat aplikasi dibuka. Rute `/home` dilindungi; pengguna tanpa sesi diarahkan ke `/login`. Dari halaman utama pengguna dapat keluar dan mencabut sesi server.

Pilih **Kelola semester** untuk melihat, menambah, mengubah, mengaktifkan, atau menghapus semester. Semester yang masih memiliki mata kuliah tidak dapat dihapus.

Pilih **Kelola mata kuliah** untuk melihat kartu mata kuliah, membuka detail, menambah, mengubah, atau menghapus mata kuliah. Penghapusan meminta konfirmasi dan menjelaskan bahwa data akademik yang terkait juga akan terhapus.

Pilih **Jadwal kuliah** untuk melihat agenda harian dan susunan jadwal mingguan. Kartu jadwal menggunakan warna mata kuliah, dan formulirnya menyediakan pilihan hari Indonesia, waktu, mata kuliah, serta ruang kelas.

Pilih **Tugas & ujian** untuk menambah dan mengelola tugas, ujian, proyek, kuis, atau item lainnya. Daftar dapat difilter berdasarkan status, jenis, prioritas, dan mata kuliah, serta diurutkan menurut tenggat. Tenggat mendesak dan terlambat diberi penanda.

Pilih **Catatan kuliah** untuk mencari catatan berdasarkan judul atau isi, memfilter berdasarkan mata kuliah, membaca isi dengan nyaman, serta membuat, mengubah, dan menghapus catatan teks biasa.

Halaman utama adalah dashboard akademik: salam personal, semester aktif, jadwal hari ini, tugas dan ujian mendatang, ringkasan progres tugas, dan grafik sesi belajar selama tujuh hari. Data dimuat dari API dan menampilkan status memuat, kesalahan, serta keadaan kosong. Navigasi Android menggunakan bilah bawah; Web desktop menggunakan sidebar dan bilah atas. Halaman Statistik, Profil, dan Pengaturan tersedia dari navigasi.

## Menjalankan aplikasi

```powershell
npm install
npm run start
npm run android
npm run web
```

Salin `.env.example` menjadi `.env` lokal untuk mengganti URL API. Untuk emulator Android gunakan `http://10.0.2.2:3000/api/v1`; untuk perangkat Android fisik gunakan alamat IP lokal komputer pengembang. Variabel `EXPO_PUBLIC_*` tertanam di bundle dan tidak boleh berisi rahasia.

## Fondasi antarmuka

- Token warna, jarak, radius, dan tipografi: `src/design-system/tokens.js`
- Rute awal Expo Router: `app/`
- Klien Axios: `src/lib/api.js`
