import { Router } from 'express';
import { employeeController } from './employee.controller';
import { authenticate, isHR, isManager } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validate.middleware';
import { createEmployeeSchema, updateEmployeeSchema, listEmployeeSchema } from './employee.schema';

export const employeeRouter = Router();

employeeRouter.use(authenticate);

employeeRouter.get('/', isManager, validate(listEmployeeSchema, 'query'), employeeController.list);
employeeRouter.get('/:id', isManager, employeeController.getById);
employeeRouter.post('/', isHR, validate(createEmployeeSchema), employeeController.create);
employeeRouter.patch('/:id', isHR, validate(updateEmployeeSchema), employeeController.update);
employeeRouter.delete('/:id', isHR, employeeController.deactivate);
