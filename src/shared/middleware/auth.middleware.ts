import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../../config/env';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { prisma } from '../prisma/client';

export interface JwtPayload {
  sub: string;   // employee id
  email: string;
  role: Role;
  iat?: number;
  exp?: number;
}

// Extend Express Request
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      requestId?: string;
    }
  }
}

export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) throw new UnauthorizedError('Access token required');

    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;

    // Verify employee still exists and is active
    const employee = await prisma.employee.findFirst({
      where: { id: payload.sub, status: 'ACTIVE' },
      select: { id: true, role: true, email: true },
    });

    if (!employee) throw new UnauthorizedError('Account not found or inactive');

    req.user = { sub: employee.id, email: employee.email, role: employee.role };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) return next(new UnauthorizedError('Access token expired'));
    if (err instanceof jwt.JsonWebTokenError) return next(new UnauthorizedError('Invalid access token'));
    next(err);
  }
};

export const authorize = (...roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new UnauthorizedError());
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError(`Requires one of: ${roles.join(', ')}`));
    }
    next();
  };
};

// Shorthand role guards
export const isAdmin = authorize('ADMIN');
export const isHR = authorize('ADMIN', 'HR');
export const isManager = authorize('ADMIN', 'HR', 'MANAGER');
