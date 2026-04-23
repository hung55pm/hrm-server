import 'dotenv/config';
import http from 'http';
import { Server as SocketServer } from 'socket.io';
import { createApp } from './config/app';
import { env } from './config/env';
import { prisma } from './shared/prisma/client';
import { redis } from './shared/services/cache.service';
import { logger } from './shared/utils/logger';
import { socketHandler } from './modules/notification/notification.socket';
import { registerCronJobs } from './shared/services/cron.service';

async function bootstrap() {
  // ── Express App ───────────────────────────────────
  const app = createApp();
  const httpServer = http.createServer(app);

  // ── Socket.IO ─────────────────────────────────────
  const io = new SocketServer(httpServer, {
    cors: { origin: env.CORS_ORIGIN, credentials: true },
    transports: ['websocket', 'polling'],
  });

  socketHandler(io);

  // ── Database ──────────────────────────────────────
  await prisma.$connect();
  logger.info('✅ PostgreSQL connected');

  // ── Redis ─────────────────────────────────────────
  await redis.ping();
  logger.info('✅ Redis connected');

  // ── Cron Jobs ─────────────────────────────────────
  registerCronJobs();
  logger.info('✅ Cron jobs registered');

  // ── Start Server ──────────────────────────────────
  httpServer.listen(env.PORT,"0.0.0.0", () => {
    logger.info(`🚀 HRM Server running on port ${env.PORT} [${env.NODE_ENV}]`);
    logger.info(`📖 API: http://localhost:${env.PORT}${env.API_PREFIX}`);
  });

  // ── Graceful Shutdown ─────────────────────────────
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received — shutting down gracefully`);
    httpServer.close(async () => {
      await prisma.$disconnect();
      redis.disconnect();
      logger.info('Goodbye 👋');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('uncaughtException', (err) => {
    logger.error('Uncaught Exception:', err);
    process.exit(1);
  });
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Rejection:', reason);
    process.exit(1);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
