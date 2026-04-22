import { Router } from 'express';
import { payrollController } from './payroll.controller';
import { authenticate, isHR, isManager } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validate.middleware';
import { z } from 'zod';

export const payrollRouter = Router();

payrollRouter.use(authenticate);

// HR/Admin: generate payroll for a month
payrollRouter.post(
  '/generate',
  isHR,
  validate(z.object({ month: z.number().min(1).max(12), year: z.number().min(2020) })),
  payrollController.generate.bind(payrollController),
);

// HR/Admin: list payrolls
payrollRouter.get('/', isHR, payrollController.findAll.bind(payrollController));

// HR/Admin: approve payroll
payrollRouter.patch('/:id/approve', isHR, payrollController.approve.bind(payrollController));

// HR/Admin: mark as paid
payrollRouter.patch('/:id/paid', isHR, payrollController.markPaid.bind(payrollController));

// Employee: get own payslip(s)
payrollRouter.get('/my', payrollController.findMine.bind(payrollController));

// Manager: view team payroll summary
payrollRouter.get('/team', isManager, payrollController.teamSummary.bind(payrollController));

// Any authenticated: get specific payslip (ownership check inside)
payrollRouter.get('/:id', payrollController.findOne.bind(payrollController));
