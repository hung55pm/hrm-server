import { prisma } from '../prisma/client';
import { logger } from '../utils/logger';

interface AuditOptions {
  employeeId?: string;
  action: string;
  entity: string;
  entityId?: string;
  oldValues?: unknown;
  newValues?: unknown;
  ipAddress?: string;
  userAgent?: string;
}

export async function auditLog(opts: AuditOptions): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        employeeId: opts.employeeId,
        action: opts.action,
        entity: opts.entity,
        entityId: opts.entityId,
        oldValues: opts.oldValues ? (opts.oldValues as object) : undefined,
        newValues: opts.newValues ? (opts.newValues as object) : undefined,
        ipAddress: opts.ipAddress,
        userAgent: opts.userAgent,
      },
    });
  } catch (err) {
    logger.error('Failed to write audit log:', err);
  }
}
