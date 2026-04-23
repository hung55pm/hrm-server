import { z } from 'zod';

// ── Department ────────────────────────────────────

export const createDepartmentSchema = z.object({
  name: z.string().min(1, 'Tên phòng ban không được để trống'),
  code: z.string().min(1).toUpperCase(),
  description: z.string().optional(),
  managerId: z.string().optional(),
});

export const updateDepartmentSchema = createDepartmentSchema.partial();

export const listDepartmentSchema = z.object({
  search: z.string().optional(),
  includeStats: z.coerce.boolean().default(false), // include employee count
});

// ── Position ──────────────────────────────────────

export const createPositionSchema = z.object({
  name: z.string().min(1, 'Tên chức vụ không được để trống'),
  code: z.string().min(1).toUpperCase(),
  description: z.string().optional(),
  baseSalary: z.coerce.number().min(0).default(0),
});

export const updatePositionSchema = createPositionSchema.partial();

export const listPositionSchema = z.object({
  search: z.string().optional(),
  includeStats: z.coerce.boolean().default(false), // include employee count
});

// ── Types ─────────────────────────────────────────

export type CreateDepartmentDto = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentDto = z.infer<typeof updateDepartmentSchema>;
export type ListDepartmentDto   = z.infer<typeof listDepartmentSchema>;

export type CreatePositionDto   = z.infer<typeof createPositionSchema>;
export type UpdatePositionDto   = z.infer<typeof updatePositionSchema>;
export type ListPositionDto     = z.infer<typeof listPositionSchema>;
