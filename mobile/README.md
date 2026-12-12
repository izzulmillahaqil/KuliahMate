# Aplikasi Mobile dan Web

Frontend bersama ini menggunakan React Native, Expo SDK 57, Expo Router, JavaScript, NativeWind, Lucide React Native, dan Axios. Targetnya Android dan Web.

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
