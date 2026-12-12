import { readFileSync } from 'node:fs';
import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  host: env.database.host,
  port: env.database.port,
  database: env.database.name,
  user: env.database.user,
  password: env.database.password,
  charset: 'utf8mb4',
  timezone: 'Z',
  waitForConnections: true,
  connectionLimit: env.database.connectionLimit,
  queueLimit: 100,
  supportBigNumbers: true,
  bigNumberStrings: true,
  enableKeepAlive: true,
  multipleStatements: false,
  namedPlaceholders: true,
  ...(env.database.ssl
    ? {
        ssl: {
          rejectUnauthorized: true,
          ...(env.database.sslCA ? { ca: readFileSync(env.database.sslCA) } : {}),
        },
      }
    : {}),
});

export async function checkDatabaseConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}
