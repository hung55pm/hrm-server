import { Request, Response, NextFunction } from 'express';
import { payrollService } from './payroll.service';
import { sendSuccess, sendCreated } from '../../shared/utils/response';

export class PayrollController {
  async generate(req: Request, res: Response, next: NextFunction) {
    try {
      const { month, year } = req.body as { month: number; year: number };
      const result = await payrollService.processMonth(month, year);
      sendCreated(res, result, `Payroll generated for ${month}/${year}`);
    } catch (err) { next(err); }
  }

  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const month = req.query.month ? Number(req.query.month) : undefined;
      const year = req.query.year ? Number(req.query.year) : undefined;
      const result = await payrollService.list(page, limit, month, year);
      sendSuccess(res, result.items, 'Payrolls fetched', 200, result.meta);
    } catch (err) { next(err); }
  }

  async findOne(req: Request, res: Response, next: NextFunction) {
    try {
      const payroll = await payrollService.getPayslip(req.params.id, req.user!.sub, req.user!.role);
      sendSuccess(res, payroll);
    } catch (err) { next(err); }
  }

  async findMine(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 12;
      const result = await payrollService.list(page, limit, undefined, undefined, req.user!.sub);
      sendSuccess(res, result.items, 'My payslips', 200, result.meta);
    } catch (err) { next(err); }
  }

  async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const payroll = await payrollService.approve(req.params.id);
      sendSuccess(res, payroll, 'Payroll approved');
    } catch (err) { next(err); }
  }

  async markPaid(req: Request, res: Response, next: NextFunction) {
    try {
      const payroll = await payrollService.markPaid(req.params.id);
      sendSuccess(res, payroll, 'Payroll marked as paid');
    } catch (err) { next(err); }
  }

  async teamSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const month = Number(req.query.month) || new Date().getMonth() + 1;
      const year = Number(req.query.year) || new Date().getFullYear();
      const result = await payrollService.list(1, 100, month, year);
      sendSuccess(res, result);
    } catch (err) { next(err); }
  }
}

export const payrollController = new PayrollController();
