import { Request, Response, NextFunction } from 'express';
import { attendanceService } from './attendance.service';
import { sendSuccess } from '../../shared/utils/response';

export class AttendanceController {
  async checkIn(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.checkIn(req.user!.sub, req.body, req.ip);
      return sendSuccess(res, record, 'Checked in successfully');
    } catch (err) { next(err); }
  }

  async checkOut(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.checkOut(req.user!.sub);
      return sendSuccess(res, record, 'Checked out successfully');
    } catch (err) { next(err); }
  }

  async today(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.getTodayStatus(req.user!.sub);
      return sendSuccess(res, record);
    } catch (err) { next(err); }
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { records, meta } = await attendanceService.list(req.query as any, req.user!.sub, req.user!.role);
      return sendSuccess(res, records, 'Attendance records retrieved', 200, meta);
    } catch (err) { next(err); }
  }

  async monthlySummary(req: Request, res: Response, next: NextFunction) {
    try {
      const { employeeId } = req.params;
      const { month, year } = req.query as { month: string; year: string };
      const result = await attendanceService.monthlySummary(employeeId, Number(month), Number(year));
      return sendSuccess(res, result);
    } catch (err) { next(err); }
  }

  async manualEntry(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.manualEntry(req.body, req.user!.sub);
      return sendSuccess(res, record, 'Attendance recorded manually');
    } catch (err) { next(err); }
  }
}

export const attendanceController = new AttendanceController();
