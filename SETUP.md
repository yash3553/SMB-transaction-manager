# Cash Flow Manager — Setup Guide

## Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

---

## Option A: Local Development (Recommended)

### 1. Clone & Setup Database

```bash
# Create the PostgreSQL database
psql -U postgres -c "CREATE DATABASE cashflow_db;"

# Run the schema
psql -U postgres -d cashflow_db -f database/schema.sql
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy env file and configure
cp .env.example .env
# Edit .env with your DB credentials and JWT secret

# Run seed script (creates demo data + 3 test users)
npm run seed

# Start development server
npm run dev
```
Backend runs at: http://localhost:5000
API docs (Swagger): http://localhost:5000/api/docs

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server (proxies /api to localhost:5000)
npm run dev
```
Frontend runs at: http://localhost:5173

---

## Option B: Docker Compose (One-command setup)

```bash
# From project root:
docker-compose up --build -d

# Wait ~30 seconds for DB to initialize, then seed:
docker exec cashflow_backend node seed.js
```

- Frontend: http://localhost:3000
- Backend:  http://localhost:5000
- API Docs: http://localhost:5000/api/docs

---

## Test Credentials

| Role       | Email                   | Password    |
|------------|-------------------------|-------------|
| Admin      | admin@acme.com          | Admin@1234  |
| Accountant | accountant@acme.com     | Acc@1234    |
| Viewer     | viewer@acme.com         | View@1234   |

---

## Environment Variables (backend/.env)

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=cashflow_db
DB_USER=postgres
DB_PASSWORD=yourpassword

JWT_SECRET=your_very_long_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d

BCRYPT_ROUNDS=12
CORS_ORIGIN=http://localhost:5173
RATE_LIMIT_MAX=100
LOW_CASH_THRESHOLD_DAYS=30
```

---

## API Reference (Sample Requests)

### Auth

```http
### Register
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "John Smith",
  "email": "john@mycompany.com",
  "password": "Secret@1234",
  "companyName": "My Company Ltd",
  "gstNumber": "27AABCU9603R1ZX"
}

### Login
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "admin@acme.com",
  "password": "Admin@1234"
}

### Get Profile
GET http://localhost:5000/api/auth/me
Authorization: Bearer {{token}}
```

### Transactions

```http
### List (with filters)
GET http://localhost:5000/api/transactions?type=expense&start_date=2025-01-01&end_date=2025-12-31&page=1&limit=20
Authorization: Bearer {{token}}

### Create
POST http://localhost:5000/api/transactions
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "income",
  "amount": 50000,
  "description": "Software consulting fee",
  "category_id": "{{category_uuid}}",
  "date": "2025-03-15",
  "gst_rate": 18,
  "is_recurring": false
}

### Recurring Expense
POST http://localhost:5000/api/transactions
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "expense",
  "amount": 85000,
  "description": "Office Rent",
  "date": "2025-03-01",
  "gst_rate": 18,
  "is_recurring": true,
  "recurrence_interval": "monthly"
}
```

### Invoices

```http
### Create Invoice
POST http://localhost:5000/api/invoices
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "client_name": "Acme Corp",
  "client_email": "billing@acme.com",
  "amount": 125000,
  "gst_rate": 18,
  "due_date": "2025-04-30",
  "notes": "Net 30 terms"
}

### Mark Paid
PATCH http://localhost:5000/api/invoices/{{invoice_id}}/pay
Authorization: Bearer {{token}}
```

### Reports

```http
### P&L Report
GET http://localhost:5000/api/reports/pl?start_date=2025-01-01&end_date=2025-12-31
Authorization: Bearer {{token}}

### Monthly P&L
GET http://localhost:5000/api/reports/pl/monthly?year=2025
Authorization: Bearer {{token}}

### GST Report
GET http://localhost:5000/api/reports/gst?start_date=2025-04-01&end_date=2026-03-31
Authorization: Bearer {{token}}

### Export Transactions CSV
GET http://localhost:5000/api/reports/export/transactions?start_date=2025-01-01
Authorization: Bearer {{token}}
```

### Dashboard

```http
### Overview
GET http://localhost:5000/api/dashboard/overview?year=2025
Authorization: Bearer {{token}}

### Cash Flow Forecast
GET http://localhost:5000/api/dashboard/forecast
Authorization: Bearer {{token}}

### Alerts
GET http://localhost:5000/api/dashboard/alerts
Authorization: Bearer {{token}}
```

---

## Role Permissions

| Feature              | Admin | Accountant | Viewer |
|----------------------|-------|------------|--------|
| View Dashboard       | ✅    | ✅         | ✅     |
| View Transactions    | ✅    | ✅         | ✅     |
| Create/Edit Txn      | ✅    | ✅         | ❌     |
| Delete Transactions  | ✅    | ✅         | ❌     |
| View Invoices        | ✅    | ✅         | ✅     |
| Create/Edit Invoice  | ✅    | ✅         | ❌     |
| View Reports         | ✅    | ✅         | ✅     |
| Export CSV           | ✅    | ✅         | ✅     |
| Manage Users         | ✅    | ❌         | ❌     |
| Manage Categories    | ✅    | ✅         | ❌     |

---

## Project Structure

```
Pro1/
├── backend/
│   ├── src/
│   │   ├── config/database.js       # PostgreSQL connection pool
│   │   ├── controllers/             # Request handlers
│   │   ├── middleware/              # Auth, RBAC, validation, error handler
│   │   ├── routes/                  # Express routes
│   │   ├── services/                # Business logic layer
│   │   └── app.js                   # Express app entry point
│   ├── seed.js                      # Demo data seeder
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/                     # Axios API client
│   │   ├── components/common/       # Shared UI components
│   │   ├── context/                 # Auth + Theme context
│   │   ├── hooks/                   # Custom hooks
│   │   ├── pages/                   # Route-level page components
│   │   └── utils/                   # Helpers, formatters
│   └── Dockerfile
├── database/
│   └── schema.sql                   # PostgreSQL schema + predefined categories
└── docker-compose.yml
```
