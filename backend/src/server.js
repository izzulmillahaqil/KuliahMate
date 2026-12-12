import app from './app.js';
import { env } from './config/env.js';

const server = app.listen(env.port, () => {
  console.log(`KuliahMate API berjalan di http://localhost:${env.port}${env.apiPrefix}`);
});

function shutdown(signal) {
  console.log(`${signal} diterima. Menutup server...`);
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
