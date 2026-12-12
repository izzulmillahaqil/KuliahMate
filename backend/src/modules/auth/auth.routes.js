import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../../config/env.js';
import { createAuthenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { loginSchema, registerSchema } from './auth.schemas.js';

const SESSION_TTL_MS = env.auth.sessionTtlDays * 24 * 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    path: env.apiPrefix,
  };
}

function sendSession(req, res, result, status) {
  const { accessToken, user, expiresAt } = result;
  if (req.get('origin')) {
    res.cookie(env.auth.cookieName, accessToken, { ...cookieOptions(), maxAge: SESSION_TTL_MS });
    return res.status(status).json({ success: true, data: { user, expiresAt } });
  }
  return res.status(status).json({ success: true, data: { user, accessToken, expiresAt } });
}

export function createAuthRouter(authService) {
  const router = Router();
  const authenticate = createAuthenticate(authService);
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({
      success: false,
      error: { message: 'Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.' },
    }),
  });

  router.post('/register', validate(registerSchema), async (req, res) => {
    const result = await authService.register(req.validatedBody);
    return sendSession(req, res, result, 201);
  });

  router.post('/login', loginLimiter, validate(loginSchema), async (req, res) => {
    const result = await authService.login(req.validatedBody);
    return sendSession(req, res, result, 200);
  });

  router.get('/me', authenticate, (req, res) => {
    res.json({ success: true, data: { user: req.user } });
  });

  router.post('/logout', authenticate, async (req, res) => {
    await authService.logout(req.authSessionId, req.user.userId);
    res.clearCookie(env.auth.cookieName, cookieOptions());
    res.json({ success: true, data: { message: 'Anda telah keluar.' } });
  });

  return router;
}
