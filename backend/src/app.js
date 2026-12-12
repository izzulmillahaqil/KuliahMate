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
import { createCourseService } from './modules/courses/course.service.js';
import { createCourseRouter } from './modules/courses/course.routes.js';
import { createScheduleService } from './modules/schedules/schedule.service.js';
import { createScheduleRouter } from './modules/schedules/schedule.routes.js';
import { createTaskService } from './modules/tasks/task.service.js';
import { createTaskRouter } from './modules/tasks/task.routes.js';
import { createNoteService } from './modules/notes/note.service.js';
import { createNoteRouter } from './modules/notes/note.routes.js';
import { createDashboardService } from './modules/dashboard/dashboard.service.js';
import { createDashboardRouter } from './modules/dashboard/dashboard.routes.js';

const defaultAuthService = createAuthService();
const defaultSemesterService = createSemesterService();
const defaultCourseService = createCourseService();
const defaultScheduleService = createScheduleService();
const defaultTaskService = createTaskService();
const defaultNoteService = createNoteService();
const defaultDashboardService = createDashboardService();

export function createApp({
  authService = defaultAuthService,
  semesterService = defaultSemesterService,
  courseService = defaultCourseService,
  scheduleService = defaultScheduleService,
  taskService = defaultTaskService,
  noteService = defaultNoteService,
  dashboardService = defaultDashboardService,
} = {}) {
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
  app.use(`${env.apiPrefix}/courses`, createCourseRouter(courseService, authService));
  app.use(`${env.apiPrefix}/schedules`, createScheduleRouter(scheduleService, authService));
  app.use(`${env.apiPrefix}/tasks`, createTaskRouter(taskService, authService));
  app.use(`${env.apiPrefix}/notes`, createNoteRouter(noteService, authService));
  app.use(`${env.apiPrefix}/dashboard`, createDashboardRouter(dashboardService, authService));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
