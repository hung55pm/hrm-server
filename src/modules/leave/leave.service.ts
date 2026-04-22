import dayjs from 'dayjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/prisma/client';
import { AppError, NotFoundError, ForbiddenError } from '../../shared/utils/errors';
import { paginate } from '../../shared/utils/response';
import { addNotificationJob, addEmailJob } from '../../shared/services/queue.service';
import { emailTemplates } from '../../shared/services/mail.service';
import type { CreateLeaveDto, ApproveLeaveDto, ListLeaveDto } from './leave.schema';

export class LeaveService {
  async create(employeeId: string, dto: CreateLeaveDto) {
    const leaveType = await prisma.leaveType_Config.findUnique({ where: { id: dto.leaveTypeId } });
    if (!leaveType) throw new NotFoundError('Leave type');

    const start = dayjs(dto.startDate);
    const end = dayjs(dto.endDate);
    const totalDays = end.diff(start, 'day') + 1;

    // Check balance
    const year = start.year();
    const balance = await prisma.leaveBalance.findUnique({
      where: { employeeId_leaveTypeId_year: { employeeId, leaveTypeId: dto.leaveTypeId, year } },
    });

    if (balance && Number(balance.remainingDays) < totalDays) {
      throw new AppError(`Insufficient leave balance. Remaining: ${balance.remainingDays} days`, 400);
    }

    // Check overlapping requests
    const overlap = await prisma.leaveRequest.findFirst({
      where: {
        employeeId,
        status: { in: ['PENDING', 'APPROVED'] },
        OR: [
          { startDate: { lte: end.toDate() }, endDate: { gte: start.toDate() } },
        ],
      },
    });

    if (overlap) throw new AppError('You have an overlapping leave request', 409);

    const request = await prisma.$transaction(async (tx) => {
      const req = await tx.leaveRequest.create({
        data: {
          employeeId,
          leaveTypeId: dto.leaveTypeId,
          startDate: start.toDate(),
          endDate: end.toDate(),
          totalDays,
          reason: dto.reason,
        },
        include: {
          employee: { select: { firstName: true, lastName: true, managerId: true } },
          leaveType: { select: { name: true } },
        },
      });

      // Reserve pending days in balance
      if (balance) {
        await tx.leaveBalance.update({
          where: { id: balance.id },
          data: {
            pendingDays: { increment: totalDays },
            remainingDays: { decrement: totalDays },
          },
        });
      }

      return req;
    });

    // Notify manager
    if (request.employee.managerId) {
      await addNotificationJob({
        employeeId: request.employee.managerId,
        type: 'LEAVE_REQUEST',
        title: 'New Leave Request',
        body: `${request.employee.firstName} ${request.employee.lastName} requested ${request.leaveType.name} leave`,
        data: { leaveRequestId: request.id },
      });
    }

    return request;
  }

  async approve(id: string, approverId: string, dto: ApproveLeaveDto) {
    const request = await prisma.leaveRequest.findUnique({
      where: { id },
      include: {
        employee: { select: { id: true, email: true, firstName: true, lastName: true } },
        leaveType: { select: { name: true } },
      },
    });

    if (!request) throw new NotFoundError('Leave request');
    if (request.status !== 'PENDING') throw new AppError('Leave request is not pending', 400);

    const updatedRequest = await prisma.$transaction(async (tx) => {
      const updated = await tx.leaveRequest.update({
        where: { id },
        data: {
          status: dto.action,
          approverId,
          approvedAt: new Date(),
          rejectReason: dto.action === 'REJECTED' ? dto.rejectReason : null,
        },
      });

      const year = dayjs(request.startDate).year();
      const balance = await tx.leaveBalance.findUnique({
        where: { employeeId_leaveTypeId_year: { employeeId: request.employeeId, leaveTypeId: request.leaveTypeId, year } },
      });

      if (balance) {
        if (dto.action === 'APPROVED') {
          await tx.leaveBalance.update({
            where: { id: balance.id },
            data: {
              usedDays: { increment: Number(request.totalDays) },
              pendingDays: { decrement: Number(request.totalDays) },
            },
          });
        } else {
          // Rejected — restore balance
          await tx.leaveBalance.update({
            where: { id: balance.id },
            data: {
              pendingDays: { decrement: Number(request.totalDays) },
              remainingDays: { increment: Number(request.totalDays) },
            },
          });
        }
      }

      return updated;
    });

    // Notify employee
    await addNotificationJob({
      employeeId: request.employee.id,
      type: dto.action === 'APPROVED' ? 'LEAVE_APPROVED' : 'LEAVE_REJECTED',
      title: `Leave ${dto.action === 'APPROVED' ? 'Approved' : 'Rejected'}`,
      body: `Your ${request.leaveType.name} leave has been ${dto.action.toLowerCase()}`,
      data: { leaveRequestId: id },
    });

    // Send email
    const startStr = dayjs(request.startDate).format('DD/MM/YYYY');
    const endStr = dayjs(request.endDate).format('DD/MM/YYYY');
    const fullName = `${request.employee.firstName} ${request.employee.lastName}`;

    if (dto.action === 'APPROVED') {
      await addEmailJob({
        to: request.employee.email,
        ...emailTemplates.leaveApproved(fullName, request.leaveType.name, startStr, endStr),
      });
    } else {
      await addEmailJob({
        to: request.employee.email,
        ...emailTemplates.leaveRejected(fullName, request.leaveType.name, dto.rejectReason!),
      });
    }

    return updatedRequest;
  }

  async cancel(id: string, employeeId: string) {
    const request = await prisma.leaveRequest.findFirst({ where: { id, employeeId } });
    if (!request) throw new NotFoundError('Leave request');
    if (request.status !== 'PENDING') throw new AppError('Only pending requests can be cancelled', 400);

    return prisma.$transaction(async (tx) => {
      const updated = await tx.leaveRequest.update({ where: { id }, data: { status: 'CANCELLED' } });
      const year = dayjs(request.startDate).year();
      const balance = await tx.leaveBalance.findUnique({
        where: { employeeId_leaveTypeId_year: { employeeId, leaveTypeId: request.leaveTypeId, year } },
      });
      if (balance) {
        await tx.leaveBalance.update({
          where: { id: balance.id },
          data: {
            pendingDays: { decrement: Number(request.totalDays) },
            remainingDays: { increment: Number(request.totalDays) },
          },
        });
      }
      return updated;
    });
  }

  async list(dto: ListLeaveDto, requesterId: string, requesterRole: string) {
    const { page, limit, status, year } = dto;
    const skip = (page - 1) * limit;

    const employeeId = ['ADMIN', 'HR', 'MANAGER'].includes(requesterRole) ? dto.employeeId : requesterId;

    const where: Prisma.LeaveRequestWhereInput = {
      ...(employeeId && { employeeId }),
      ...(status && { status }),
      ...(year && { startDate: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } }),
    };

    const [total, requests] = await Promise.all([
      prisma.leaveRequest.count({ where }),
      prisma.leaveRequest.findMany({
        where,
        include: {
          employee: { select: { firstName: true, lastName: true, employeeCode: true } },
          leaveType: { select: { name: true, code: true } },
          approver: { select: { firstName: true, lastName: true } },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { requests, meta: paginate(page, limit, total) };
  }

  async getBalance(employeeId: string, year: number) {
    return prisma.leaveBalance.findMany({
      where: { employeeId, year },
      include: { leaveType: { select: { name: true, code: true } } },
    });
  }
}

export const leaveService = new LeaveService();
