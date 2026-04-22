import { PrismaClient, Role, LeaveType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Departments ───────────────────────────────────
  const engineering = await prisma.department.upsert({
    where: { code: 'ENG' },
    update: {},
    create: { name: 'Engineering', code: 'ENG', description: 'Software Engineering' },
  });
  const hr = await prisma.department.upsert({
    where: { code: 'HR' },
    update: {},
    create: { name: 'Human Resources', code: 'HR', description: 'HR Department' },
  });

  // ── Positions ─────────────────────────────────────
  const seniorDev = await prisma.position.upsert({
    where: { code: 'SEN-DEV' },
    update: {},
    create: { name: 'Senior Developer', code: 'SEN-DEV', baseSalary: 25000000 },
  });
  const hrManager = await prisma.position.upsert({
    where: { code: 'HR-MGR' },
    update: {},
    create: { name: 'HR Manager', code: 'HR-MGR', baseSalary: 20000000 },
  });

  // ── Admin Employee ────────────────────────────────
  const adminHash = await bcrypt.hash('Admin@123456', 12);
  const admin = await prisma.employee.upsert({
    where: { email: 'admin@hrm.com' },
    update: {},
    create: {
      employeeCode: 'EMP-001',
      email: 'admin@hrm.com',
      passwordHash: adminHash,
      firstName: 'Admin',
      lastName: 'System',
      role: Role.ADMIN,
      departmentId: hr.id,
      positionId: hrManager.id,
    },
  });

  // ── HR Employee ───────────────────────────────────
  const hrHash = await bcrypt.hash('Hr@123456', 12);
  await prisma.employee.upsert({
    where: { email: 'hr@hrm.com' },
    update: {},
    create: {
      employeeCode: 'EMP-002',
      email: 'hr@hrm.com',
      passwordHash: hrHash,
      firstName: 'Nguyen',
      lastName: 'Thi Lan',
      role: Role.HR,
      departmentId: hr.id,
      positionId: hrManager.id,
    },
  });

  // ── Sample Employee ───────────────────────────────
  const empHash = await bcrypt.hash('Emp@123456', 12);
  await prisma.employee.upsert({
    where: { email: 'employee@hrm.com' },
    update: {},
    create: {
      employeeCode: 'EMP-003',
      email: 'employee@hrm.com',
      passwordHash: empHash,
      firstName: 'Tran',
      lastName: 'Van Nam',
      role: Role.EMPLOYEE,
      departmentId: engineering.id,
      positionId: seniorDev.id,
    },
  });

  // ── Leave Type Configs ────────────────────────────
  const leaveTypes = [
    { name: 'Annual Leave', code: LeaveType.ANNUAL, daysAllowed: 12, isPaid: true },
    { name: 'Sick Leave', code: LeaveType.SICK, daysAllowed: 5, isPaid: true },
    { name: 'Maternity Leave', code: LeaveType.MATERNITY, daysAllowed: 180, isPaid: true },
    { name: 'Paternity Leave', code: LeaveType.PATERNITY, daysAllowed: 5, isPaid: true },
    { name: 'Unpaid Leave', code: LeaveType.UNPAID, daysAllowed: 30, isPaid: false },
    { name: 'Emergency Leave', code: LeaveType.EMERGENCY, daysAllowed: 3, isPaid: true },
  ];

  for (const lt of leaveTypes) {
    await prisma.leaveType_Config.upsert({
      where: { name: lt.name },
      update: {},
      create: lt,
    });
  }

  console.log('✅ Seed completed!');
  console.log('');
  console.log('👤 Test accounts:');
  console.log('   ADMIN  → admin@hrm.com      / Admin@123456');
  console.log('   HR     → hr@hrm.com         / Hr@123456');
  console.log('   EMP    → employee@hrm.com   / Emp@123456');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
