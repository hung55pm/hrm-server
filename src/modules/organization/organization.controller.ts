import { Request, Response, NextFunction } from 'express';
import { departmentService, positionService } from './organization.service';
import { sendSuccess, sendCreated } from '../../shared/utils/response';

// ═══════════════════════════════════════════════════
// DEPARTMENT CONTROLLER
// ═══════════════════════════════════════════════════

export class DepartmentController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await departmentService.list(req.query as never);
      sendSuccess(res, data, 'Departments fetched');
    } catch (err) { next(err); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await departmentService.findById(req.params.id);
      sendSuccess(res, data);
    } catch (err) { next(err); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await departmentService.create(req.body);
      sendCreated(res, data, 'Department created');
    } catch (err) { next(err); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await departmentService.update(req.params.id, req.body);
      sendSuccess(res, data, 'Department updated');
    } catch (err) { next(err); }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await departmentService.delete(req.params.id);
      sendSuccess(res, null, 'Department deleted');
    } catch (err) { next(err); }
  }
}

// ═══════════════════════════════════════════════════
// POSITION CONTROLLER
// ═══════════════════════════════════════════════════

export class PositionController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await positionService.list(req.query as never);
      sendSuccess(res, data, 'Positions fetched');
    } catch (err) { next(err); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await positionService.findById(req.params.id);
      sendSuccess(res, data);
    } catch (err) { next(err); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await positionService.create(req.body);
      sendCreated(res, data, 'Position created');
    } catch (err) { next(err); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await positionService.update(req.params.id, req.body);
      sendSuccess(res, data, 'Position updated');
    } catch (err) { next(err); }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await positionService.delete(req.params.id);
      sendSuccess(res, null, 'Position deleted');
    } catch (err) { next(err); }
  }
}

export const departmentController = new DepartmentController();
export const positionController   = new PositionController();
