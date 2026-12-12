import { checkDatabaseConnection, pool } from '../config/database.js';

try {
  await checkDatabaseConnection();
  console.log('Koneksi MySQL berhasil.');
} catch (error) {
  console.error(`Koneksi MySQL gagal: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
