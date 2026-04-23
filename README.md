# HRM Server

Node.js + TypeScript HRM system — Attendance, Leave, Payroll, Notification.

## Stack

| Layer | Tech |
|---|---|
| Runtime | Node.js 20 + TypeScript |
| Framework | Express.js |
| ORM | Prisma + PostgreSQL |
| Cache/Queue | Redis + BullMQ |
| Auth | JWT (access + refresh) + RBAC |
| Validation | Zod |
| Real-time | Socket.IO |
| Mail | Nodemailer |
| Storage | MinIO (S3-compatible) |
| Logger | Winston |

## Quick Start

### 1. Clone & install

```bash
npm install
```

### 2. Setup environment

```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Start infrastructure (Docker)

```bash
docker compose up -d
```

### 4. Database setup

```bash
npm run db:generate     # Generate Prisma client
npm run db:migrate      # Run migrations
npm run db:seed         # Seed test data
```

### 5. Run development server

```bash
npm run dev
```

Server starts at: `http://localhost:3000`

📖 **Swagger UI:** `http://localhost:3000/docs`
📄 **OpenAPI JSON:** `http://localhost:3000/docs/json`

---

## Test Accounts (after seed)

| Role | Email | Password |
|---|---|---|
| ADMIN | admin@hrm.com | Admin@123456 |
| HR | hr@hrm.com | Hr@123456 |
| EMPLOYEE | employee@hrm.com | Emp@123456 |

---

## API Endpoints

### Auth  `POST /api/v1/auth`
| Method | Path | Description |
|---|---|---|
| POST | `/login` | Login, get tokens |
| POST | `/refresh` | Refresh access token |
| POST | `/logout` | Logout |
| PATCH | `/change-password` | Change password |

### Employees  `GET /api/v1/employees`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/` | HR+ | List all employees |
| POST | `/` | HR+ | Create employee |
| GET | `/:id` | Auth | Get employee |
| PATCH | `/:id` | HR+ | Update employee |
| DELETE | `/:id` | ADMIN | Soft delete |
| GET | `/me` | Auth | My profile |
| PATCH | `/me` | Auth | Update my profile |

### Attendance  `GET /api/v1/attendance`
| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/check-in` | Auth | Check in |
| POST | `/check-out` | Auth | Check out |
| GET | `/my` | Auth | My attendance |
| GET | `/` | HR+ | All attendance |
| GET | `/summary` | Manager+ | Summary report |

### Leave  `GET /api/v1/leave`
| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/` | Auth | Submit request |
| GET | `/my` | Auth | My requests |
| GET | `/balances` | Auth | My leave balance |
| GET | `/` | Manager+ | All requests |
| PATCH | `/:id/approve` | Manager+ | Approve |
| PATCH | `/:id/reject` | Manager+ | Reject |
| DELETE | `/:id` | Auth | Cancel (pending) |

### Payroll  `GET /api/v1/payroll`
| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/generate` | HR+ | Generate monthly payroll |
| GET | `/` | HR+ | List all payrolls |
| GET | `/my` | Auth | My payslips |
| PATCH | `/:id/approve` | HR+ | Approve payroll |
| PATCH | `/:id/paid` | HR+ | Mark as paid |

### Notifications  `GET /api/v1/notifications`
| Method | Path | Description |
|---|---|---|
| GET | `/` | My notifications |
| GET | `/unread-count` | Unread count |
| PATCH | `/mark-read` | Mark selected as read |
| PATCH | `/mark-all-read` | Mark all as read |
| POST | `/broadcast` | Broadcast (HR+) |

---

## Architecture

```
src/
├── modules/           # Feature modules (Controller → Service → Repository pattern)
│   ├── auth/          # JWT auth, refresh tokens
│   ├── employee/      # Employee CRUD, profile
│   ├── attendance/    # Check-in/out, reports
│   ├── leave/         # Request, approval workflow
│   ├── payroll/       # Monthly payroll calculation
│   └── notification/  # In-app, email, Socket.IO
│
├── shared/
│   ├── middleware/    # Auth, RBAC, validation, error handler
│   ├── services/      # Cache, Queue, Mail, Cron, Audit
│   ├── prisma/        # DB client singleton
│   └── utils/         # Logger, response helpers, errors
│
└── config/            # Env validation, Express setup
```

## Production Deployment

```bash
# Build
npm run build

# With PM2
pm2 start dist/index.js --name hrm-server -i max

# With Docker
docker build -t hrm-server .
docker run -p 3000:3000 --env-file .env hrm-server
```
