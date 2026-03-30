## Context

Greenfield Personal Finance Tracker — a full-stack TypeScript application. No existing codebase to migrate. The stack is React (frontend), Node.js + Express (backend API), PostgreSQL (database), and Prisma ORM. Auth uses JWT tokens stored in httpOnly cookies.

## Goals / Non-Goals

**Goals:**
- Simple, secure REST API with JWT authentication
- Normalized relational database schema (PostgreSQL + Prisma)
- React SPA with client-side routing and chart-based reporting
- Five core domains: auth, transactions, budgets, savings goals, dashboard

**Non-Goals:**
- Multi-currency support (USD only for v1)
- Bank account sync / open banking integrations
- Mobile native apps (responsive web only)
- Real-time collaboration or shared accounts
- Receipt scanning or AI categorization

## Decisions

### 1. Monorepo structure: `apps/api` + `apps/web`

**Decision**: Single repo, two apps under `apps/`.
**Rationale**: Shared TypeScript types between frontend and backend without publishing packages. Simpler CI than a multi-repo setup for a solo/small project.
**Alternative considered**: Separate repos — rejected because type sharing across API boundaries is a frequent pain point.

### 2. JWT in httpOnly cookies (not localStorage)

**Decision**: Store JWT access token in httpOnly, Secure, SameSite=Strict cookie.
**Rationale**: Prevents XSS from reading the token. SameSite=Strict eliminates CSRF risk without a separate CSRF token.
**Alternative considered**: localStorage — rejected due to XSS exposure.

### 3. Prisma ORM with PostgreSQL

**Decision**: Prisma as the only database layer; raw SQL only for complex aggregates if needed.
**Rationale**: Type-safe queries, automatic migrations, and schema-as-code. Ideal for a TypeScript-first stack.
**Alternative considered**: Drizzle ORM — Prisma has broader ecosystem and more stable migration tooling.

### 4. REST API (not GraphQL)

**Decision**: Plain REST with JSON.
**Rationale**: Simpler to build, easier to test, no client codegen needed. Dashboard aggregations fit well as dedicated endpoints.
**Alternative considered**: GraphQL — rejected as overkill for a fixed set of UI views.

### 5. Recharts for data visualization

**Decision**: Recharts (React-native chart library).
**Rationale**: First-class TypeScript types, React component model, no D3 learning curve.
**Alternative considered**: Chart.js with react-chartjs-2 — slightly heavier bundle; less idiomatic React.

### 6. Database schema design

Core tables:

```
users           id, email, password_hash, created_at
categories      id, user_id, name, type (income|expense), color
transactions    id, user_id, category_id, amount, date, note, created_at
budgets         id, user_id, category_id, month (YYYY-MM), limit_amount
savings_goals   id, user_id, name, target_amount, current_amount, deadline, created_at
```

`categories` are user-scoped to allow custom categories. Default seed categories created on registration.

### 7. Dashboard as server-computed aggregates

**Decision**: Dashboard data is computed server-side in SQL aggregates, not client-side from raw transactions.
**Rationale**: Keeps payload small; avoids shipping thousands of transaction rows to the browser just to sum them.

## Risks / Trade-offs

- **Password security** → Use bcrypt (cost factor 12). Never log or return password_hash.
- **Token expiry** → Short-lived access token (15 min) + refresh token (7 days) in separate httpOnly cookie. Refresh endpoint rotates the refresh token.
- **Budget overspend UX** → Budget utilization is read-only data; no real-time push needed. Recalculated on each dashboard fetch.
- **Large transaction sets** → Pagination on `/transactions` endpoint (cursor-based). Dashboard aggregates run at the DB level.
- **Prisma migration drift** → All schema changes must go through Prisma migrations; direct DB edits are prohibited.

## Open Questions

- Should categories be editable/deletable after transactions reference them, or soft-delete only? *(Recommend: soft-delete to preserve historical data)*
- Pagination strategy for transactions: offset vs. cursor-based? *(Recommend: cursor-based for performance)*
