import nodemailer from 'nodemailer';
import { env } from '../../config/env';
import { logger } from '../utils/logger';

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});

export interface MailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export async function sendMail(options: MailOptions): Promise<void> {
  try {
    await transporter.sendMail({ from: env.SMTP_FROM, ...options });
    logger.info(`Email sent to ${Array.isArray(options.to) ? options.to.join(', ') : options.to}`);
  } catch (err) {
    logger.error('Failed to send email:', err);
    throw err;
  }
}

// ─── Email Templates ─────────────────────────────

export const emailTemplates = {
  leaveApproved: (name: string, leaveType: string, startDate: string, endDate: string) => ({
    subject: 'Leave Request Approved',
    html: `
      <h2>Leave Request Approved</h2>
      <p>Dear <strong>${name}</strong>,</p>
      <p>Your <strong>${leaveType}</strong> leave request from <strong>${startDate}</strong> to <strong>${endDate}</strong> has been approved.</p>
      <p>Best regards,<br/>HR Team</p>
    `,
  }),

  leaveRejected: (name: string, leaveType: string, reason: string) => ({
    subject: 'Leave Request Rejected',
    html: `
      <h2>Leave Request Rejected</h2>
      <p>Dear <strong>${name}</strong>,</p>
      <p>Your <strong>${leaveType}</strong> leave request has been rejected.</p>
      <p>Reason: ${reason}</p>
      <p>Best regards,<br/>HR Team</p>
    `,
  }),

  payslipReady: (name: string, month: string, year: number, netSalary: string) => ({
    subject: `Payslip Ready - ${month} ${year}`,
    html: `
      <h2>Your Payslip is Ready</h2>
      <p>Dear <strong>${name}</strong>,</p>
      <p>Your payslip for <strong>${month} ${year}</strong> is ready. Net salary: <strong>${netSalary}</strong></p>
      <p>Please login to the HR portal to view details.</p>
      <p>Best regards,<br/>HR Team</p>
    `,
  }),

  welcomeEmployee: (name: string, email: string, tempPassword: string) => ({
    subject: 'Welcome to the Company',
    html: `
      <h2>Welcome aboard, ${name}! 🎉</h2>
      <p>Your account has been created:</p>
      <ul>
        <li>Email: <strong>${email}</strong></li>
        <li>Temporary Password: <strong>${tempPassword}</strong></li>
      </ul>
      <p>Please login and change your password immediately.</p>
      <p>Best regards,<br/>HR Team</p>
    `,
  }),
};
