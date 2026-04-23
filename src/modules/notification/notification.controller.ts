import { Request, Response, NextFunction } from 'express';
import { notificationService } from './notification.service';
import { sendSuccess } from '../../shared/utils/response';

export class NotificationController {
  async getMine(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const onlyUnread = req.query.unread === 'true';
      const result = await notificationService.findMine(req.user!.sub, page, limit, onlyUnread);
      sendSuccess(res, result.items, 'Notifications fetched', 200, result.meta);
    } catch (err) { next(err); }
  }

  async unreadCount(req: Request, res: Response, next: NextFunction) {
    try {
      const count = await notificationService.unreadCount(req.user!.sub);
      sendSuccess(res, { count });
    } catch (err) { next(err); }
  }

  async markRead(req: Request, res: Response, next: NextFunction) {
    try {
      const { ids } = req.body as { ids: string[] };
      await notificationService.markRead(ids, req.user!.sub);
      sendSuccess(res, null, 'Marked as read');
    } catch (err) { next(err); }
  }

  async markAllRead(req: Request, res: Response, next: NextFunction) {
    try {
      await notificationService.markAllRead(req.user!.sub);
      sendSuccess(res, null, 'All notifications marked as read');
    } catch (err) { next(err); }
  }

  async broadcast(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await notificationService.broadcast(req.body);
      sendSuccess(res, result, 'Broadcast sent');
    } catch (err) { next(err); }
  }
}

export const notificationController = new NotificationController();
