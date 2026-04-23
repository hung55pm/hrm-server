import { Queue, Worker, Job } from 'bullmq';
import { env } from '../../config/env';
import { logger } from '../utils/logger';

const connection = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
};

// ─── Queue Definitions ────────────────────────────

export const emailQueue = new Queue('email', { connection });
export const notificationQueue = new Queue('notification', { connection });
export const payrollQueue = new Queue('payroll', { connection });
export const reportQueue = new Queue('report', { connection });

// ─── Job Types ────────────────────────────────────

export interface EmailJob {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export interface NotificationJob {
  employeeId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export interface PayrollJob {
  month: number;
  year: number;
  employeeIds?: string[];
}

// ─── Job Adders ──────────────────────────────────

export const addEmailJob = (data: EmailJob, delay?: number) =>
  emailQueue.add('send-email', data, { delay, attempts: 3, backoff: { type: 'exponential', delay: 5000 } });

export const addNotificationJob = (data: NotificationJob) =>
  notificationQueue.add('send-notification', data, { attempts: 3 });

export const addPayrollJob = (data: PayrollJob) =>
  payrollQueue.add('process-payroll', data, { attempts: 1 });

// ─── Worker Setup ────────────────────────────────

export function createWorker(queueName: string, processor: (job: Job) => Promise<void>) {
  const worker = new Worker(queueName, processor, { connection, concurrency: 5 });

  worker.on('completed', (job) => logger.info(`Queue [${queueName}] job ${job.id} completed`));
  worker.on('failed', (job, err) => logger.error(`Queue [${queueName}] job ${job?.id} failed:`, err));

  return worker;
}
