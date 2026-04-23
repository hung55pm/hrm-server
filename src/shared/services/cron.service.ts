import cron from 'node-cron';
import { logger } from '../utils/logger';
import { addPayrollJob } from './queue.service';

export function registerCronJobs() {
  // Tính lương cuối tháng - 23:00 ngày cuối tháng
  cron.schedule('0 23 28-31 * *', async () => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (tomorrow.getDate() === 1) {
      logger.info('Cron: processing payroll...');
      await addPayrollJob({ month: now.getMonth() + 1, year: now.getFullYear() });
    }
  });

  // Tổng hợp chấm công hàng ngày - 23:55 mỗi ngày
  cron.schedule('55 23 * * *', () => {
    logger.info('Cron: daily attendance summary');
    // trigger attendance summary job
  });

  // Nhắc nhở chưa check-in - 9:30 sáng
  cron.schedule('30 9 * * 1-5', () => {
    logger.info('Cron: check-in reminder');
    // trigger reminder job
  });

  logger.info('Cron jobs registered: payroll, attendance-summary, check-in-reminder');
}
