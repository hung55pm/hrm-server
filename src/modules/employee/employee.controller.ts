import { Request, Response, NextFunction } from 'express';
import { employeeService } from './employee.service';
import { sendSuccess, sendCreated } from '../../shared/utils/response';

export class EmployeeController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { employees, meta } = await employeeService.list(req.query as any);
      return sendSuccess(res, employees, 'Employees retrieved', 200, meta);
    } catch (err) { next(err); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const employee = await employeeService.findById(req.params.id);
      return sendSuccess(res, employee);
    } catch (err) { next(err); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const employee = await employeeService.create(req.body);
      return sendCreated(res, employee, 'Employee created successfully');
    } catch (err) { next(err); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const employee = await employeeService.update(req.params.id, req.body);
      return sendSuccess(res, employee, 'Employee updated successfully');
    } catch (err) { next(err); }
  }

  async deactivate(req: Request, res: Response, next: NextFunction) {
    try {
      const employee = await employeeService.deactivate(req.params.id);
      return sendSuccess(res, employee, 'Employee deactivated');
    } catch (err) { next(err); }
  }
}

export const employeeController = new EmployeeController();
