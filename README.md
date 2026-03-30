# Personal Finance Tracker

A full-stack personal finance application for tracking income and expenses, setting budgets, and monitoring savings goals.

## Stack

- **Frontend**: React 18 + Vite + TypeScript + TailwindCSS + Recharts + TanStack Query
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: JWT in httpOnly cookies (access token 15m, refresh token 7d)
- **Testing**: Vitest + Supertest (API), Playwright (E2E)

## Prerequisites

- Node.js 20+
- Docker + Docker Compose (for PostgreSQL)
- npm 9+

## Development Setup

### 1. Clone and install dependencies

```bash
git clone <repo>
cd personal-finance-tracker
npm install
```

### 2. Start PostgreSQL

```bash
docker compose up postgres -d
```

### 3. Configure environment

```bash
cp apps/api/.env.example apps/api/.env
# Edit .env and set your JWT secrets
```

Required env vars in `apps/api/.env`:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | Secret for access tokens (min 32 chars) |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens (min 32 chars) |
| `PORT` | API port (default: 3001) |
| `NODE_ENV` | Environment (development / production) |

### 4. Run database migrations

```bash
cd apps/api
npx prisma migrate dev
```

### 5. Start development servers

```bash
# From repo root — start API
npm run dev:api

# In a second terminal — start web app
npm run dev:web
```

- Web app: http://localhost:3000
- API: http://localhost:3001

## Running Tests

### API integration tests (requires running PostgreSQL)

```bash
# Set TEST_DATABASE_URL in apps/api/.env or as env var
cd apps/api
npm test
```

### E2E tests (requires both servers running)

```bash
cd apps/web
npx playwright install
npm run test:e2e
```

## Docker (Full Stack)

```bash
# Copy and configure .env
cp apps/api/.env.example .env

# Start all services
docker compose up --build
```

- Web: http://localhost:3000
- API: http://localhost:3001

## Features

- **Auth**: Register, login, logout, JWT token refresh with rotation
- **Transactions**: Create/edit/delete income and expense transactions with categories
- **Budgets**: Set monthly spending limits per category with utilization tracking
- **Savings Goals**: Define savings targets with deadlines and circular progress tracking
- **Dashboard**: Monthly summary, spending breakdown chart, 6-month income vs expenses trend
