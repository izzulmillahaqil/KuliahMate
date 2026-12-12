import 'dotenv/config';

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT harus berupa angka antara 1 dan 65535.');
}

const databasePort = Number(process.env.DB_PORT ?? 3306);
if (!Number.isInteger(databasePort) || databasePort < 1 || databasePort > 65535) {
  throw new Error('DB_PORT harus berupa angka antara 1 dan 65535.');
}

const databaseConnectionLimit = Number(process.env.DB_CONNECTION_LIMIT ?? 10);
if (!Number.isInteger(databaseConnectionLimit) || databaseConnectionLimit < 1) {
  throw new Error('DB_CONNECTION_LIMIT harus berupa bilangan bulat positif.');
}

function readBoolean(name, defaultValue) {
  const value = process.env[name];
  if (value === undefined) return defaultValue;
  if (value.toLowerCase() === 'true') return true;
  if (value.toLowerCase() === 'false') return false;
  throw new Error(`${name} harus bernilai true atau false.`);
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const databasePassword = process.env.DB_PASSWORD ?? '';
const databaseSsl = readBoolean('DB_SSL', nodeEnv === 'production');
if (nodeEnv === 'production' && !databaseSsl) {
  throw new Error('DB_SSL=true wajib digunakan pada lingkungan production.');
}
if (nodeEnv === 'production' && !databasePassword) {
  throw new Error('DB_PASSWORD wajib diisi pada lingkungan production.');
}

const jwtSecret = process.env.JWT_SECRET ?? '';
if (Buffer.byteLength(jwtSecret, 'utf8') < 32) {
  throw new Error('JWT_SECRET wajib berisi minimal 32 byte acak.');
}

export const env = Object.freeze({
  nodeEnv,
  port,
  apiPrefix: process.env.API_PREFIX ?? '/api/v1',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:8081',
  auth: Object.freeze({
    jwtSecret,
    jwtIssuer: process.env.JWT_ISSUER ?? 'kuliahmate-api',
    jwtAudience: process.env.JWT_AUDIENCE ?? 'kuliahmate-app',
    cookieName: process.env.AUTH_COOKIE_NAME ?? 'kuliahmate_session',
    sessionTtlDays: 7,
  }),
  database: Object.freeze({
    host: process.env.DB_HOST ?? 'localhost',
    port: databasePort,
    name: process.env.DB_NAME ?? 'kuliahmate',
    user: process.env.DB_USER ?? 'kuliahmate',
    password: databasePassword,
    ssl: databaseSsl,
    sslCA: process.env.DB_SSL_CA || undefined,
    connectionLimit: databaseConnectionLimit,
  }),
});
