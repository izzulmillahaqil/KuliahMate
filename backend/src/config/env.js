import 'dotenv/config';
import { isIP } from 'node:net';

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
const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:8081';
const databasePassword = process.env.DB_PASSWORD ?? '';
const databaseSsl = readBoolean('DB_SSL', nodeEnv === 'production');
if (nodeEnv === 'production' && !databaseSsl) {
  throw new Error('DB_SSL=true wajib digunakan pada lingkungan production.');
}
if (nodeEnv === 'production' && !databasePassword) {
  throw new Error('DB_PASSWORD wajib diisi pada lingkungan production.');
}

if (nodeEnv === 'production') {
  let parsedOrigin;
  try {
    parsedOrigin = new URL(clientOrigin);
  } catch {
    throw new Error('CLIENT_ORIGIN wajib berupa origin HTTPS yang valid pada production.');
  }

  const hostname = parsedOrigin.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const isDevelopmentHostname = hostname === 'localhost'
    || hostname.endsWith('.localhost')
    || hostname.endsWith('.local')
    || hostname.endsWith('.test')
    || hostname.endsWith('.internal');
  const ipv4 = hostname.split('.').map(Number);
  const isPrivateIPv4 = isIP(hostname) === 4 && (
    ipv4[0] === 0
    || ipv4[0] === 10
    || ipv4[0] === 127
    || (ipv4[0] === 169 && ipv4[1] === 254)
    || (ipv4[0] === 172 && ipv4[1] >= 16 && ipv4[1] <= 31)
    || (ipv4[0] === 192 && ipv4[1] === 168)
  );
  const isPrivateIPv6 = isIP(hostname) === 6 && (
    hostname === '::'
    || hostname === '::1'
    || /^fc/i.test(hostname)
    || /^fd/i.test(hostname)
    || /^fe[89ab]/i.test(hostname)
  );
  const mappedIPv4 = hostname.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i)?.[1];
  const mappedOctets = mappedIPv4?.split('.').map(Number);
  const isPrivateMappedIPv4 = Boolean(mappedOctets && (
    mappedOctets.some((octet) => octet > 255)
    || mappedOctets[0] === 0
    || mappedOctets[0] === 10
    || mappedOctets[0] === 127
    || (mappedOctets[0] === 169 && mappedOctets[1] === 254)
    || (mappedOctets[0] === 172 && mappedOctets[1] >= 16 && mappedOctets[1] <= 31)
    || (mappedOctets[0] === 192 && mappedOctets[1] === 168)
  ));
  const isDevelopmentAddress = isPrivateIPv4 || isPrivateIPv6 || isPrivateMappedIPv4;

  if (parsedOrigin.protocol !== 'https:'
    || parsedOrigin.origin !== clientOrigin
    || parsedOrigin.username
    || parsedOrigin.password
    || isDevelopmentHostname
    || isDevelopmentAddress) {
    throw new Error('CLIENT_ORIGIN wajib berupa origin HTTPS publik yang valid pada production.');
  }
}

const jwtSecret = process.env.JWT_SECRET ?? '';
if (Buffer.byteLength(jwtSecret, 'utf8') < 32) {
  throw new Error('JWT_SECRET wajib berisi minimal 32 byte acak.');
}

export const env = Object.freeze({
  nodeEnv,
  port,
  apiPrefix: process.env.API_PREFIX ?? '/api/v1',
  clientOrigin,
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
