import { Router } from 'express';
import { attendanceController } from './attendance.controller';
import { authenticate, isHR, isManager } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validate.middleware';
import { checkInSchema, listAttendanceSchema, manualAttendanceSchema } from './attendance.schema';

export const attendanceRouter = Router();

attendanceRouter.use(authenticate);

// Self
attendanceRouter.post('/check-in', validate(checkInSchema), attendanceController.checkIn);
attendanceRouter.post('/check-out', attendanceController.checkOut);
attendanceRouter.get('/today', attendanceController.today);

// List (self or managed)
attendanceRouter.get('/', validate(listAttendanceSchema, 'query'), attendanceController.list);

// Manager+
attendanceRouter.get('/summary/:employeeId', isManager, attendanceController.monthlySummary);
attendanceRouter.post('/manual', isHR, validate(manualAttendanceSchema), attendanceController.manualEntry);
