import { env } from '../config/env.js';

export function createAuthenticate(authService) {
  return async (req, res, next) => {
    const authorization = req.get('authorization');
    let token;
    if (authorization) {
      const match = authorization.match(/^Bearer\s+(.+)$/i);
      if (!match) {
        return res.status(401).json({ success: false, error: { message: 'Sesi tidak valid atau sudah berakhir.' } });
      }
      token = match[1];
    } else {
      token = req.cookies?.[env.auth.cookieName];
    }

    if (!token) {
      return res.status(401).json({ success: false, error: { message: 'Silakan masuk untuk melanjutkan.' } });
    }

    try {
      const session = await authService.authenticate(token);
      req.user = session.user;
      req.authSessionId = session.sessionId;
      next();
    } catch (error) {
      if (error.status === 401) {
        return res.status(401).json({ success: false, error: { message: error.message } });
      }
      next(error);
    }
  };
}
