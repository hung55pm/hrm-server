import { env } from '../config/env';

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'HRM Server API',
    description: `
## Human Resource Management System

Hệ thống quản lý nhân sự gồm các module:
- **Auth** — Đăng nhập, refresh token, đổi mật khẩu
- **Employee** — Quản lý nhân viên, phòng ban, chức vụ
- **Attendance** — Chấm công, check-in/out, báo cáo
- **Leave** — Xin nghỉ phép, phê duyệt, quản lý số ngày
- **Payroll** — Tính lương, phụ cấp, thuế TNCN, BHXH
- **Notification** — Thông báo in-app, email, real-time

### Authentication
Sử dụng **Bearer JWT**. Lấy token từ \`POST /auth/login\`, sau đó đính kèm vào header:
\`\`\`
Authorization: Bearer <access_token>
\`\`\`
    `,
    version: '1.0.0',
    contact: {
      name: 'HRM Team',
      email: 'admin@hrm.com',
    },
  },
  servers: [
    {
      url: `http://localhost:${env.PORT}${env.API_PREFIX}`,
      description: 'Development server',
    },
    {
      url: `https://api.hrm.com${env.API_PREFIX}`,
      description: 'Production server',
    },
  ],
  tags: [
    { name: 'Auth', description: 'Xác thực & phân quyền' },
    { name: 'Employee', description: 'Quản lý nhân viên' },
    { name: 'Attendance', description: 'Chấm công' },
    { name: 'Leave', description: 'Nghỉ phép' },
    { name: 'Payroll', description: 'Lương & thu nhập' },
    { name: 'Notification', description: 'Thông báo' },
    { name: 'Department', description: 'Phòng ban' },
    { name: 'Position', description: 'Chức vụ' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT access token. Lấy từ POST /auth/login',
      },
    },
    schemas: {
      // ── Common ──────────────────────────────────────
      ApiSuccess: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Success' },
          data: { type: 'object' },
        },
      },
      ApiError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Error message' },
        },
      },
      ValidationError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Validation failed' },
          errors: {
            type: 'object',
            additionalProperties: { type: 'array', items: { type: 'string' } },
            example: { email: ['Invalid email'], password: ['Required'] },
          },
        },
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 20 },
          total: { type: 'integer', example: 100 },
          totalPages: { type: 'integer', example: 5 },
        },
      },

      // ── Auth ────────────────────────────────────────
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@hrm.com' },
          password: { type: 'string', minLength: 6, example: 'Admin@123456' },
        },
      },
      LoginResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Login successful' },
          data: {
            type: 'object',
            properties: {
              accessToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
              refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
              employee: { $ref: '#/components/schemas/EmployeeSummary' },
            },
          },
        },
      },
      RefreshTokenRequest: {
        type: 'object',
        required: ['refreshToken'],
        properties: {
          refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
        },
      },
      ChangePasswordRequest: {
        type: 'object',
        required: ['currentPassword', 'newPassword', 'confirmPassword'],
        properties: {
          currentPassword: { type: 'string', example: 'OldPass@123' },
          newPassword: { type: 'string', minLength: 8, example: 'NewPass@123' },
          confirmPassword: { type: 'string', example: 'NewPass@123' },
        },
      },

      // ── Employee ─────────────────────────────────────
      EmployeeSummary: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'clx1abc123' },
          email: { type: 'string', example: 'employee@hrm.com' },
          firstName: { type: 'string', example: 'Tran' },
          lastName: { type: 'string', example: 'Van Nam' },
          role: { type: 'string', enum: ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'] },
          avatarUrl: { type: 'string', nullable: true },
        },
      },
      Employee: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'clx1abc123' },
          employeeCode: { type: 'string', example: 'EMP-001' },
          email: { type: 'string', format: 'email' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          phone: { type: 'string', nullable: true },
          avatarUrl: { type: 'string', nullable: true },
          gender: { type: 'string', enum: ['MALE', 'FEMALE', 'OTHER'], nullable: true },
          dateOfBirth: { type: 'string', format: 'date-time', nullable: true },
          address: { type: 'string', nullable: true },
          nationalId: { type: 'string', nullable: true },
          joinDate: { type: 'string', format: 'date-time' },
          status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED'] },
          role: { type: 'string', enum: ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'] },
          departmentId: { type: 'string', nullable: true },
          positionId: { type: 'string', nullable: true },
          managerId: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateEmployeeRequest: {
        type: 'object',
        required: ['email', 'firstName', 'lastName'],
        properties: {
          email: { type: 'string', format: 'email', example: 'newstaff@hrm.com' },
          firstName: { type: 'string', example: 'Nguyen' },
          lastName: { type: 'string', example: 'Van A' },
          phone: { type: 'string', example: '0901234567' },
          gender: { type: 'string', enum: ['MALE', 'FEMALE', 'OTHER'] },
          dateOfBirth: { type: 'string', format: 'date-time' },
          address: { type: 'string' },
          nationalId: { type: 'string' },
          joinDate: { type: 'string', format: 'date-time' },
          departmentId: { type: 'string' },
          positionId: { type: 'string' },
          managerId: { type: 'string' },
          role: { type: 'string', enum: ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'], default: 'EMPLOYEE' },
        },
      },

      // ── Attendance ───────────────────────────────────
      Attendance: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          employeeId: { type: 'string' },
          date: { type: 'string', format: 'date', example: '2024-03-15' },
          checkIn: { type: 'string', format: 'date-time', nullable: true },
          checkOut: { type: 'string', format: 'date-time', nullable: true },
          workHours: { type: 'number', example: 8.5, nullable: true },
          status: { type: 'string', enum: ['PRESENT', 'ABSENT', 'LATE', 'EARLY_LEAVE', 'HALF_DAY', 'REMOTE'] },
          isRemote: { type: 'boolean' },
          note: { type: 'string', nullable: true },
          location: { type: 'string', nullable: true },
        },
      },
      CheckInRequest: {
        type: 'object',
        properties: {
          location: { type: 'string', example: 'Office - Hanoi' },
          isRemote: { type: 'boolean', default: false },
          note: { type: 'string' },
        },
      },
      ManualAttendanceRequest: {
        type: 'object',
        required: ['employeeId', 'date', 'status'],
        properties: {
          employeeId: { type: 'string' },
          date: { type: 'string', format: 'date', example: '2024-03-15' },
          checkIn: { type: 'string', format: 'date-time' },
          checkOut: { type: 'string', format: 'date-time' },
          status: { type: 'string', enum: ['PRESENT', 'ABSENT', 'LATE', 'EARLY_LEAVE', 'HALF_DAY', 'REMOTE'] },
          note: { type: 'string' },
        },
      },

      // ── Leave ────────────────────────────────────────
      LeaveRequest: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          employeeId: { type: 'string' },
          leaveTypeId: { type: 'string' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
          totalDays: { type: 'number', example: 2 },
          reason: { type: 'string' },
          status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'] },
          approverId: { type: 'string', nullable: true },
          approvedAt: { type: 'string', format: 'date-time', nullable: true },
          rejectReason: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateLeaveRequest: {
        type: 'object',
        required: ['leaveTypeId', 'startDate', 'endDate', 'reason'],
        properties: {
          leaveTypeId: { type: 'string', example: 'clx1abc123' },
          startDate: { type: 'string', format: 'date', example: '2024-04-01' },
          endDate: { type: 'string', format: 'date', example: '2024-04-02' },
          reason: { type: 'string', minLength: 10, example: 'Đám cưới anh trai' },
        },
      },
      ApproveLeaveRequest: {
        type: 'object',
        required: ['action'],
        properties: {
          action: { type: 'string', enum: ['APPROVED', 'REJECTED'] },
          rejectReason: { type: 'string', example: 'Dự án gấp, vui lòng đổi ngày khác' },
        },
      },
      LeaveBalance: {
        type: 'object',
        properties: {
          leaveTypeId: { type: 'string' },
          year: { type: 'integer', example: 2024 },
          totalDays: { type: 'integer', example: 12 },
          usedDays: { type: 'number', example: 3 },
          pendingDays: { type: 'number', example: 2 },
          remainingDays: { type: 'number', example: 7 },
        },
      },

      // ── Payroll ──────────────────────────────────────
      Payroll: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          employeeId: { type: 'string' },
          month: { type: 'integer', example: 3 },
          year: { type: 'integer', example: 2024 },
          baseSalary: { type: 'number', example: 25000000 },
          workingDays: { type: 'integer', example: 22 },
          actualDays: { type: 'number', example: 21.5 },
          overtimeHours: { type: 'number', example: 4 },
          overtimePay: { type: 'number', example: 568182 },
          bonus: { type: 'number', example: 0 },
          allowances: { type: 'number', example: 500000 },
          deductions: { type: 'number', example: 0 },
          insuranceEmployee: { type: 'number', example: 2625000 },
          insuranceEmployer: { type: 'number', example: 5500000 },
          personalIncomeTax: { type: 'number', example: 1150000 },
          grossSalary: { type: 'number', example: 24568182 },
          netSalary: { type: 'number', example: 20793182 },
          status: { type: 'string', enum: ['DRAFT', 'PROCESSING', 'APPROVED', 'PAID', 'CANCELLED'] },
          paidAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      GeneratePayrollRequest: {
        type: 'object',
        required: ['month', 'year'],
        properties: {
          month: { type: 'integer', minimum: 1, maximum: 12, example: 3 },
          year: { type: 'integer', minimum: 2020, example: 2024 },
        },
      },

      // ── Notification ─────────────────────────────────
      Notification: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          type: {
            type: 'string',
            enum: ['LEAVE_REQUEST', 'LEAVE_APPROVED', 'LEAVE_REJECTED', 'PAYROLL_READY', 'ATTENDANCE_ALERT', 'SYSTEM', 'ANNOUNCEMENT'],
          },
          title: { type: 'string', example: 'Leave Request Approved' },
          body: { type: 'string', example: 'Your annual leave from Apr 1-2 has been approved.' },
          isRead: { type: 'boolean', example: false },
          readAt: { type: 'string', format: 'date-time', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      BroadcastRequest: {
        type: 'object',
        required: ['type', 'title', 'body'],
        properties: {
          departmentId: { type: 'string', description: 'Bỏ trống để gửi toàn công ty' },
          type: { type: 'string', enum: ['SYSTEM', 'ANNOUNCEMENT'] },
          title: { type: 'string', example: 'Thông báo nghỉ lễ 30/4' },
          body: { type: 'string', example: 'Công ty nghỉ lễ từ 27/4 đến 01/5. Chúc mọi người kỳ nghỉ vui vẻ!' },
        },
      },

      // ── Department ───────────────────────────────────
      Department: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'clx1abc123' },
          name: { type: 'string', example: 'Engineering' },
          code: { type: 'string', example: 'ENG' },
          description: { type: 'string', nullable: true },
          managerId: { type: 'string', nullable: true },
          manager: {
            nullable: true,
            type: 'object',
            properties: {
              id: { type: 'string' },
              firstName: { type: 'string' },
              lastName: { type: 'string' },
              avatarUrl: { type: 'string', nullable: true },
            },
          },
          employeeCount: { type: 'integer', example: 12, description: 'Có khi includeStats=true' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      DepartmentDetail: {
        allOf: [
          { $ref: '#/components/schemas/Department' },
          {
            type: 'object',
            properties: {
              employees: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    firstName: { type: 'string' },
                    lastName: { type: 'string' },
                    employeeCode: { type: 'string' },
                    avatarUrl: { type: 'string', nullable: true },
                    position: {
                      type: 'object',
                      nullable: true,
                      properties: { id: { type: 'string' }, name: { type: 'string' } },
                    },
                  },
                },
              },
            },
          },
        ],
      },
      CreateDepartmentRequest: {
        type: 'object',
        required: ['name', 'code'],
        properties: {
          name: { type: 'string', example: 'Marketing' },
          code: { type: 'string', example: 'MKT', description: 'Tự động chuyển UPPERCASE' },
          description: { type: 'string', example: 'Marketing & Brand team' },
          managerId: { type: 'string', description: 'ID nhân viên làm trưởng phòng' },
        },
      },

      // ── Position ─────────────────────────────────────
      Position: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'clx1xyz789' },
          name: { type: 'string', example: 'Senior Developer' },
          code: { type: 'string', example: 'SEN-DEV' },
          description: { type: 'string', nullable: true },
          baseSalary: { type: 'number', example: 25000000, description: 'Lương cơ bản (VNĐ)' },
          employeeCount: { type: 'integer', example: 8, description: 'Có khi includeStats=true' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      PositionDetail: {
        allOf: [
          { $ref: '#/components/schemas/Position' },
          {
            type: 'object',
            properties: {
              employees: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    firstName: { type: 'string' },
                    lastName: { type: 'string' },
                    employeeCode: { type: 'string' },
                    avatarUrl: { type: 'string', nullable: true },
                    department: {
                      type: 'object',
                      nullable: true,
                      properties: { id: { type: 'string' }, name: { type: 'string' } },
                    },
                  },
                },
              },
            },
          },
        ],
      },
      CreatePositionRequest: {
        type: 'object',
        required: ['name', 'code'],
        properties: {
          name: { type: 'string', example: 'Junior Developer' },
          code: { type: 'string', example: 'JUN-DEV', description: 'Tự động chuyển UPPERCASE' },
          description: { type: 'string' },
          baseSalary: { type: 'number', example: 12000000, description: 'Lương cơ bản (VNĐ)' },
        },
      },
    },

    responses: {
      Unauthorized: {
        description: 'Chưa đăng nhập hoặc token hết hạn',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
      Forbidden: {
        description: 'Không có quyền truy cập',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
      NotFound: {
        description: 'Không tìm thấy',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
      ValidationError: {
        description: 'Dữ liệu không hợp lệ',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ValidationError' } } },
      },
    },

    parameters: {
      PageParam: { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
      LimitParam: { in: 'query', name: 'limit', schema: { type: 'integer', default: 20, maximum: 100 } },
    },
  },

  security: [{ bearerAuth: [] }],

  paths: {
    // ═══════════════════════════════════════════════
    // AUTH
    // ═══════════════════════════════════════════════
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Đăng nhập',
        description: 'Trả về accessToken (15 phút) và refreshToken (7 ngày)',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
        },
        responses: {
          200: {
            description: 'Đăng nhập thành công',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } } },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
          422: { $ref: '#/components/responses/ValidationError' },
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Làm mới access token',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RefreshTokenRequest' } } },
        },
        responses: {
          200: {
            description: 'Token mới',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/ApiSuccess' },
                    {
                      properties: {
                        data: {
                          type: 'object',
                          properties: {
                            accessToken: { type: 'string' },
                            refreshToken: { type: 'string' },
                          },
                        },
                      },
                    },
                  ],
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Đăng xuất',
        responses: {
          200: { description: 'Đăng xuất thành công' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/auth/change-password': {
      patch: {
        tags: ['Auth'],
        summary: 'Đổi mật khẩu',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ChangePasswordRequest' } } },
        },
        responses: {
          200: { description: 'Đổi mật khẩu thành công' },
          401: { $ref: '#/components/responses/Unauthorized' },
          422: { $ref: '#/components/responses/ValidationError' },
        },
      },
    },

    // ═══════════════════════════════════════════════
    // EMPLOYEE
    // ═══════════════════════════════════════════════
    '/employees': {
      get: {
        tags: ['Employee'],
        summary: 'Danh sách nhân viên',
        description: 'Yêu cầu role HR hoặc ADMIN',
        parameters: [
          { $ref: '#/components/parameters/PageParam' },
          { $ref: '#/components/parameters/LimitParam' },
          { in: 'query', name: 'search', schema: { type: 'string' }, description: 'Tìm theo tên, email, mã NV' },
          { in: 'query', name: 'departmentId', schema: { type: 'string' } },
          { in: 'query', name: 'status', schema: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED'] } },
          { in: 'query', name: 'role', schema: { type: 'string', enum: ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'] } },
        ],
        responses: {
          200: {
            description: 'Danh sách nhân viên với phân trang',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: { type: 'array', items: { $ref: '#/components/schemas/Employee' } },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
      post: {
        tags: ['Employee'],
        summary: 'Tạo nhân viên mới',
        description: 'Yêu cầu role HR hoặc ADMIN. Hệ thống tự sinh employeeCode và mật khẩu tạm thời gửi qua email.',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateEmployeeRequest' } } },
        },
        responses: {
          201: {
            description: 'Tạo thành công',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiSuccess' } } },
          },
          409: { description: 'Email đã tồn tại' },
          422: { $ref: '#/components/responses/ValidationError' },
        },
      },
    },
    '/employees/me': {
      get: {
        tags: ['Employee'],
        summary: 'Lấy profile của tôi',
        responses: {
          200: { description: 'Profile hiện tại', content: { 'application/json': { schema: { $ref: '#/components/schemas/Employee' } } } },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      patch: {
        tags: ['Employee'],
        summary: 'Cập nhật profile của tôi',
        description: 'Nhân viên chỉ có thể cập nhật phone, address, avatar. Không thể tự đổi role.',
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  phone: { type: 'string' },
                  address: { type: 'string' },
                  avatarUrl: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Cập nhật thành công' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/employees/{id}': {
      get: {
        tags: ['Employee'],
        summary: 'Lấy thông tin nhân viên',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Thông tin nhân viên', content: { 'application/json': { schema: { $ref: '#/components/schemas/Employee' } } } },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      patch: {
        tags: ['Employee'],
        summary: 'Cập nhật nhân viên (HR+)',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  firstName: { type: 'string' },
                  lastName: { type: 'string' },
                  phone: { type: 'string' },
                  status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED'] },
                  departmentId: { type: 'string' },
                  positionId: { type: 'string' },
                  managerId: { type: 'string' },
                  role: { type: 'string', enum: ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'] },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Cập nhật thành công' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        tags: ['Employee'],
        summary: 'Vô hiệu hoá nhân viên (ADMIN only)',
        description: 'Soft delete — chuyển status sang TERMINATED, không xoá dữ liệu',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Vô hiệu hoá thành công' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },

    // ═══════════════════════════════════════════════
    // ATTENDANCE
    // ═══════════════════════════════════════════════
    '/attendance/check-in': {
      post: {
        tags: ['Attendance'],
        summary: 'Check-in đầu ngày',
        description: 'Chỉ được check-in một lần mỗi ngày. Tự động ghi nhận IP và thời gian.',
        requestBody: {
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CheckInRequest' } } },
        },
        responses: {
          201: { description: 'Check-in thành công', content: { 'application/json': { schema: { $ref: '#/components/schemas/Attendance' } } } },
          409: { description: 'Đã check-in hôm nay rồi' },
        },
      },
    },
    '/attendance/check-out': {
      post: {
        tags: ['Attendance'],
        summary: 'Check-out cuối ngày',
        description: 'Tự động tính số giờ làm việc',
        requestBody: {
          content: {
            'application/json': {
              schema: { type: 'object', properties: { note: { type: 'string' } } },
            },
          },
        },
        responses: {
          200: { description: 'Check-out thành công', content: { 'application/json': { schema: { $ref: '#/components/schemas/Attendance' } } } },
          400: { description: 'Chưa check-in hoặc đã check-out rồi' },
        },
      },
    },
    '/attendance/my': {
      get: {
        tags: ['Attendance'],
        summary: 'Lịch sử chấm công của tôi',
        parameters: [
          { $ref: '#/components/parameters/PageParam' },
          { $ref: '#/components/parameters/LimitParam' },
          { in: 'query', name: 'from', schema: { type: 'string', format: 'date' }, example: '2024-03-01' },
          { in: 'query', name: 'to', schema: { type: 'string', format: 'date' }, example: '2024-03-31' },
        ],
        responses: {
          200: { description: 'Lịch sử chấm công', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Attendance' } } } } },
        },
      },
    },
    '/attendance': {
      get: {
        tags: ['Attendance'],
        summary: 'Danh sách chấm công (HR+)',
        parameters: [
          { $ref: '#/components/parameters/PageParam' },
          { $ref: '#/components/parameters/LimitParam' },
          { in: 'query', name: 'employeeId', schema: { type: 'string' } },
          { in: 'query', name: 'from', schema: { type: 'string', format: 'date' } },
          { in: 'query', name: 'to', schema: { type: 'string', format: 'date' } },
          { in: 'query', name: 'status', schema: { type: 'string', enum: ['PRESENT', 'ABSENT', 'LATE', 'EARLY_LEAVE', 'HALF_DAY', 'REMOTE'] } },
        ],
        responses: {
          200: { description: 'Danh sách chấm công' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
      post: {
        tags: ['Attendance'],
        summary: 'Nhập công thủ công (HR+)',
        description: 'HR nhập hoặc sửa công cho nhân viên',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ManualAttendanceRequest' } } },
        },
        responses: {
          201: { description: 'Nhập thành công' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/attendance/summary': {
      get: {
        tags: ['Attendance'],
        summary: 'Báo cáo tổng hợp công (Manager+)',
        parameters: [
          { in: 'query', name: 'month', schema: { type: 'integer' }, required: true, example: 3 },
          { in: 'query', name: 'year', schema: { type: 'integer' }, required: true, example: 2024 },
          { in: 'query', name: 'departmentId', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'Báo cáo tổng hợp',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      employeeId: { type: 'string' },
                      employeeName: { type: 'string' },
                      totalDays: { type: 'integer' },
                      presentDays: { type: 'integer' },
                      absentDays: { type: 'integer' },
                      lateDays: { type: 'integer' },
                      totalHours: { type: 'number' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },

    // ═══════════════════════════════════════════════
    // LEAVE
    // ═══════════════════════════════════════════════
    '/leave': {
      post: {
        tags: ['Leave'],
        summary: 'Gửi đơn xin nghỉ phép',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateLeaveRequest' } } },
        },
        responses: {
          201: {
            description: 'Gửi đơn thành công — chờ phê duyệt',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/LeaveRequest' } } },
          },
          400: { description: 'Không đủ số ngày phép' },
          422: { $ref: '#/components/responses/ValidationError' },
        },
      },
      get: {
        tags: ['Leave'],
        summary: 'Danh sách đơn nghỉ phép (Manager+)',
        parameters: [
          { $ref: '#/components/parameters/PageParam' },
          { $ref: '#/components/parameters/LimitParam' },
          { in: 'query', name: 'employeeId', schema: { type: 'string' } },
          { in: 'query', name: 'status', schema: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'] } },
          { in: 'query', name: 'year', schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Danh sách đơn nghỉ' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/leave/my': {
      get: {
        tags: ['Leave'],
        summary: 'Đơn nghỉ phép của tôi',
        parameters: [
          { $ref: '#/components/parameters/PageParam' },
          { in: 'query', name: 'status', schema: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'] } },
        ],
        responses: {
          200: { description: 'Lịch sử đơn nghỉ' },
        },
      },
    },
    '/leave/balances': {
      get: {
        tags: ['Leave'],
        summary: 'Số ngày phép còn lại của tôi',
        parameters: [{ in: 'query', name: 'year', schema: { type: 'integer' }, example: 2024 }],
        responses: {
          200: {
            description: 'Số dư phép theo từng loại',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/LeaveBalance' } },
              },
            },
          },
        },
      },
    },
    '/leave/{id}/approve': {
      patch: {
        tags: ['Leave'],
        summary: 'Phê duyệt / Từ chối đơn (Manager+)',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ApproveLeaveRequest' } } },
        },
        responses: {
          200: { description: 'Phê duyệt thành công' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/leave/{id}': {
      delete: {
        tags: ['Leave'],
        summary: 'Huỷ đơn nghỉ (chỉ khi PENDING)',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Đã huỷ đơn' },
          400: { description: 'Chỉ huỷ được đơn đang PENDING' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },

    // ═══════════════════════════════════════════════
    // PAYROLL
    // ═══════════════════════════════════════════════
    '/payroll/generate': {
      post: {
        tags: ['Payroll'],
        summary: 'Tạo bảng lương tháng (HR+)',
        description: `
Tự động tính cho tất cả nhân viên ACTIVE:
- Lương cơ bản theo số ngày thực làm
- BHXH/BHYT/BHTN (nhân viên + doanh nghiệp)
- Thuế TNCN theo biểu luỹ tiến (7 bậc)
- Phụ cấp & khấu trừ từ payroll items
        `,
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/GeneratePayrollRequest' } } },
        },
        responses: {
          201: { description: 'Bảng lương đã được tạo ở trạng thái DRAFT' },
          403: { $ref: '#/components/responses/Forbidden' },
          409: { description: 'Bảng lương tháng này đã tồn tại' },
        },
      },
    },
    '/payroll': {
      get: {
        tags: ['Payroll'],
        summary: 'Danh sách bảng lương (HR+)',
        parameters: [
          { $ref: '#/components/parameters/PageParam' },
          { $ref: '#/components/parameters/LimitParam' },
          { in: 'query', name: 'month', schema: { type: 'integer', minimum: 1, maximum: 12 } },
          { in: 'query', name: 'year', schema: { type: 'integer' } },
          { in: 'query', name: 'status', schema: { type: 'string', enum: ['DRAFT', 'PROCESSING', 'APPROVED', 'PAID', 'CANCELLED'] } },
        ],
        responses: {
          200: { description: 'Danh sách bảng lương', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Payroll' } } } } },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/payroll/my': {
      get: {
        tags: ['Payroll'],
        summary: 'Phiếu lương của tôi',
        parameters: [
          { $ref: '#/components/parameters/PageParam' },
          { $ref: '#/components/parameters/LimitParam' },
        ],
        responses: {
          200: { description: 'Lịch sử phiếu lương' },
        },
      },
    },
    '/payroll/{id}': {
      get: {
        tags: ['Payroll'],
        summary: 'Chi tiết phiếu lương',
        description: 'Nhân viên chỉ xem được phiếu lương của mình',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Chi tiết phiếu lương', content: { 'application/json': { schema: { $ref: '#/components/schemas/Payroll' } } } },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/payroll/{id}/approve': {
      patch: {
        tags: ['Payroll'],
        summary: 'Phê duyệt bảng lương (HR+)',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Phê duyệt thành công — chuyển sang APPROVED' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/payroll/{id}/paid': {
      patch: {
        tags: ['Payroll'],
        summary: 'Xác nhận đã trả lương (HR+)',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Đã đánh dấu PAID — gửi email thông báo cho nhân viên' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },

    // ═══════════════════════════════════════════════
    // NOTIFICATION
    // ═══════════════════════════════════════════════
    '/notifications': {
      get: {
        tags: ['Notification'],
        summary: 'Thông báo của tôi',
        parameters: [
          { $ref: '#/components/parameters/PageParam' },
          { $ref: '#/components/parameters/LimitParam' },
          { in: 'query', name: 'unread', schema: { type: 'boolean' }, description: 'Chỉ lấy chưa đọc' },
        ],
        responses: {
          200: {
            description: 'Danh sách thông báo',
            content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Notification' } } } },
          },
        },
      },
    },
    '/notifications/unread-count': {
      get: {
        tags: ['Notification'],
        summary: 'Số thông báo chưa đọc',
        responses: {
          200: {
            description: 'Số lượng',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { count: { type: 'integer', example: 5 } },
                },
              },
            },
          },
        },
      },
    },
    '/notifications/mark-read': {
      patch: {
        tags: ['Notification'],
        summary: 'Đánh dấu đã đọc (một số)',
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { ids: { type: 'array', items: { type: 'string' } } },
              },
            },
          },
        },
        responses: { 200: { description: 'Đã đánh dấu' } },
      },
    },
    '/notifications/mark-all-read': {
      patch: {
        tags: ['Notification'],
        summary: 'Đánh dấu tất cả đã đọc',
        responses: { 200: { description: 'Đã đánh dấu tất cả' } },
      },
    },
    '/notifications/broadcast': {
      post: {
        tags: ['Notification'],
        summary: 'Gửi thông báo hàng loạt (HR+)',
        description: 'Gửi đến toàn bộ công ty hoặc một phòng ban. Thông báo in-app tức thì qua Socket.IO.',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/BroadcastRequest' } } },
        },
        responses: {
          200: {
            description: 'Đã gửi',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { sent: { type: 'integer', description: 'Số người nhận', example: 42 } },
                },
              },
            },
          },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },

    // ═══════════════════════════════════════════════
    // DEPARTMENT
    // ═══════════════════════════════════════════════
    '/departments': {
      get: {
        tags: ['Department'],
        summary: 'Danh sách phòng ban',
        description: 'Tất cả nhân viên đã đăng nhập đều có thể xem danh sách phòng ban.',
        parameters: [
          {
            in: 'query', name: 'search', schema: { type: 'string' },
            description: 'Tìm theo tên hoặc mã phòng ban',
          },
          {
            in: 'query', name: 'includeStats', schema: { type: 'boolean', default: false },
            description: 'Trả về số lượng nhân viên đang active trong mỗi phòng ban',
          },
        ],
        responses: {
          200: {
            description: 'Danh sách phòng ban',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Departments fetched' },
                    data: { type: 'array', items: { $ref: '#/components/schemas/Department' } },
                  },
                },
                examples: {
                  withoutStats: {
                    summary: 'Không kèm thống kê',
                    value: {
                      success: true,
                      message: 'Departments fetched',
                      data: [
                        { id: 'clx1', name: 'Engineering', code: 'ENG', managerId: null, manager: null, createdAt: '2024-01-01T00:00:00Z' },
                        { id: 'clx2', name: 'Human Resources', code: 'HR', managerId: 'clx99', manager: { id: 'clx99', firstName: 'Lan', lastName: 'Nguyen', avatarUrl: null }, createdAt: '2024-01-01T00:00:00Z' },
                      ],
                    },
                  },
                  withStats: {
                    summary: 'Kèm số nhân viên (includeStats=true)',
                    value: {
                      success: true,
                      message: 'Departments fetched',
                      data: [
                        { id: 'clx1', name: 'Engineering', code: 'ENG', employeeCount: 15, manager: null },
                        { id: 'clx2', name: 'Human Resources', code: 'HR', employeeCount: 4, manager: { id: 'clx99', firstName: 'Lan', lastName: 'Nguyen', avatarUrl: null } },
                      ],
                    },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      post: {
        tags: ['Department'],
        summary: 'Tạo phòng ban mới (HR+)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateDepartmentRequest' } } },
        },
        responses: {
          201: {
            description: 'Tạo thành công',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Department' } } },
          },
          409: { description: 'Tên hoặc mã phòng ban đã tồn tại' },
          422: { $ref: '#/components/responses/ValidationError' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/departments/{id}': {
      get: {
        tags: ['Department'],
        summary: 'Chi tiết phòng ban (kèm danh sách nhân viên)',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          200: {
            description: 'Chi tiết phòng ban và danh sách nhân viên đang active',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DepartmentDetail' } } },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      patch: {
        tags: ['Department'],
        summary: 'Cập nhật phòng ban (HR+)',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'Product Engineering' },
                  code: { type: 'string', example: 'PROD-ENG' },
                  description: { type: 'string' },
                  managerId: { type: 'string', description: 'ID nhân viên làm trưởng phòng. null để bỏ trống.' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Cập nhật thành công', content: { 'application/json': { schema: { $ref: '#/components/schemas/Department' } } } },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { description: 'Tên hoặc mã đã được dùng bởi phòng ban khác' },
        },
      },
      delete: {
        tags: ['Department'],
        summary: 'Xoá phòng ban (HR+)',
        description: '⚠️ Chỉ xoá được khi phòng ban không còn nhân viên active. Hãy reassign nhân viên trước.',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Xoá thành công' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { description: 'Phòng ban vẫn còn nhân viên active' },
        },
      },
    },

    // ═══════════════════════════════════════════════
    // POSITION
    // ═══════════════════════════════════════════════
    '/positions': {
      get: {
        tags: ['Position'],
        summary: 'Danh sách chức vụ',
        description: 'Tất cả nhân viên đã đăng nhập đều có thể xem.',
        parameters: [
          {
            in: 'query', name: 'search', schema: { type: 'string' },
            description: 'Tìm theo tên hoặc mã chức vụ',
          },
          {
            in: 'query', name: 'includeStats', schema: { type: 'boolean', default: false },
            description: 'Trả về số lượng nhân viên đang active ở mỗi chức vụ',
          },
        ],
        responses: {
          200: {
            description: 'Danh sách chức vụ',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: { type: 'array', items: { $ref: '#/components/schemas/Position' } },
                  },
                },
                examples: {
                  basic: {
                    summary: 'Danh sách cơ bản',
                    value: {
                      success: true,
                      data: [
                        { id: 'p1', name: 'Junior Developer', code: 'JUN-DEV', baseSalary: 12000000 },
                        { id: 'p2', name: 'Senior Developer', code: 'SEN-DEV', baseSalary: 25000000 },
                        { id: 'p3', name: 'HR Manager', code: 'HR-MGR', baseSalary: 20000000 },
                      ],
                    },
                  },
                  withStats: {
                    summary: 'Kèm số nhân viên (includeStats=true)',
                    value: {
                      success: true,
                      data: [
                        { id: 'p1', name: 'Junior Developer', code: 'JUN-DEV', baseSalary: 12000000, employeeCount: 8 },
                        { id: 'p2', name: 'Senior Developer', code: 'SEN-DEV', baseSalary: 25000000, employeeCount: 5 },
                      ],
                    },
                  },
                },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      post: {
        tags: ['Position'],
        summary: 'Tạo chức vụ mới (HR+)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreatePositionRequest' } } },
        },
        responses: {
          201: {
            description: 'Tạo thành công',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Position' } } },
          },
          409: { description: 'Tên hoặc mã chức vụ đã tồn tại' },
          422: { $ref: '#/components/responses/ValidationError' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/positions/{id}': {
      get: {
        tags: ['Position'],
        summary: 'Chi tiết chức vụ (kèm danh sách nhân viên)',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          200: {
            description: 'Chi tiết chức vụ và danh sách nhân viên đang giữ chức vụ này',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/PositionDetail' } } },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      patch: {
        tags: ['Position'],
        summary: 'Cập nhật chức vụ (HR+)',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  code: { type: 'string' },
                  description: { type: 'string' },
                  baseSalary: { type: 'number', description: 'Cập nhật lương cơ bản (VNĐ)' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Cập nhật thành công', content: { 'application/json': { schema: { $ref: '#/components/schemas/Position' } } } },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { description: 'Tên hoặc mã đã được dùng bởi chức vụ khác' },
        },
      },
      delete: {
        tags: ['Position'],
        summary: 'Xoá chức vụ (HR+)',
        description: '⚠️ Chỉ xoá được khi không còn nhân viên active giữ chức vụ này.',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Xoá thành công' },
          403: { $ref: '#/components/responses/Forbidden' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { description: 'Chức vụ vẫn còn nhân viên active' },
        },
      },
    },
  },
};
