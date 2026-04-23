import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './env';
import { errorHandler } from '../shared/middleware/error.middleware';
import { requestId } from '../shared/middleware/requestId.middleware';
import { logger } from '../shared/utils/logger';
import { swaggerRouter } from './swagger.setup';

// Routes
import { authRouter } from '../modules/auth/auth.routes';
import { employeeRouter } from '../modules/employee/employee.routes';
import { attendanceRouter } from '../modules/attendance/attendance.routes';
import { leaveRouter } from '../modules/leave/leave.routes';
import { payrollRouter } from '../modules/payroll/payroll.routes';
import { notificationRouter } from '../modules/notification/notification.routes';
import { departmentRouter, positionRouter } from '../modules/organization/organization.routes';

export function createApp() {
  const app = express();

  // ── Security ─────────────────────────────────────
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );

  // ── Rate Limiting ─────────────────────────────────
  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
      message: { success: false, message: 'Too many requests, please try again later.' },
    }),
  );

  // ── General Middleware ────────────────────────────
  app.use(compression());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(requestId);

  // ── HTTP Logging ──────────────────────────────────
  app.use(
    morgan('combined', {
      stream: { write: (msg) => logger.http(msg.trim()) },
      skip: (req) => req.url === '/health',
    }),
  );

  // ── Health Check ──────────────────────────────────
  app.get('/health', (_, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), env: env.NODE_ENV });
  });

  // ── Swagger Docs ──────────────────────────────────
  app.use('/docs', swaggerRouter);

  // ── API Routes ────────────────────────────────────
  const api = express.Router();

  api.use('/auth', authRouter);
  api.use('/employees', employeeRouter);
  api.use('/attendance', attendanceRouter);
  api.use('/leave', leaveRouter);
  api.use('/payroll', payrollRouter);
  api.use('/notifications', notificationRouter);
  api.use('/departments', departmentRouter);
  api.use('/positions', positionRouter);

  app.use(env.API_PREFIX, api);

  // ── 404 ───────────────────────────────────────────
  app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route ${req.method} ${req.url} not found` });
  });

  // ── Error Handler ─────────────────────────────────
  app.use(errorHandler);

  return app;
}
