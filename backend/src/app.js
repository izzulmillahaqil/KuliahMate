import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import healthRoutes from './modules/health/health.routes.js';
import { createSemesterService } from './modules/semesters/semester.service.js';
import { createSemesterRouter } from './modules/semesters/semester.routes.js';

const defaultAuthService = createAuthService();
const defaultSemesterService = createSemesterService();

export function createApp({ authService = defaultAuthService, semesterService = defaultSemesterService } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use(`${env.apiPrefix}/health`, healthRoutes);
  app.use(`${env.apiPrefix}/auth`, (req, res, next) => {
    const origin = req.get('origin');
    if (origin && origin !== env.clientOrigin) {
      return res.status(403).json({
        success: false,
        error: { message: 'Asal permintaan tidak diizinkan.' },
      });
    }
    next();
  }, createAuthRouter(authService));
  app.use(`${env.apiPrefix}/semesters`, createSemesterRouter(semesterService, authService));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
