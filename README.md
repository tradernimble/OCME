# OCME Fee ERP

College fee ERP for Orissa School of Mining Engineering:

- Import SAMS-allotted students (CSV)
- Define fee heads and branch fee structures
- Collect payments via Razorpay UPI (demo mode without keys)
- Auto-split each receipt across fee heads by priority
- Dashboard + accumulated reports (by head / branch) with CSV export

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Angular 22 |
| Backend | NestJS 12 |
| ORM | TypeORM |
| DB | SQLite locally (`./data/ocme.sqlite`) or PostgreSQL |

## Prerequisites

- **Node.js ≥ 22.22.3** (Angular 22). This repo includes a portable Node 24 at `.tools/node24` if your system Node is older.
- On Windows PowerShell, prepend it when needed:

```powershell
$env:Path = "d:\Projects\Nimble Tech\ocme\.tools\node24;" + $env:Path
```

## Setup

### Backend

```bash
cd backend
npm install
npm run seed
npm run start:dev
```

API: [http://localhost:3001/api](http://localhost:3001/api)

### Frontend

```bash
cd frontend
npm install
npm start
```

App: [http://localhost:4200](http://localhost:4200)

## Demo logins

- `admin@ocme.local` / `admin123`
- `cashier@ocme.local` / `cashier123`

## Fee split example

Total ₹5,000 receipt allocates as:

| Head | Amount | Priority |
|------|--------|----------|
| Tuition Fees | ₹3,000 | 1 |
| Development Fees | ₹1,000 | 2 |
| Sports Community | ₹500 | 3 |
| Caution Deposit | ₹500 | 4 |

Partial payments fill higher-priority heads first.

## Razorpay

Set real keys in `backend/.env`:

```
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
```

Webhook: `POST /api/webhooks/razorpay` (`payment.captured`)

Without keys, **Pay via UPI** settles in demo mode so head-wise allocation still works.

## PostgreSQL (optional)

```bash
docker compose up -d
```

In `backend/.env`:

```
DATABASE_URL=postgres://ocme:ocme@localhost:5432/ocme
```

Then run `npm run seed` again from `backend/`.
