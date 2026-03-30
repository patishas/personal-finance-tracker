## ADDED Requirements

### Requirement: Create monthly budget
The system SHALL allow an authenticated user to set a monthly spending limit for a specific expense category. A budget is scoped to a calendar month (YYYY-MM). Only one budget per user per category per month SHALL be allowed.

#### Scenario: Successful budget creation
- **WHEN** a user submits POST /api/budgets with a categoryId, month (2025-03), and limitAmount (500.00)
- **THEN** the system returns HTTP 201 with the created budget

#### Scenario: Duplicate budget for same month
- **WHEN** a user submits a budget for a category and month that already has a budget
- **THEN** the system returns HTTP 409

#### Scenario: Budget on income category
- **WHEN** a user attempts to create a budget for a category of type "income"
- **THEN** the system returns HTTP 422 — budgets apply to expense categories only

---

### Requirement: View budgets with utilization
The system SHALL allow an authenticated user to retrieve their budgets for a given month, including the total amount spent in each budgeted category for that month.

#### Scenario: Fetch budgets for current month
- **WHEN** a user calls GET /api/budgets?month=2025-03
- **THEN** the system returns a list of budgets, each including limitAmount, spentAmount, and a utilization percentage

#### Scenario: Over-budget indicator
- **WHEN** a budget's spentAmount exceeds its limitAmount
- **THEN** the budget object includes an isOverBudget: true flag

---

### Requirement: Update budget limit
The system SHALL allow an authenticated user to update the spending limit of an existing budget.

#### Scenario: Successful update
- **WHEN** a user sends PATCH /api/budgets/:id with a new limitAmount
- **THEN** the system returns HTTP 200 with the updated budget and recalculated utilization

---

### Requirement: Delete budget
The system SHALL allow an authenticated user to delete a budget. Deleting a budget does not affect the underlying transactions.

#### Scenario: Successful delete
- **WHEN** a user sends DELETE /api/budgets/:id
- **THEN** the system returns HTTP 204 and the budget is removed; existing transactions are unaffected
