## ADDED Requirements

### Requirement: User registration
The system SHALL allow a new user to create an account with a unique email address and a password. Passwords MUST be hashed using bcrypt before storage. The system SHALL reject registration if the email is already in use.

#### Scenario: Successful registration
- **WHEN** a user submits a valid email and password (minimum 8 characters)
- **THEN** the system creates a new account, returns HTTP 201, and issues a JWT access token in an httpOnly cookie

#### Scenario: Duplicate email
- **WHEN** a user submits an email that is already registered
- **THEN** the system returns HTTP 409 with an error message and does not create a duplicate account

#### Scenario: Weak password
- **WHEN** a user submits a password shorter than 8 characters
- **THEN** the system returns HTTP 422 with a validation error and does not create the account

---

### Requirement: User login
The system SHALL allow a registered user to authenticate with their email and password. On success, the system SHALL issue a short-lived JWT access token (15 minutes) and a long-lived refresh token (7 days), both stored in httpOnly, Secure, SameSite=Strict cookies.

#### Scenario: Successful login
- **WHEN** a user submits a valid email and matching password
- **THEN** the system returns HTTP 200 and sets both httpOnly cookies (access token + refresh token)

#### Scenario: Wrong password
- **WHEN** a user submits a valid email but incorrect password
- **THEN** the system returns HTTP 401 with a generic error message (no hint about which field is wrong)

#### Scenario: Unknown email
- **WHEN** a user submits an email not in the system
- **THEN** the system returns HTTP 401 with the same generic error message as wrong password

---

### Requirement: Token refresh
The system SHALL provide a refresh endpoint that accepts a valid refresh token and issues a new access token and rotated refresh token.

#### Scenario: Valid refresh token
- **WHEN** a client calls POST /api/auth/refresh with a valid, non-expired refresh token cookie
- **THEN** the system returns HTTP 200 and sets new access and refresh token cookies (old refresh token is invalidated)

#### Scenario: Expired refresh token
- **WHEN** a client calls POST /api/auth/refresh with an expired refresh token
- **THEN** the system returns HTTP 401 and clears the cookies

---

### Requirement: Logout
The system SHALL allow a logged-in user to end their session. On logout, both cookies MUST be cleared and the refresh token MUST be invalidated server-side.

#### Scenario: Successful logout
- **WHEN** an authenticated user calls POST /api/auth/logout
- **THEN** the system returns HTTP 200, clears both cookies, and invalidates the refresh token in the database

---

### Requirement: Protected route enforcement
All non-auth API endpoints SHALL require a valid JWT access token. Unauthenticated requests MUST be rejected.

#### Scenario: Missing token
- **WHEN** a request is made to a protected endpoint without an access token cookie
- **THEN** the system returns HTTP 401

#### Scenario: Expired access token
- **WHEN** a request is made with an expired access token
- **THEN** the system returns HTTP 401, prompting the client to call the refresh endpoint
