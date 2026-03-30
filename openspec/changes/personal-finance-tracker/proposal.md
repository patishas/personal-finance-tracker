## Why

Managing personal finances is fragmented across spreadsheets, bank apps, and mental math. This app gives users a single place to track income and expenses, set budgets, and visualize their financial health — removing friction and enabling better money decisions.

## What Changes

- New full-stack web application built from scratch
- User registration and JWT-based authentication
- Transaction management (create, categorize, edit, delete income/expense entries)
- Budget management (set monthly spending limits per category)
- Savings goals (define targets and track progress)
- Dashboard with spending summaries and charts (by category, by month)
- Reporting view with filterable transaction history

## Capabilities

### New Capabilities

- `user-auth`: Registration, login, logout, and JWT session management
- `transactions`: Create, read, update, and delete income/expense transactions with categories and dates
- `budgets`: Set and manage monthly per-category spending budgets with utilization tracking
- `savings-goals`: Define savings targets with deadlines and track cumulative progress
- `dashboard`: Aggregated financial summary with charts — spending by category, income vs. expense over time

### Modified Capabilities

<!-- No existing capabilities — this is a greenfield application -->

## Impact

- New PostgreSQL database with schema for users, transactions, categories, budgets, and savings goals
- REST API (Node.js + Express) with authenticated endpoints for all resources
- React SPA consuming the API, with Recharts (or similar) for data visualization
- Prisma ORM manages all database interactions and migrations
- JWT tokens stored in httpOnly cookies for security
