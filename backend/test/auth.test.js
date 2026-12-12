import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = `test-only-${randomBytes(48).toString('base64url')}`;

const [{ createApp }, { createAuthService }] = await Promise.all([
  import('../src/app.js'),
  import('../src/modules/auth/auth.service.js'),
]);

function createFakeRepository() {
  const usersByEmail = new Map();
  const sessions = new Map();
  let nextUserId = 1;

  return {
    async createUserWithSession({ fullName, email, passwordHash, sessionId, expiresAt }) {
      if (usersByEmail.has(email)) {
        const error = new Error('Duplicate email');
        error.code = 'ER_DUP_ENTRY';
        throw error;
      }
      const user = { userId: String(nextUserId++), fullName, email, passwordHash, isActive: true };
      usersByEmail.set(email, user);
      sessions.set(sessionId, { userId: user.userId, expiresAt, revokedAt: null });
      const { passwordHash: omittedHash, isActive, ...safeUser } = user;
      return safeUser;
    },

    async findUserByEmail(email) {
      return usersByEmail.get(email) ?? null;
    },

    async createSession({ sessionId, userId, expiresAt }) {
      sessions.set(sessionId, { userId, expiresAt, revokedAt: null });
    },

    async findActiveSession(sessionId, userId) {
      const session = sessions.get(sessionId);
      if (!session || session.userId !== userId || session.revokedAt || session.expiresAt <= new Date()) return null;
      const user = [...usersByEmail.values()].find((item) => item.userId === userId && item.isActive);
      if (!user) return null;
      return { userId: user.userId, fullName: user.fullName, email: user.email };
    },

    async revokeSession(sessionId, userId) {
      const session = sessions.get(sessionId);
      if (session?.userId === userId) session.revokedAt = new Date();
    },
  };
}

async function startServer() {
  const authService = createAuthService(createFakeRepository());
  const server = createApp({ authService }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}/api/v1`,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
      server.closeAllConnections();
    }),
  };
}

function jsonRequest(method, body, extraHeaders = {}) {
  return {
    method,
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
}

test('register, login, protected profile, duplicate email, invalid login, and logout', async (t) => {
  const server = await startServer();
  t.after(server.close);

  const registration = await fetch(`${server.baseUrl}/auth/register`, jsonRequest('POST', {
    fullName: 'Ayu Pratama',
    email: 'AYU@example.com',
    password: 'KataSandi-Aman-123',
  }));
  assert.equal(registration.status, 201);
  const registered = await registration.json();
  assert.equal(registered.data.user.email, 'ayu@example.com');
  assert.equal(typeof registered.data.accessToken, 'string');
  assert.equal('passwordHash' in registered.data.user, false);
  const registerToken = registered.data.accessToken;

  const profile = await fetch(`${server.baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${registerToken}` },
  });
  assert.equal(profile.status, 200);
  assert.equal((await profile.json()).data.user.fullName, 'Ayu Pratama');

  const sessionId = jwt.decode(registerToken).jti;
  const crossUserToken = jwt.sign(
    { sub: '999', jti: sessionId },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', audience: 'kuliahmate-app', issuer: 'kuliahmate-api', expiresIn: '7d' },
  );
  const crossUserProfile = await fetch(`${server.baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${crossUserToken}` },
  });
  assert.equal(crossUserProfile.status, 401);

  const duplicate = await fetch(`${server.baseUrl}/auth/register`, jsonRequest('POST', {
    fullName: 'Ayu Lain',
    email: 'ayu@example.com',
    password: 'KataSandi-Aman-123',
  }));
  assert.equal(duplicate.status, 409);

  const invalidLogin = await fetch(`${server.baseUrl}/auth/login`, jsonRequest('POST', {
    email: 'ayu@example.com',
    password: 'KataSandi-Salah-123',
  }));
  assert.equal(invalidLogin.status, 401);

  const login = await fetch(`${server.baseUrl}/auth/login`, jsonRequest('POST', {
    email: 'ayu@example.com',
    password: 'KataSandi-Aman-123',
  }));
  assert.equal(login.status, 200);
  const loggedIn = await login.json();
  assert.equal(loggedIn.data.user.userId, registered.data.user.userId);

  const logout = await fetch(`${server.baseUrl}/auth/logout`, jsonRequest('POST', undefined, {
    Authorization: `Bearer ${registerToken}`,
  }));
  assert.equal(logout.status, 200);

  const revokedProfile = await fetch(`${server.baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${registerToken}` },
  });
  assert.equal(revokedProfile.status, 401);
});

test('validates request fields and rejects missing, malformed, or expired sessions', async (t) => {
  const server = await startServer();
  t.after(server.close);

  const invalidRegistration = await fetch(`${server.baseUrl}/auth/register`, jsonRequest('POST', {
    fullName: 'A', email: 'bukan-email', password: '123',
  }));
  assert.equal(invalidRegistration.status, 422);
  assert.ok((await invalidRegistration.json()).error.fields.email);

  const missingToken = await fetch(`${server.baseUrl}/auth/me`);
  assert.equal(missingToken.status, 401);

  const malformedToken = await fetch(`${server.baseUrl}/auth/me`, {
    headers: { Authorization: 'Bearer token-rusak' },
  });
  assert.equal(malformedToken.status, 401);

  const expiredToken = jwt.sign(
    { sub: '1', jti: 'expired-session' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', audience: 'kuliahmate-app', issuer: 'kuliahmate-api', expiresIn: -1 },
  );
  const expiredSession = await fetch(`${server.baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${expiredToken}` },
  });
  assert.equal(expiredSession.status, 401);

  const foreignOrigin = await fetch(`${server.baseUrl}/auth/login`, jsonRequest('POST', {
    email: 'seseorang@example.com', password: 'KataSandi-Aman-123',
  }, { Origin: 'https://situs-tidak-diizinkan.example' }));
  assert.equal(foreignOrigin.status, 403);
});

test('web sessions use an HttpOnly cookie and never return the JWT in JSON', async (t) => {
  const server = await startServer();
  t.after(server.close);
  const browserHeaders = { Origin: 'http://localhost:8081' };

  const registration = await fetch(`${server.baseUrl}/auth/register`, jsonRequest('POST', {
    fullName: 'Bima Putra', email: 'bima@example.com', password: 'KataSandi-Aman-456',
  }, browserHeaders));
  assert.equal(registration.status, 201);
  const body = await registration.json();
  assert.equal('accessToken' in body.data, false);
  const cookie = registration.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);

  const profile = await fetch(`${server.baseUrl}/auth/me`, { headers: { Cookie: cookie.split(';')[0] } });
  assert.equal(profile.status, 200);
  assert.equal((await profile.json()).data.user.email, 'bima@example.com');
});

test('limits failed login attempts from one client', async (t) => {
  const server = await startServer();
  t.after(server.close);

  let lastResponse;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    lastResponse = await fetch(`${server.baseUrl}/auth/login`, jsonRequest('POST', {
      email: 'tidak-ada@example.com', password: 'KataSandi-Aman-789',
    }));
  }
  assert.equal(lastResponse.status, 429);
  assert.match((await lastResponse.json()).error.message, /percobaan masuk/i);
});
