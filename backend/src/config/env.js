import 'dotenv/config';

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT harus berupa angka antara 1 dan 65535.');
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  apiPrefix: process.env.API_PREFIX ?? '/api/v1',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:8081',
});
