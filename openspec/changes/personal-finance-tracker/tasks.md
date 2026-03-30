## 1. Project Setup

- [x] 1.1 Initialize monorepo with `apps/api` and `apps/web` directories, root `package.json` with workspaces
- [x] 1.2 Configure TypeScript (`tsconfig.json`) for both apps with shared base config
- [x] 1.3 Add shared `packages/types` workspace for API request/response types shared between frontend and backend
- [x] 1.4 Set up ESLint + Prettier with consistent config across both apps
- [x] 1.5 Initialize git and add `.gitignore` (node_modules, .env, dist, prisma/dev.db)

## 2. Database & ORM

- [x] 2.1 Add PostgreSQL connection (local dev via Docker Compose) and configure `DATABASE_URL` in `.env`
- [x] 2.2 Initialize Prisma in `apps/api`, write schema: `User`, `RefreshToken`, `Category`, `Transaction`, `Budget`, `SavingsGoal`
- [x] 2.3 Run initial Prisma migration (`prisma migrate dev --name init`)
- [x] 2.4 Write seed script: default categories per user (Salary, Rent, Groceries, Entertainment, Transport, Healthcare, Entertainment income)
- [x] 2.5 Verify schema with `prisma studio` — confirm all relations and constraints

## 3. API Foundation

- [x] 3.1 Set up Express app with TypeScript, cors, cookie-parser, and express-validator middleware
- [x] 3.2 Add global error handler middleware (structured JSON error responses)
- [x] 3.3 Create JWT utility: `signAccessToken`, `signRefreshToken`, `verifyToken`
- [x] 3.4 Create `authMiddleware` that reads access token from httpOnly cookie and attaches `req.user`
- [x] 3.5 Write integration test setup (Vitest + supertest, isolated test database)

## 4. Auth Endpoints

- [x] 4.1 `POST /api/auth/register` — validate input, hash password (bcrypt cost 12), create user, seed default categories, issue tokens
- [x] 4.2 `POST /api/auth/login` — validate credentials, issue access + refresh tokens as httpOnly cookies
- [x] 4.3 `POST /api/auth/refresh` — verify refresh token, rotate (invalidate old, issue new), return new access token
- [x] 4.4 `POST /api/auth/logout` — clear cookies, delete refresh token from DB
- [x] 4.5 Write Vitest integration tests for all 4 auth endpoints (happy path + error cases per spec)

## 5. Categories Endpoints

- [x] 5.1 `GET /api/categories` — return active (non-archived) categories for authenticated user
- [x] 5.2 `POST /api/categories` — create custom category (name, type, color)
- [x] 5.3 `DELETE /api/categories/:id` — soft-delete (set `archivedAt`), return 404 if not owned
- [x] 5.4 Write Vitest tests for category CRUD and soft-delete behavior

## 6. Transactions Endpoints

- [x] 6.1 `POST /api/transactions` — validate and create transaction; reject zero/negative amounts
- [x] 6.2 `GET /api/transactions` — cursor-based pagination (default 25), filters: from/to dates, categoryId, type
- [x] 6.3 `PATCH /api/transactions/:id` — partial update; return 404 if not owned by requester
- [x] 6.4 `DELETE /api/transactions/:id` — hard delete; return 404 if not owned
- [x] 6.5 Write Vitest tests for all transaction endpoints including pagination and filter combinations

## 7. Budgets Endpoints

- [x] 7.1 `POST /api/budgets` — validate month format (YYYY-MM), reject income categories, enforce unique constraint
- [x] 7.2 `GET /api/budgets?month=YYYY-MM` — return budgets with computed `spentAmount`, `utilizationPercent`, `isOverBudget`
- [x] 7.3 `PATCH /api/budgets/:id` — update limitAmount; recalculate and return utilization
- [x] 7.4 `DELETE /api/budgets/:id` — delete budget; verify transactions are unaffected
- [x] 7.5 Write Vitest tests for budget CRUD and utilization computation

## 8. Savings Goals Endpoints

- [x] 8.1 `POST /api/savings-goals` — validate targetAmount > 0, create goal with currentAmount defaulting to 0
- [x] 8.2 `GET /api/savings-goals` — return all goals ordered by deadline asc (nulls last), with progressPercent
- [x] 8.3 `PATCH /api/savings-goals/:id` — update currentAmount; recompute progressPercent and isComplete
- [x] 8.4 `DELETE /api/savings-goals/:id` — permanent delete
- [x] 8.5 Write Vitest tests for goal CRUD, progress calculation, and completion flag

## 9. Dashboard Endpoints

- [x] 9.1 `GET /api/dashboard/summary?month=YYYY-MM` — SQL aggregate: totalIncome, totalExpenses, netBalance, savingsGoals array
- [x] 9.2 `GET /api/dashboard/spending-by-category?month=YYYY-MM` — grouped expense totals with budget overlap fields
- [x] 9.3 `GET /api/dashboard/trend` — last 6 months income vs. expenses, fill zero-months for gaps
- [x] 9.4 Write Vitest tests for all three dashboard endpoints including zero-data and partial-history edge cases

## 10. React Frontend — Setup

- [x] 10.1 Scaffold Vite + React + TypeScript app in `apps/web`; configure proxy to API in dev
- [x] 10.2 Add React Router v6, Recharts, TanStack Query (for data fetching), and Tailwind CSS
- [x] 10.3 Set up TanStack Query client with axios instance that auto-calls `/api/auth/refresh` on 401 responses
- [x] 10.4 Create route layout: `/login`, `/register`, `/` (dashboard), `/transactions`, `/budgets`, `/goals`

## 11. React Frontend — Auth Flow

- [x] 11.1 Build `RegisterPage` and `LoginPage` forms with validation (email format, password length)
- [x] 11.2 Implement `AuthProvider` context that stores user state and calls `/api/auth/refresh` on app load
- [x] 11.3 Add `ProtectedRoute` component that redirects unauthenticated users to `/login`
- [x] 11.4 Add logout button in nav that calls `/api/auth/logout` and clears local state

## 12. React Frontend — Transactions

- [x] 12.1 Build `TransactionsPage` with sortable, filterable list (date range, category, type filters)
- [x] 12.2 Build `TransactionForm` modal for create/edit (amount, date picker, category select, note)
- [x] 12.3 Implement infinite scroll or "Load more" using cursor-based pagination
- [x] 12.4 Add delete confirmation dialog

## 13. React Frontend — Budgets

- [x] 13.1 Build `BudgetsPage` with month picker showing all budgets for selected month
- [x] 13.2 Show each budget as a progress bar (spentAmount / limitAmount) with over-budget color highlight
- [x] 13.3 Build `BudgetForm` modal for create/edit
- [x] 13.4 Add delete confirmation

## 14. React Frontend — Savings Goals

- [x] 14.1 Build `SavingsGoalsPage` listing all goals with circular progress indicators
- [x] 14.2 Build `GoalForm` modal for create and progress updates (add deposit)
- [x] 14.3 Show deadline countdown and completed badge when goal is met

## 15. React Frontend — Dashboard

- [x] 15.1 Build `DashboardPage` with monthly summary cards (income, expenses, net balance)
- [x] 15.2 Add `SpendingByCategoryChart` (pie or donut chart using Recharts)
- [x] 15.3 Add `IncomeVsExpensesTrendChart` (line or bar chart, 6-month view)
- [x] 15.4 Add mini savings goals section on dashboard

## 16. End-to-End Tests

- [x] 16.1 Set up Playwright with a test user seeded before each test suite
- [x] 16.2 E2E: register → login → add transaction → verify on dashboard
- [x] 16.3 E2E: create budget → add transactions → verify utilization bar updates
- [x] 16.4 E2E: create savings goal → add deposit → verify progress updates
- [x] 16.5 E2E: logout → verify protected routes redirect to login

## 17. Polish & Production Readiness

- [x] 17.1 Add rate limiting middleware on auth endpoints (express-rate-limit)
- [x] 17.2 Add Helmet.js for security headers
- [x] 17.3 Environment validation on startup (check all required env vars are set)
- [x] 17.4 Add Docker Compose for full-stack local dev (api + web + postgres)
- [x] 17.5 Write a root-level README with setup instructions (prerequisites, dev commands, env vars)
