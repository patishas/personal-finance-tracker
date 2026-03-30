## ADDED Requirements

### Requirement: Create savings goal
The system SHALL allow an authenticated user to create a savings goal with a name, target amount, optional deadline, and an initial current amount (default 0).

#### Scenario: Successful goal creation
- **WHEN** a user submits POST /api/savings-goals with name: "Emergency Fund", targetAmount: 5000.00, deadline: 2025-12-31
- **THEN** the system returns HTTP 201 with the created goal and a progress percentage of 0%

#### Scenario: Missing target amount
- **WHEN** a user submits a goal without a targetAmount
- **THEN** the system returns HTTP 422 with a validation error

---

### Requirement: Track goal progress
The system SHALL compute and return the progress percentage for each savings goal as (currentAmount / targetAmount) * 100, capped at 100%.

#### Scenario: Partial progress
- **WHEN** a user has saved 2500 toward a 5000 goal
- **THEN** GET /api/savings-goals returns the goal with progressPercent: 50

#### Scenario: Goal exceeded
- **WHEN** currentAmount exceeds targetAmount
- **THEN** progressPercent is returned as 100 and the goal is marked as isComplete: true

---

### Requirement: Update savings goal progress
The system SHALL allow an authenticated user to update the currentAmount of a savings goal to reflect new deposits.

#### Scenario: Add savings deposit
- **WHEN** a user sends PATCH /api/savings-goals/:id with a new currentAmount
- **THEN** the system returns HTTP 200 with the updated goal and recalculated progress percentage

#### Scenario: Negative current amount
- **WHEN** a user submits a currentAmount less than 0
- **THEN** the system returns HTTP 422

---

### Requirement: List savings goals
The system SHALL allow an authenticated user to view all their savings goals, ordered by deadline ascending (goals with no deadline last).

#### Scenario: Fetch all goals
- **WHEN** a user calls GET /api/savings-goals
- **THEN** the system returns all goals for that user, ordered by deadline, with progress percentages computed

---

### Requirement: Delete savings goal
The system SHALL allow an authenticated user to delete a savings goal.

#### Scenario: Successful delete
- **WHEN** a user sends DELETE /api/savings-goals/:id for a goal they own
- **THEN** the system returns HTTP 204 and the goal is permanently removed
