import dayjs from 'dayjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/prisma/client';
import { AppError, NotFoundError } from '../../shared/utils/errors';
import { paginate } from '../../shared/utils/response';
import { addEmailJob } from '../../shared/services/queue.service';
import { emailTemplates } from '../../shared/services/mail.service';

// Vietnam social insurance rates (2024)
const INSURANCE_RATES = {
  bhxh_employee: 0.08,
  bhyt_employee: 0.015,
  bhtn_employee: 0.01,
  bhxh_employer: 0.175,
  bhyt_employer: 0.03,
  bhtn_employer: 0.01,
};

// PIT brackets (VND)
const PIT_BRACKETS = [
  { max: 5_000_000, rate: 0.05 },
  { max: 10_000_000, rate: 0.10 },
  { max: 18_000_000, rate: 0.15 },
  { max: 32_000_000, rate: 0.20 },
  { max: 52_000_000, rate: 0.25 },
  { max: 80_000_000, rate: 0.30 },
  { max: Infinity, rate: 0.35 },
];

const PERSONAL_DEDUCTION = 11_000_000;
const DEPENDENT_DEDUCTION = 4_400_000;

function calculatePIT(taxableIncome: number, dependents = 0): number {
  const deduction = PERSONAL_DEDUCTION + dependents * DEPENDENT_DEDUCTION;
  const assessable = Math.max(0, taxableIncome - deduction);
  if (assessable <= 0) return 0;

  let tax = 0;
  let prev = 0;
  for (const bracket of PIT_BRACKETS) {
    if (assessable <= prev) break;
    const chunk = Math.min(assessable, bracket.max) - prev;
    tax += chunk * bracket.rate;
    prev = bracket.max;
  }
  return Math.round(tax);
}

export class PayrollService {
  async processMonth(month: number, year: number, employeeIds?: string[]) {
    const employees = await prisma.employee.findMany({
      where: {
        status: 'ACTIVE',
        ...(employeeIds?.length ? { id: { in: employeeIds } } : {}),
        position: { isNot: null },
      },
      include: { position: true },
    });

    const results = [];
    for (const emp of employees) {
      try {
        const payroll = await this.calculateForEmployee(emp.id, month, year);
        results.push({ employeeId: emp.id, status: 'success', payrollId: payroll.id });
      } catch (err) {
        results.push({ employeeId: emp.id, status: 'failed', error: (err as Error).message });
      }
    }

    return results;
  }

  async calculateForEmployee(employeeId: string, month: number, year: number) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: { position: true },
    });

    if (!employee?.position) throw new AppError('Employee has no position with salary', 400);

    const existing = await prisma.payroll.findUnique({
      where: { employeeId_month_year: { employeeId, month, year } },
    });

    if (existing && existing.status !== 'DRAFT') {
      throw new AppError(`Payroll already processed for ${month}/${year}`, 409);
    }

    // Working days in month (Mon-Fri)
    const start = dayjs(`${year}-${month}-01`);
    const end = start.endOf('month');
    let workingDays = 0;
    let cursor = start;
    while (cursor.isBefore(end) || cursor.isSame(end, 'day')) {
      if (cursor.day() !== 0 && cursor.day() !== 6) workingDays++;
      cursor = cursor.add(1, 'day');
    }

    // Actual attendance
    const attendances = await prisma.attendance.findMany({
      where: {
        employeeId,
        date: { gte: start.toDate(), lte: end.toDate() },
        status: { in: ['PRESENT', 'LATE', 'REMOTE', 'HALF_DAY'] },
      },
    });

    const actualDays = attendances.reduce((acc, a) => {
      return acc + (a.status === 'HALF_DAY' ? 0.5 : 1);
    }, 0);

    const baseSalary = Number(employee.position.baseSalary);
    const dailyRate = baseSalary / workingDays;
    const grossSalary = dailyRate * actualDays;

    // Insurance (based on base salary, capped at 20x min wage)
    const insuranceBase = Math.min(baseSalary, 29_800_000);
    const insuranceEmployee =
      insuranceBase * (INSURANCE_RATES.bhxh_employee + INSURANCE_RATES.bhyt_employee + INSURANCE_RATES.bhtn_employee);
    const insuranceEmployer =
      insuranceBase * (INSURANCE_RATES.bhxh_employer + INSURANCE_RATES.bhyt_employer + INSURANCE_RATES.bhtn_employer);

    const taxableIncome = grossSalary - insuranceEmployee;
    const personalIncomeTax = calculatePIT(taxableIncome);
    const netSalary = taxableIncome - personalIncomeTax;

    const data = {
      employeeId,
      month,
      year,
      baseSalary,
      workingDays,
      actualDays,
      overtimeHours: 0,
      overtimePay: 0,
      bonus: 0,
      allowances: 0,
      deductions: 0,
      insuranceEmployee: Math.round(insuranceEmployee),
      insuranceEmployer: Math.round(insuranceEmployer),
      taxableIncome: Math.round(taxableIncome),
      personalIncomeTax,
      grossSalary: Math.round(grossSalary),
      netSalary: Math.round(netSalary),
      status: 'DRAFT' as const,
    };

    const payroll = existing
      ? await prisma.payroll.update({ where: { id: existing.id }, data })
      : await prisma.payroll.create({ data });

    return payroll;
  }

  async approve(id: string) {
    const payroll = await prisma.payroll.findUnique({
      where: { id },
      include: { employee: { select: { email: true, firstName: true, lastName: true } } },
    });

    if (!payroll) throw new NotFoundError('Payroll');
    if (payroll.status !== 'DRAFT') throw new AppError('Payroll is not in draft status', 400);

    const updated = await prisma.payroll.update({ where: { id }, data: { status: 'APPROVED' } });

    const monthName = dayjs(`${payroll.year}-${payroll.month}-01`).format('MMMM');
    await addEmailJob({
      to: payroll.employee.email,
      ...emailTemplates.payslipReady(
        `${payroll.employee.firstName} ${payroll.employee.lastName}`,
        monthName,
        payroll.year,
        `${Number(payroll.netSalary).toLocaleString('vi-VN')} VND`,
      ),
    });

    return updated;
  }

  async markPaid(id: string) {
    const payroll = await prisma.payroll.findUnique({ where: { id } });
    if (!payroll) throw new NotFoundError('Payroll');
    if (payroll.status !== 'APPROVED') throw new AppError('Payroll must be approved before marking paid', 400);
    return prisma.payroll.update({ where: { id }, data: { status: 'PAID', paidAt: new Date() } });
  }

  async list(page: number, limit: number, month?: number, year?: number, employeeId?: string, status?: string) {
    const skip = (page - 1) * limit;
    const where: Prisma.PayrollWhereInput = {
      ...(employeeId && { employeeId }),
      ...(month && { month }),
      ...(year && { year }),
      ...(status && { status: status as any }),
    };

    const [total, payrolls] = await Promise.all([
      prisma.payroll.count({ where }),
      prisma.payroll.findMany({
        where,
        include: { employee: { select: { firstName: true, lastName: true, employeeCode: true } } },
        skip,
        take: limit,
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
      }),
    ]);

    return { payrolls, meta: paginate(page, limit, total) };
  }

  async getPayslip(id: string, requesterId: string, requesterRole: string) {
    const payroll = await prisma.payroll.findUnique({
      where: { id },
      include: {
        employee: { select: { firstName: true, lastName: true, employeeCode: true, position: { select: { name: true } }, department: { select: { name: true } } } },
        payrollItems: true,
      },
    });

    if (!payroll) throw new NotFoundError('Payroll');
    if (!['ADMIN', 'HR'].includes(requesterRole) && payroll.employeeId !== requesterId) {
      throw new AppError('You can only view your own payslip', 403);
    }

    return payroll;
  }
}

export const payrollService = new PayrollService();

// Alias methods used by controller
// (findAll, findByEmployee, teamSummary already available via list())
