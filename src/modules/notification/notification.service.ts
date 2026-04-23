import { NotificationType, NotificationChannel } from '@prisma/client';
import { prisma } from '../../shared/prisma/client';
import { paginate } from '../../shared/utils/response';
import { NotFoundError } from '../../shared/utils/errors';
import { addEmailJob, addNotificationJob } from '../../shared/services/queue.service';
import { Prisma } from '@prisma/client';
export class NotificationService {
  // ── Create & Send ─────────────────────────────────
  async create(params: {
    employeeId: string;
    type: NotificationType;
    title: string;
    body: string;
    channel?: NotificationChannel;
    data?: Record<string, unknown>;
    sendEmail?: boolean;
    emailSubject?: string;
    emailHtml?: string;
  }) {
    const notification = await prisma.notification.create({
  data: {
    employeeId: params.employeeId,
    type: params.type,
    channel: params.channel ?? 'IN_APP',
    title: params.title,
    body: params.body,
    data: (params.data ?? {}) as Prisma.InputJsonValue,
  },
});

    // Queue background notification delivery
    await addNotificationJob({
      employeeId: params.employeeId,
      type: params.type,
      title: params.title,
      body: params.body,
      data: params.data,
    });

    // Optionally send email
    if (params.sendEmail && params.emailSubject && params.emailHtml) {
      const emp = await prisma.employee.findUnique({
        where: { id: params.employeeId },
        select: { email: true },
      });
      if (emp) {
        await addEmailJob({ to: emp.email, subject: params.emailSubject, html: params.emailHtml });
      }
    }

    return notification;
  }

  // ── Broadcast to department or all ───────────────
  async broadcast(params: {
    departmentId?: string;
    type: NotificationType;
    title: string;
    body: string;
  }) {
    const employees = await prisma.employee.findMany({
      where: {
        status: 'ACTIVE',
        ...(params.departmentId ? { departmentId: params.departmentId } : {}),
      },
      select: { id: true },
    });

    await prisma.notification.createMany({
      data: employees.map((e) => ({
        employeeId: e.id,
        type: params.type,
        channel: 'IN_APP' as NotificationChannel,
        title: params.title,
        body: params.body,
      })),
    });

    return { sent: employees.length };
  }

  // ── List my notifications ─────────────────────────
  async findMine(employeeId: string, page: number, limit: number, onlyUnread: boolean) {
    const where = { employeeId, ...(onlyUnread ? { isRead: false } : {}) };
    const [items, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.notification.count({ where }),
    ]);
    return { items, meta: paginate(page, limit, total) };
  }

  // ── Mark as read ──────────────────────────────────
  async markRead(ids: string[], employeeId: string) {
    await prisma.notification.updateMany({
      where: { id: { in: ids }, employeeId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllRead(employeeId: string) {
    await prisma.notification.updateMany({
      where: { employeeId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  // ── Unread count ──────────────────────────────────
  async unreadCount(employeeId: string) {
    return prisma.notification.count({ where: { employeeId, isRead: false } });
  }
}

export const notificationService = new NotificationService();
