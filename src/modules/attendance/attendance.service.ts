import dayjs from 'dayjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/prisma/client';
import { AppError, NotFoundError } from '../../shared/utils/errors';
import { paginate } from '../../shared/utils/response';
import type { CheckInDto, ListAttendanceDto, ManualAttendanceDto } from './attendance.schema';

// Config: work starts at 08:30, late after 09:00
const WORK_START = { hour: 8, minute: 30 };
const LATE_THRESHOLD = { hour: 9, minute: 0 };

export class AttendanceService {
  async checkIn(employeeId: string, dto: CheckInDto, ipAddress?: string) {
    const today = dayjs().startOf('day').toDate();

    const existing = await prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId, date: today } },
    });

    if (existing?.checkIn) throw new AppError('Already checked in today', 409);

    const now = dayjs();
    const isLate = now.hour() > LATE_THRESHOLD.hour ||
      (now.hour() === LATE_THRESHOLD.hour && now.minute() > LATE_THRESHOLD.minute);

    const status = dto.isRemote ? 'REMOTE' : isLate ? 'LATE' : 'PRESENT';

    const attendance = await prisma.attendance.upsert({
      where: { employeeId_date: { employeeId, date: today } },
      create: {
        employeeId,
        date: today,
        checkIn: now.toDate(),
        status,
        isRemote: dto.isRemote,
        location: dto.location,
        note: dto.note,
        ipAddress,
      },
      update: {
        checkIn: now.toDate(),
        status,
        isRemote: dto.isRemote,
        location: dto.location,
        note: dto.note,
        ipAddress,
      },
    });

    return attendance;
  }

  async checkOut(employeeId: string) {
    const today = dayjs().startOf('day').toDate();
    const attendance = await prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId, date: today } },
    });

    if (!attendance) throw new AppError('No check-in found for today', 400);
    if (!attendance.checkIn) throw new AppError('Must check in first', 400);
    if (attendance.checkOut) throw new AppError('Already checked out today', 409);

    const now = dayjs();
    const checkIn = dayjs(attendance.checkIn);
    const workHours = now.diff(checkIn, 'minute') / 60;

    // Mark early leave if < 8 hours
    let status = attendance.status;
    if (workHours < 8 && status === 'PRESENT') status = 'EARLY_LEAVE';

    return prisma.attendance.update({
      where: { employeeId_date: { employeeId, date: today } },
      data: { checkOut: now.toDate(), workHours: Number(workHours.toFixed(2)), status },
    });
  }

  async getTodayStatus(employeeId: string) {
    const today = dayjs().startOf('day').toDate();
    return prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId, date: today } },
    });
  }

  async list(dto: ListAttendanceDto, requesterId: string, requesterRole: string) {
    const { page, limit, from, to, status } = dto;
    const skip = (page - 1) * limit;

    // Non-manager can only view their own
    const employeeId = ['ADMIN', 'HR', 'MANAGER'].includes(requesterRole)
      ? dto.employeeId
      : requesterId;

    const where: Prisma.AttendanceWhereInput = {
      ...(employeeId && { employeeId }),
      ...(from && { date: { gte: new Date(from) } }),
      ...(to && { date: { lte: new Date(to) } }),
      ...(status && { status }),
    };

    const [total, records] = await Promise.all([
      prisma.attendance.count({ where }),
      prisma.attendance.findMany({
        where,
        include: { employee: { select: { firstName: true, lastName: true, employeeCode: true } } },
        skip,
        take: limit,
        orderBy: { date: 'desc' },
      }),
    ]);

    return { records, meta: paginate(page, limit, total) };
  }

  async monthlySummary(employeeId: string, month: number, year: number) {
    const start = dayjs(`${year}-${month}-01`).startOf('month').toDate();
    const end = dayjs(`${year}-${month}-01`).endOf('month').toDate();

    const records = await prisma.attendance.findMany({
      where: { employeeId, date: { gte: start, lte: end } },
    });

    const summary = {
      total: records.length,
      present: records.filter((r) => r.status === 'PRESENT').length,
      absent: records.filter((r) => r.status === 'ABSENT').length,
      late: records.filter((r) => r.status === 'LATE').length,
      remote: records.filter((r) => r.status === 'REMOTE').length,
      totalWorkHours: records.reduce((acc, r) => acc + Number(r.workHours ?? 0), 0),
    };

    return { summary, records };
  }

  async manualEntry(dto: ManualAttendanceDto, createdBy: string) {
    const employee = await prisma.employee.findUnique({ where: { id: dto.employeeId } });
    if (!employee) throw new NotFoundError('Employee');

    const date = dayjs(dto.date).startOf('day').toDate();
    let workHours: number | undefined;

    if (dto.checkIn && dto.checkOut) {
      workHours = dayjs(dto.checkOut).diff(dayjs(dto.checkIn), 'minute') / 60;
    }

    return prisma.attendance.upsert({
      where: { employeeId_date: { employeeId: dto.employeeId, date } },
      create: {
        employeeId: dto.employeeId,
        date,
        checkIn: dto.checkIn ? new Date(dto.checkIn) : undefined,
        checkOut: dto.checkOut ? new Date(dto.checkOut) : undefined,
        status: dto.status,
        workHours: workHours ? Number(workHours.toFixed(2)) : undefined,
        note: dto.note,
      },
      update: {
        checkIn: dto.checkIn ? new Date(dto.checkIn) : undefined,
        checkOut: dto.checkOut ? new Date(dto.checkOut) : undefined,
        status: dto.status,
        workHours: workHours ? Number(workHours.toFixed(2)) : undefined,
        note: dto.note,
      },
    });
  }
}

export const attendanceService = new AttendanceService();
