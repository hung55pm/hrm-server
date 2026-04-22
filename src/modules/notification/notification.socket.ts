import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { logger } from '../../shared/utils/logger';

// Map employeeId -> Set of socket IDs
const connectedUsers = new Map<string, Set<string>>();

export function socketHandler(io: SocketServer) {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token as string;
    if (!token) return next(new Error('Authentication required'));
    try {
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub: string };
      socket.data.employeeId = payload.sub;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const empId: string = socket.data.employeeId;
    logger.debug(`Socket connected: ${socket.id} (employee: ${empId})`);

    if (!connectedUsers.has(empId)) connectedUsers.set(empId, new Set());
    connectedUsers.get(empId)!.add(socket.id);

    socket.join(`employee:${empId}`);

    socket.on('disconnect', () => {
      connectedUsers.get(empId)?.delete(socket.id);
      if (connectedUsers.get(empId)?.size === 0) connectedUsers.delete(empId);
      logger.debug(`Socket disconnected: ${socket.id}`);
    });
  });
}

// Push notification to specific employee(s)
export function pushToEmployee(io: SocketServer, employeeId: string, event: string, data: unknown) {
  io.to(`employee:${employeeId}`).emit(event, data);
}
