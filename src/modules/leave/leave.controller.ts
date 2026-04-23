import { Request, Response, NextFunction } from 'express';
import { leaveService } from './leave.service';
import { sendSuccess, sendCreated } from '../../shared/utils/response';

export class LeaveController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const request = await leaveService.create(req.user!.sub, req.body);
      return sendCreated(res, request, 'Leave request submitted');
    } catch (err) { next(err); }
  }

  async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const request = await leaveService.approve(req.params.id, req.user!.sub, req.body);
      return sendSuccess(res, request, `Leave ${req.body.action.toLowerCase()} successfully`);
    } catch (err) { next(err); }
  }

  async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      const request = await leaveService.cancel(req.params.id, req.user!.sub);
      return sendSuccess(res, request, 'Leave request cancelled');
    } catch (err) { next(err); }
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { requests, meta } = await leaveService.list(req.query as any, req.user!.sub, req.user!.role);
      return sendSuccess(res, requests, 'Leave requests retrieved', 200, meta);
    } catch (err) { next(err); }
  }

  async balance(req: Request, res: Response, next: NextFunction) {
    try {
      const year = Number(req.query.year) || new Date().getFullYear();
      const employeeId = req.params.employeeId || req.user!.sub;
      const balances = await leaveService.getBalance(employeeId, year);
      return sendSuccess(res, balances);
    } catch (err) { next(err); }
  }
}

export const leaveController = new LeaveController();
