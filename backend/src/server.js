import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import app from './app.js';
import { env } from './config/env.js';
import { pool } from './config/database.js';

export function startServer({
  application = app,
  databasePool = pool,
  port = process.env.PORT ?? env.port,
  host = '0.0.0.0',
  processRef = process,
  logger = console,
} = {}) {
  const server = application.listen(port, host, () => {
    logger.log(`KuliahMate API aktif pada host ${host}, port ${server.address().port}${env.apiPrefix}`);
  });

  let isShuttingDown = false;
  function shutdown(signal) {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.log(`${signal} diterima. Menutup server...`);
    server.close(async (serverError) => {
      if (serverError) {
        processRef.exitCode = 1;
        logger.error('Gagal menutup server HTTP.');
      }

      try {
        await databasePool.end();
      } catch {
        processRef.exitCode = 1;
        logger.error('Gagal menutup pool database saat shutdown.');
      }
    });
  }

  processRef.on('SIGINT', () => shutdown('SIGINT'));
  processRef.on('SIGTERM', () => shutdown('SIGTERM'));
  return { server, shutdown };
}

const isDirectExecution = process.argv[1]
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectExecution) startServer();
