# Test Strategy

> Last updated: 2026-07-23

Verify [acceptance-criteria.md](acceptance-criteria.md). Mandatory state-machine tests per [business-requirement_given.md](business-requirement_given.md).

## Goals

- Prove state-machine rules: valid transitions succeed, invalid rejected
- Verify API contract in [api-contract.md](api-contract.md)
- Validate audit trail and immutability rules
- Record results in [test-results.md](test-results.md)

## Test Levels

| Level | Scope | Tool | Location |
|-------|-------|------|----------|
| Integration | API + MongoDB | Jest + supertest (or similar) | `tests/integration/` |
| Unit | StateMachineService, validators | Jest | `tests/unit/` |
| E2E | Full user flows (optional) | Playwright (optional) | `tests/e2e/` |

**Mandatory:** Integration tests for state machine (per brief).

## What We Test

### State Machine (Mandatory Integration Tests)

- [ ] `OPEN` → `IN_PROGRESS` — succeeds
- [ ] `OPEN` → `CANCELLED` — succeeds
- [ ] `IN_PROGRESS` → `RESOLVED` — succeeds
- [ ] `IN_PROGRESS` → `CANCELLED` — succeeds
- [ ] `RESOLVED` → `CLOSED` — succeeds
- [ ] `OPEN` → `CLOSED` — rejected `400`
- [ ] `OPEN` → `RESOLVED` — rejected `400`
- [ ] `RESOLVED` → `OPEN` — rejected `400`
- [ ] `CLOSED` → any — rejected `400`
- [ ] `CANCELLED` → any — rejected `400`

### Ticket API

- [ ] `POST /api/tickets` — creates with title + description
- [ ] `POST /api/tickets` — rejects missing title
- [ ] `POST /api/tickets` — rejects missing description
- [ ] `POST /api/tickets` — rejects title > 150 chars
- [ ] `POST /api/tickets` — rejects description > 2000 chars
- [ ] `POST /api/tickets` — defaults: `OPEN`, `MEDIUM`, `assignedTo=null`
- [ ] `GET /api/tickets` — returns paginated list
- [ ] `GET /api/tickets?status=OPEN` — filters by status
- [ ] `GET /api/tickets?search=keyword` — searches title/description
- [ ] `GET /api/tickets?sort=desc` — sorts by updatedAt desc
- [ ] `GET /api/tickets/:id` — returns ticket with comments
- [ ] `GET /api/tickets/:id` — returns 404 for missing
- [ ] `PATCH /api/tickets/:id` — updates priority, status, assignedTo
- [ ] `PATCH /api/tickets/:id` — rejects title/description in body `400`
- [ ] `PATCH /api/tickets/:id` — sets `updatedBy` and `updatedAt`

### Comments API

- [ ] `POST /api/tickets/:id/comments` — creates comment
- [ ] `POST /api/tickets/:id/comments` — rejects empty message
- [ ] `POST /api/tickets/:id/comments` — rejects message > 2000 chars
- [ ] `POST /api/tickets/:id/comments` — bumps ticket `updatedAt`
- [ ] `DELETE /api/tickets/:id/comments/:commentId` — removes comment
- [ ] `DELETE` — bumps ticket audit fields

### Auth

- [ ] Protected routes return `401` without access token
- [ ] Expired access token returns `401` (no auto-refresh in middleware)
- [ ] Register creates user with bcrypt + `ENV_SECRET_KEY` pepper hash
- [ ] Login returns `accessToken` + sets refresh cookie with valid credentials
- [ ] Login fails with wrong password
- [ ] `POST /api/auth/refresh` returns new `accessToken` with valid cookie
- [ ] `POST /api/auth/refresh` rotates refresh token (old hash removed)
- [ ] `POST /api/auth/refresh` returns `401` with invalid/expired cookie
- [ ] `POST /api/auth/logout` clears cookie and removes refresh hash from DB
- [ ] `passwordHash` and `refreshTokens` never returned in API responses

### Audit Trail

- [ ] Create sets `createdBy`, `updatedBy`, timestamps
- [ ] Status change updates `updatedBy`, `updatedAt`
- [ ] Comment add updates parent ticket audit

### Future (post-MVP)

- Attachment upload validation (size, MIME, extension)
- Download auth and access checks
- Audit bump on attachment add/delete

## What We Don't Test (MVP)

- Project scoping (deferred)
- Role-based permissions (deferred)
- File attachments (deferred — max 3 MB, doc types only)
- UI E2E (optional)
- Third-party library internals

## Test Data

- In-memory MongoDB (mongodb-memory-server) or test database
- Fixtures: test users, tickets in various statuses
- Reset DB between integration test suites

## Running Tests

```bash
# All tests
npm test

# Integration only
npm test -- tests/integration

# State machine only
npm test -- tests/integration/state-machine

# With coverage
npm run test:coverage
```

## Coverage Targets

| Area | Target |
|------|--------|
| StateMachineService | 100% |
| Ticket API routes | ≥ 80% |
| Comment API routes | ≥ 80% |

## Related Documents

- [acceptance-criteria.md](acceptance-criteria.md)
- [api-contract.md](api-contract.md)
- [decisions-notes.md](decisions-notes.md)
