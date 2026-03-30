## ADDED Requirements

### Requirement: Financial summary for current month
The system SHALL provide an authenticated user with an aggregated financial summary for the current calendar month, including total income, total expenses, and net balance (income − expenses).

#### Scenario: Fetch monthly summary
- **WHEN** a user calls GET /api/dashboard/summary?month=2025-03
- **THEN** the system returns totalIncome, totalExpenses, and netBalance for that month

#### Scenario: No transactions in month
- **WHEN** a user has no transactions in the requested month
- **THEN** the system returns totalIncome: 0, totalExpenses: 0, netBalance: 0

---

### Requirement: Spending breakdown by category
The system SHALL provide an authenticated user with a breakdown of their expenses grouped by category for a given month, including the amount spent and percentage of total expenses.

#### Scenario: Category breakdown
- **WHEN** a user calls GET /api/dashboard/spending-by-category?month=2025-03
- **THEN** the system returns an array of { categoryName, color, amount, percentage } objects, sorted by amount descending

#### Scenario: Budget overlap
- **WHEN** a category has a budget for the requested month
- **THEN** the category breakdown entry also includes budgetLimit and isOverBudget fields

---

### Requirement: Income vs. expenses trend (last 6 months)
The system SHALL provide a month-by-month comparison of total income versus total expenses for the past 6 calendar months (including the current month).

#### Scenario: Trend data
- **WHEN** a user calls GET /api/dashboard/trend
- **THEN** the system returns an array of 6 objects: { month (YYYY-MM), income, expenses }, ordered chronologically

#### Scenario: Partial month history
- **WHEN** the user has fewer than 6 months of transaction history
- **THEN** months with no data are included with income: 0 and expenses: 0

---

### Requirement: Savings goals overview on dashboard
The system SHALL include an abbreviated view of the user's active savings goals on the dashboard summary endpoint.

#### Scenario: Goals included in summary
- **WHEN** a user calls GET /api/dashboard/summary
- **THEN** the response includes a savingsGoals array with each goal's name, targetAmount, currentAmount, and progressPercent

#### Scenario: No savings goals
- **WHEN** the user has no savings goals
- **THEN** the savingsGoals array is empty
