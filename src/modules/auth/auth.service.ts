import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { prisma } from '../../shared/prisma/client';
import { env } from '../../config/env';
import { UnauthorizedError } from '../../shared/utils/errors';
import type { LoginDto, ChangePasswordDto } from './auth.schema';

export class AuthService {
  // ── Login ─────────────────────────────────────────
  async login(dto: LoginDto) {
    const employee = await prisma.employee.findUnique({
      where: { email: dto.email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        avatarUrl: true,
        departmentId: true,
      },
    });

    if (!employee) throw new UnauthorizedError('Invalid email or password');
    if (employee.status !== 'ACTIVE') throw new UnauthorizedError('Account is inactive');

    const isMatch = await bcrypt.compare(dto.password, employee.passwordHash);
    if (!isMatch) throw new UnauthorizedError('Invalid email or password');

    const { accessToken, refreshToken } = this.generateTokens(employee.id, employee.email, employee.role);

    // Store hashed refresh token
    const hashedRefresh = await bcrypt.hash(refreshToken, 10);
    await prisma.employee.update({ where: { id: employee.id }, data: { refreshToken: hashedRefresh } });

    return {
      accessToken,
      refreshToken,
      employee: {
        id: employee.id,
        email: employee.email,
        firstName: employee.firstName,
        lastName: employee.lastName,
        role: employee.role,
        avatarUrl: employee.avatarUrl,
      },
    };
  }

  // ── Refresh Token ─────────────────────────────────
  async refresh(token: string) {
    let payload: { sub: string; email: string; role: string };
    try {
      payload = jwt.verify(token, env.JWT_REFRESH_SECRET) as typeof payload;
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    const employee = await prisma.employee.findFirst({
      where: { id: payload.sub, status: 'ACTIVE' },
    });

    if (!employee?.refreshToken) throw new UnauthorizedError('Session expired');

    const isValid = await bcrypt.compare(token, employee.refreshToken);
    if (!isValid) throw new UnauthorizedError('Invalid refresh token');

    const tokens = this.generateTokens(employee.id, employee.email, employee.role);

    const hashedRefresh = await bcrypt.hash(tokens.refreshToken, 10);
    await prisma.employee.update({ where: { id: employee.id }, data: { refreshToken: hashedRefresh } });

    return tokens;
  }

  // ── Logout ────────────────────────────────────────
  async logout(employeeId: string) {
    await prisma.employee.update({ where: { id: employeeId }, data: { refreshToken: null } });
  }

  // ── Change Password ───────────────────────────────
  async changePassword(employeeId: string, dto: ChangePasswordDto) {
    const employee = await prisma.employee.findUniqueOrThrow({ where: { id: employeeId } });

    const isMatch = await bcrypt.compare(dto.currentPassword, employee.passwordHash);
    if (!isMatch) throw new UnauthorizedError('Current password is incorrect');

    const newHash = await bcrypt.hash(dto.newPassword, 12);
    await prisma.employee.update({ where: { id: employeeId }, data: { passwordHash: newHash } });
  }

  // ── Helpers ───────────────────────────────────────
 private generateTokens(sub: string, email: string, role: string) {
  const accessToken = jwt.sign(
    { sub, email, role },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
    }
  );

  const refreshToken = jwt.sign(
    { sub, email, role },
    env.JWT_REFRESH_SECRET,
    {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
    }
  );

  return { accessToken, refreshToken };
}
  static hashPassword(plain: string) {
    return bcrypt.hash(plain, 12);
  }
}

export const authService = new AuthService();
