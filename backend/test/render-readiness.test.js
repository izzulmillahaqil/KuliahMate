import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { EventEmitter, once } from 'node:events';
import { createServer as createHttpServer } from 'node:http';
import { test } from 'node:test';

const backendDirectory = new URL('../', import.meta.url);
const validProductionEnv = {
  NODE_ENV: 'production',
  JWT_SECRET: 'test-only-secret-with-more-than-32-bytes',
  DB_PASSWORD: 'test-only-database-password',
  DB_SSL: 'true',
  CLIENT_ORIGIN: 'https://kuliahmate.pages.dev',
};

function loadEnv(overrides = {}) {
  return spawnSync(process.execPath, ['--input-type=module', '-e', "await import('./src/config/env.js')"], {
    cwd: backendDirectory,
    encoding: 'utf8',
    env: { ...process.env, ...validProductionEnv, ...overrides },
  });
}

test('production accepts a valid public HTTPS CLIENT_ORIGIN', () => {
  const result = loadEnv();
  assert.equal(result.status, 0, result.stderr);
});

test('production rejects localhost and development CLIENT_ORIGIN values without echoing them', () => {
  for (const clientOrigin of [
    'http://kuliahmate.app',
    'https://localhost',
    'https://web.localhost',
    'https://127.0.0.1',
    'https://192.168.1.20',
    'https://[::ffff:127.0.0.1]',
    'https://[::ffff:192.168.1.20]',
    'https://kuliahmate.app/path',
    'https://user:password@kuliahmate.app',
  ]) {
    const result = loadEnv({ CLIENT_ORIGIN: clientOrigin });
    assert.notEqual(result.status, 0, `expected rejection for ${clientOrigin}`);
    assert.match(result.stderr, /CLIENT_ORIGIN wajib berupa origin HTTPS/);
    assert.equal(result.stderr.includes(clientOrigin), false);
  }
});

test('server binds to 0.0.0.0 and uses PORT from the environment', async (t) => {
  const probe = createHttpServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));

  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-only-secret-with-more-than-32-bytes';
  process.env.PORT = String(port);
  const { startServer } = await import('../src/server.js');
  const processRef = new EventEmitter();
  const logs = [];
  const logger = {
    log: (message) => logs.push(message),
    error: (message) => logs.push(message),
  };
  const { server } = startServer({
    application: createHttpServer(),
    databasePool: { end: async () => {} },
    processRef,
    logger,
  });
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  await once(server, 'listening');

  assert.equal(server.address().address, '0.0.0.0');
  assert.equal(server.address().port, port);
  assert.match(logs[0], /host 0\.0\.0\.0, port/);
  assert.equal(logs.some((message) => message.includes('localhost')), false);
});

test('failed database pool shutdown is logged safely and marks process unsuccessful', async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-only-secret-with-more-than-32-bytes';
  const { startServer } = await import('../src/server.js');
  const processRef = new EventEmitter();
  const messages = [];
  const { server, shutdown } = startServer({
    application: createHttpServer(),
    databasePool: { end: async () => { throw new Error('sensitive database detail'); } },
    port: 0,
    processRef,
    logger: {
      log: (message) => messages.push(message),
      error: (message) => messages.push(message),
    },
  });
  await once(server, 'listening');
  const closed = once(server, 'close');
  shutdown('SIGTERM');
  await closed;
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(processRef.exitCode, 1);
  assert.ok(messages.some((message) => message.includes('Gagal menutup pool database')));
  assert.equal(messages.some((message) => message.includes('sensitive database detail')), false);
});
