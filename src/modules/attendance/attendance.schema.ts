import { z } from 'zod';

export const checkInSchema = z.object({
  location: z.string().optional(),
  isRemote: z.boolean().default(false),
  note: z.string().optional(),
});

export const checkOutSchema = z.object({
  note: z.string().optional(),
});

export const listAttendanceSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(30),
  employeeId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EARLY_LEAVE', 'HALF_DAY', 'REMOTE']).optional(),
});

export const manualAttendanceSchema = z.object({
  employeeId: z.string(),
  date: z.string(),
  checkIn: z.string().datetime().optional(),
  checkOut: z.string().datetime().optional(),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EARLY_LEAVE', 'HALF_DAY', 'REMOTE']),
  note: z.string().optional(),
});

export type CheckInDto = z.infer<typeof checkInSchema>;
export type ListAttendanceDto = z.infer<typeof listAttendanceSchema>;
export type ManualAttendanceDto = z.infer<typeof manualAttendanceSchema>;
