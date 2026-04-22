import { Router } from 'express';
import { leaveController } from './leave.controller';
import { authenticate, isManager, isHR } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validate.middleware';
import { createLeaveSchema, approveLeaveSchema, listLeaveSchema } from './leave.schema';

export const leaveRouter = Router();

leaveRouter.use(authenticate);

leaveRouter.post('/', validate(createLeaveSchema), leaveController.create);
leaveRouter.get('/', validate(listLeaveSchema, 'query'), leaveController.list);
leaveRouter.get('/balance', leaveController.balance);
leaveRouter.get('/balance/:employeeId', isManager, leaveController.balance);
leaveRouter.patch('/:id/approve', isManager, validate(approveLeaveSchema), leaveController.approve);
leaveRouter.delete('/:id', leaveController.cancel);
