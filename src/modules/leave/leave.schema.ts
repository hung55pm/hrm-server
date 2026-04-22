import { z } from 'zod';

export const createLeaveSchema = z.object({
  leaveTypeId: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  reason: z.string().min(10, 'Please provide a reason (min 10 chars)'),
}).refine((d) => new Date(d.startDate) <= new Date(d.endDate), {
  message: 'Start date must be before or equal to end date',
  path: ['endDate'],
});

export const approveLeaveSchema = z.object({
  action: z.enum(['APPROVED', 'REJECTED']),
  rejectReason: z.string().optional(),
}).refine((d) => d.action !== 'REJECTED' || (d.rejectReason && d.rejectReason.length > 0), {
  message: 'Reject reason is required when rejecting',
  path: ['rejectReason'],
});

export const listLeaveSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  employeeId: z.string().optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']).optional(),
  year: z.coerce.number().optional(),
});

export type CreateLeaveDto = z.infer<typeof createLeaveSchema>;
export type ApproveLeaveDto = z.infer<typeof approveLeaveSchema>;
export type ListLeaveDto = z.infer<typeof listLeaveSchema>;
