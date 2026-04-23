import { prisma } from '../../shared/prisma/client';
import { NotFoundError, ConflictError } from '../../shared/utils/errors';
import type {
  CreateDepartmentDto, UpdateDepartmentDto, ListDepartmentDto,
  CreatePositionDto,   UpdatePositionDto,   ListPositionDto,
} from './organization.schema';

// ═══════════════════════════════════════════════════
// DEPARTMENT SERVICE
// ═══════════════════════════════════════════════════

export class DepartmentService {
  // ── List ──────────────────────────────────────────
  async list(dto: ListDepartmentDto) {
    const { search, includeStats } = dto;

    const departments = await prisma.department.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { code: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: {
        manager: {
          select: { id: true, firstName: true, lastName: true, avatarUrl: true },
        },
        ...(includeStats
          ? {
              employees: {
                where: { status: 'ACTIVE' },
                select: { id: true },
              },
            }
          : {}),
      },
      orderBy: { name: 'asc' },
    });

    // Attach employeeCount if requested
    return departments.map((d) => ({
      ...d,
      ...(includeStats && 'employees' in d
        ? { employeeCount: (d.employees as { id: string }[]).length, employees: undefined }
        : {}),
    }));
  }

  // ── Get one ───────────────────────────────────────
  async findById(id: string) {
    const dept = await prisma.department.findUnique({
      where: { id },
      include: {
        manager: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } },
        employees: {
          where: { status: 'ACTIVE' },
          select: { id: true, firstName: true, lastName: true, employeeCode: true, avatarUrl: true,
            position: { select: { id: true, name: true } },
          },
          orderBy: { firstName: 'asc' },
        },
      },
    });
    if (!dept) throw new NotFoundError('Department');
    return { ...dept, employeeCount: dept.employees.length };
  }

  // ── Create ────────────────────────────────────────
  async create(dto: CreateDepartmentDto) {
    const exists = await prisma.department.findFirst({
      where: { OR: [{ name: dto.name }, { code: dto.code }] },
    });
    if (exists) throw new ConflictError('Department name or code already exists');

    return prisma.department.create({
      data: dto,
      include: { manager: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  // ── Update ────────────────────────────────────────
  async update(id: string, dto: UpdateDepartmentDto) {
    await this.findById(id);

    // Check uniqueness conflicts on name/code (excluding self)
    if (dto.name || dto.code) {
      const conflict = await prisma.department.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(dto.name ? [{ name: dto.name }] : []),
            ...(dto.code ? [{ code: dto.code }] : []),
          ],
        },
      });
      if (conflict) throw new ConflictError('Department name or code already in use');
    }

    return prisma.department.update({
      where: { id },
      data: dto,
      include: { manager: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  // ── Delete ────────────────────────────────────────
  async delete(id: string) {
    await this.findById(id);

    // Check no active employees
    const activeCount = await prisma.employee.count({ where: { departmentId: id, status: 'ACTIVE' } });
    if (activeCount > 0) {
      throw new ConflictError(`Cannot delete department with ${activeCount} active employee(s). Reassign them first.`);
    }

    return prisma.department.delete({ where: { id } });
  }
}

// ═══════════════════════════════════════════════════
// POSITION SERVICE
// ═══════════════════════════════════════════════════

export class PositionService {
  // ── List ──────────────────────────────────────────
  async list(dto: ListPositionDto) {
    const { search, includeStats } = dto;

    const positions = await prisma.position.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { code: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: includeStats
        ? {
            employees: {
              where: { status: 'ACTIVE' },
              select: { id: true },
            },
          }
        : undefined,
      orderBy: { name: 'asc' },
    });

    return positions.map((p) => ({
      ...p,
      baseSalary: Number(p.baseSalary),
      ...(includeStats && 'employees' in p
        ? { employeeCount: (p.employees as { id: string }[]).length, employees: undefined }
        : {}),
    }));
  }

  // ── Get one ───────────────────────────────────────
  async findById(id: string) {
    const pos = await prisma.position.findUnique({
      where: { id },
      include: {
        employees: {
          where: { status: 'ACTIVE' },
          select: {
            id: true, firstName: true, lastName: true, employeeCode: true, avatarUrl: true,
            department: { select: { id: true, name: true } },
          },
          orderBy: { firstName: 'asc' },
        },
      },
    });
    if (!pos) throw new NotFoundError('Position');
    return { ...pos, baseSalary: Number(pos.baseSalary), employeeCount: pos.employees.length };
  }

  // ── Create ────────────────────────────────────────
  async create(dto: CreatePositionDto) {
    const exists = await prisma.position.findFirst({
      where: { OR: [{ name: dto.name }, { code: dto.code }] },
    });
    if (exists) throw new ConflictError('Position name or code already exists');

    const pos = await prisma.position.create({ data: dto });
    return { ...pos, baseSalary: Number(pos.baseSalary) };
  }

  // ── Update ────────────────────────────────────────
  async update(id: string, dto: UpdatePositionDto) {
    await this.findById(id);

    if (dto.name || dto.code) {
      const conflict = await prisma.position.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(dto.name ? [{ name: dto.name }] : []),
            ...(dto.code ? [{ code: dto.code }] : []),
          ],
        },
      });
      if (conflict) throw new ConflictError('Position name or code already in use');
    }

    const pos = await prisma.position.update({ where: { id }, data: dto });
    return { ...pos, baseSalary: Number(pos.baseSalary) };
  }

  // ── Delete ────────────────────────────────────────
  async delete(id: string) {
    await this.findById(id);

    const activeCount = await prisma.employee.count({ where: { positionId: id, status: 'ACTIVE' } });
    if (activeCount > 0) {
      throw new ConflictError(`Cannot delete position with ${activeCount} active employee(s). Reassign them first.`);
    }

    return prisma.position.delete({ where: { id } });
  }
}

export const departmentService = new DepartmentService();
export const positionService   = new PositionService();
