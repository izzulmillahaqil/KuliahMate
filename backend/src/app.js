import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import healthRoutes from './modules/health/health.routes.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.clientOrigin }));
app.use(express.json({ limit: '1mb' }));

app.use(`${env.apiPrefix}/health`, healthRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
