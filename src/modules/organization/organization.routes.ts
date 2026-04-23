import { Router } from 'express';
import { departmentController, positionController } from './organization.controller';
import { authenticate, isHR, isManager } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validate.middleware';
import {
  createDepartmentSchema, updateDepartmentSchema, listDepartmentSchema,
  createPositionSchema,   updatePositionSchema,   listPositionSchema,
} from './organization.schema';

// ── Department Router ─────────────────────────────
export const departmentRouter = Router();
departmentRouter.use(authenticate);

departmentRouter.get(
  '/',
  validate(listDepartmentSchema, 'query'),
  departmentController.list.bind(departmentController),
);
departmentRouter.get('/:id', departmentController.getById.bind(departmentController));
departmentRouter.post(
  '/',
  isHR,
  validate(createDepartmentSchema),
  departmentController.create.bind(departmentController),
);
departmentRouter.patch(
  '/:id',
  isHR,
  validate(updateDepartmentSchema),
  departmentController.update.bind(departmentController),
);
departmentRouter.delete('/:id', isHR, departmentController.delete.bind(departmentController));

// ── Position Router ───────────────────────────────
export const positionRouter = Router();
positionRouter.use(authenticate);

positionRouter.get(
  '/',
  validate(listPositionSchema, 'query'),
  positionController.list.bind(positionController),
);
positionRouter.get('/:id', positionController.getById.bind(positionController));
positionRouter.post(
  '/',
  isHR,
  validate(createPositionSchema),
  positionController.create.bind(positionController),
);
positionRouter.patch(
  '/:id',
  isHR,
  validate(updatePositionSchema),
  positionController.update.bind(positionController),
);
positionRouter.delete('/:id', isHR, positionController.delete.bind(positionController));
