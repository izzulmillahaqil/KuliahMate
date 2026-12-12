export function validateEmail(value) {
  const email = value.trim();
  if (!email) return 'Email wajib diisi.';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Masukkan alamat email yang valid.';
  }
  return '';
}

export function validatePassword(value) {
  if (!value) return 'Kata sandi wajib diisi.';
  if (value.length < 8) return 'Kata sandi minimal 8 karakter.';
  return '';
}

export function getApiError(error) {
  const responseError = error?.response?.data?.error;
  if (responseError?.fields) return Object.values(responseError.fields)[0];
  return responseError?.message ?? 'Terjadi kesalahan. Periksa koneksi internet lalu coba lagi.';
}
