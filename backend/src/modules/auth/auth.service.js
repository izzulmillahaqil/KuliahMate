import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { authRepository } from './auth.repository.js';

const SALT_ROUNDS = 12;
const SESSION_TTL_SECONDS = env.auth.sessionTtlDays * 24 * 60 * 60;
const dummyPasswordHash = bcrypt.hash(randomBytes(32).toString('hex'), SALT_ROUNDS);

export class AuthError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function newSession() {
  const expiresAt = new Date((Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS) * 1000);
  return { sessionId: randomUUID(), expiresAt };
}

function createAccessToken(userId, session) {
  return jwt.sign(
    { sub: userId, jti: session.sessionId },
    env.auth.jwtSecret,
    {
      algorithm: 'HS256',
      audience: env.auth.jwtAudience,
      expiresIn: SESSION_TTL_SECONDS,
      issuer: env.auth.jwtIssuer,
    },
  );
}

export function createAuthService(repository = authRepository) {
  return {
    async register({ fullName, email, password }) {
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      const session = newSession();
      try {
        const user = await repository.createUserWithSession({
          fullName,
          email,
          passwordHash,
          sessionId: session.sessionId,
          expiresAt: session.expiresAt,
        });
        return { user, ...session, accessToken: createAccessToken(user.userId, session) };
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          throw new AuthError(409, 'Email tersebut sudah terdaftar.');
        }
        throw error;
      }
    },

    async login({ email, password }) {
      const user = await repository.findUserByEmail(email);
      const candidateHash = user?.passwordHash ?? await dummyPasswordHash;
      const passwordMatches = await bcrypt.compare(password, candidateHash);
      if (!user || !user.isActive || !passwordMatches) {
        throw new AuthError(401, 'Email atau kata sandi tidak sesuai.');
      }

      const session = newSession();
      await repository.createSession({
        sessionId: session.sessionId,
        userId: user.userId,
        expiresAt: session.expiresAt,
      });
      const { passwordHash, isActive, ...safeUser } = user;
      return { user: safeUser, ...session, accessToken: createAccessToken(user.userId, session) };
    },

    async authenticate(accessToken) {
      let claims;
      try {
        claims = jwt.verify(accessToken, env.auth.jwtSecret, {
          algorithms: ['HS256'],
          audience: env.auth.jwtAudience,
          issuer: env.auth.jwtIssuer,
        });
      } catch {
        throw new AuthError(401, 'Sesi tidak valid atau sudah berakhir.');
      }
      if (typeof claims.sub !== 'string' || typeof claims.jti !== 'string') {
        throw new AuthError(401, 'Sesi tidak valid atau sudah berakhir.');
      }
      const user = await repository.findActiveSession(claims.jti, claims.sub);
      if (!user) throw new AuthError(401, 'Sesi tidak valid atau sudah berakhir.');
      return { user, sessionId: claims.jti };
    },

    async logout(sessionId, userId) {
      await repository.revokeSession(sessionId, userId);
    },
  };
}
