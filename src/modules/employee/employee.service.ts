import { randomBytes } from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/prisma/client';
import { AuthService } from '../auth/auth.service';
import { sendMail, emailTemplates } from '../../shared/services/mail.service';
import { NotFoundError, ConflictError } from '../../shared/utils/errors';
import { paginate } from '../../shared/utils/response';
import type { CreateEmployeeDto, UpdateEmployeeDto, ListEmployeeDto } from './employee.schema';

const EMPLOYEE_SELECT = {
  id: true,
  employeeCode: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  avatarUrl: true,
  gender: true,
  dateOfBirth: true,
  joinDate: true,
  status: true,
  role: true,
  department: { select: { id: true, name: true } },
  position: { select: { id: true, name: true } },
  manager: { select: { id: true, firstName: true, lastName: true } },
  createdAt: true,
} satisfies Prisma.EmployeeSelect;

export class EmployeeService {
  async list(dto: ListEmployeeDto) {
    const { page, limit, search, departmentId, status, role } = dto;
    const skip = (page - 1) * limit;

    const where: Prisma.EmployeeWhereInput = {
      ...(search && {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { employeeCode: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(departmentId && { departmentId }),
      ...(status && { status }),
      ...(role && { role }),
    };

    const [total, employees] = await Promise.all([
      prisma.employee.count({ where }),
      prisma.employee.findMany({ where, select: EMPLOYEE_SELECT, skip, take: limit, orderBy: { createdAt: 'desc' } }),
    ]);

    return { employees, meta: paginate(page, limit, total) };
  }

  async findById(id: string) {
    const emp = await prisma.employee.findUnique({ where: { id }, select: EMPLOYEE_SELECT });
    if (!emp) throw new NotFoundError('Employee');
    return emp;
  }

  async create(dto: CreateEmployeeDto) {
    const exists = await prisma.employee.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictError('Email already in use');

    const tempPassword = randomBytes(8).toString('hex');
    const passwordHash = await AuthService.hashPassword(tempPassword);
    const employeeCode = await this.generateCode();

    const employee = await prisma.employee.create({
      data: {
        ...dto,
        employeeCode,
        passwordHash,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
        joinDate: dto.joinDate ? new Date(dto.joinDate) : undefined,
      },
      select: EMPLOYEE_SELECT,
    });

    // Send welcome email (fire and forget)
    sendMail({
      to: dto.email,
      ...emailTemplates.welcomeEmployee(`${dto.firstName} ${dto.lastName}`, dto.email, tempPassword),
    }).catch(() => {});

    return employee;
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    await this.findById(id);
    return prisma.employee.update({
      where: { id },
      data: { ...dto, dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined },
      select: EMPLOYEE_SELECT,
    });
  }

  async deactivate(id: string) {
    await this.findById(id);
    return prisma.employee.update({ where: { id }, data: { status: 'INACTIVE' }, select: EMPLOYEE_SELECT });
  }

  private async generateCode(): Promise<string> {
    const count = await prisma.employee.count();
    return `EMP${String(count + 1).padStart(5, '0')}`;
  }
}

export const employeeService = new EmployeeService();
