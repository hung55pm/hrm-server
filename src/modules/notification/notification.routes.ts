import { Router } from 'express';
import { notificationController } from './notification.controller';
import { authenticate, isHR } from '../../shared/middleware/auth.middleware';

export const notificationRouter = Router();

notificationRouter.use(authenticate);

// Employee: own notifications
notificationRouter.get('/', notificationController.getMine.bind(notificationController));
notificationRouter.get('/unread-count', notificationController.unreadCount.bind(notificationController));
notificationRouter.patch('/mark-read', notificationController.markRead.bind(notificationController));
notificationRouter.patch('/mark-all-read', notificationController.markAllRead.bind(notificationController));

// HR/Admin: broadcast
notificationRouter.post('/broadcast', isHR, notificationController.broadcast.bind(notificationController));
