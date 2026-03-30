## ADDED Requirements

### Requirement: Create transaction
The system SHALL allow an authenticated user to create a transaction with a type (income or expense), amount (positive decimal), date, category, and optional note.

#### Scenario: Successful income transaction
- **WHEN** a user submits a valid income transaction (type: income, amount: 2500.00, date: valid date, category: Salary)
- **THEN** the system returns HTTP 201 with the created transaction object

#### Scenario: Successful expense transaction
- **WHEN** a user submits a valid expense transaction (type: expense, amount: 45.99, category: Groceries)
- **THEN** the system returns HTTP 201 with the created transaction object

#### Scenario: Missing required fields
- **WHEN** a user submits a transaction without amount or date
- **THEN** the system returns HTTP 422 with field-level validation errors

#### Scenario: Negative amount
- **WHEN** a user submits a transaction with a negative or zero amount
- **THEN** the system returns HTTP 422 with a validation error

---

### Requirement: List transactions
The system SHALL allow an authenticated user to retrieve their transactions with optional filtering by date range, category, and type. Results SHALL be paginated using cursor-based pagination (default page size: 25).

#### Scenario: Fetch all transactions (default)
- **WHEN** a user calls GET /api/transactions with no filters
- **THEN** the system returns the 25 most recent transactions with a cursor for the next page

#### Scenario: Filter by date range
- **WHEN** a user calls GET /api/transactions?from=2025-01-01&to=2025-01-31
- **THEN** the system returns only transactions within that date range

#### Scenario: Filter by category
- **WHEN** a user calls GET /api/transactions?categoryId=<id>
- **THEN** the system returns only transactions belonging to that category

#### Scenario: Pagination
- **WHEN** a user provides a cursor from a previous response
- **THEN** the system returns the next page of results after that cursor

---

### Requirement: Update transaction
The system SHALL allow an authenticated user to update any field of a transaction they own.

#### Scenario: Successful update
- **WHEN** a user submits a PATCH request to /api/transactions/:id with updated fields
- **THEN** the system returns HTTP 200 with the updated transaction

#### Scenario: Update another user's transaction
- **WHEN** a user attempts to update a transaction belonging to a different user
- **THEN** the system returns HTTP 404 (not exposing existence of other users' data)

---

### Requirement: Delete transaction
The system SHALL allow an authenticated user to delete a transaction they own.

#### Scenario: Successful delete
- **WHEN** a user sends DELETE /api/transactions/:id for a transaction they own
- **THEN** the system returns HTTP 204 and the transaction is removed from the database

#### Scenario: Delete another user's transaction
- **WHEN** a user attempts to delete a transaction belonging to a different user
- **THEN** the system returns HTTP 404

---

### Requirement: User-scoped categories
The system SHALL provide a set of default categories on registration (e.g., Salary, Rent, Groceries, Entertainment). Users SHALL be able to create custom categories with a name and color. Categories SHALL be soft-deleted to preserve historical transaction data.

#### Scenario: Default categories on registration
- **WHEN** a new user registers
- **THEN** the system automatically creates a default set of income and expense categories for that user

#### Scenario: Create custom category
- **WHEN** a user submits POST /api/categories with a name, type, and color
- **THEN** the system returns HTTP 201 with the new category

#### Scenario: Soft-delete category
- **WHEN** a user deletes a category that has associated transactions
- **THEN** the system marks the category as archived (not physically deleted) and it no longer appears in active category lists
