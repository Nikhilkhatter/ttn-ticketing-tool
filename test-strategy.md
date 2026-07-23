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
| **Smoke** | Phase 1 auth API flow | Node script (no deps) | [`scripts/test-auth.mjs`](scripts/test-auth.mjs) |
| Integration | API + MongoDB | Jest + supertest (or similar) | `tests/integration/` |
| Unit | StateMachineService, validators | Jest | `tests/unit/` |
| E2E | Full user flows (optional) | Playwright (optional) | `tests/e2e/` |

**Mandatory:** Integration tests for state machine (per brief) — Phase 5.

## Auth Smoke Script (Phase 1)

**Command:** `npm run test:auth`

**Bootstrap behavior:**
1. **Next.js** — starts `npm run dev` if `/api/health` does not respond (poll up to 30s)
2. **MongoDB** — if health returns `database: disconnected`, tries `docker start ticketing-mongo` (or `docker run` if missing) when `AUTO_START_DOCKER=true` (default)
3. **Fail fast** — clear error if MongoDB still not connected after auto-start attempt

**Environment variables (optional):**

| Variable | Default | Description |
|----------|---------|-------------|
| `AUTO_START_DOCKER` | `true` | Set `false` to skip Docker auto-start (Atlas / manual Docker) |
| `DOCKER_MONGO_CONTAINER` | `ticketing-mongo` | Container name for `docker start` |
| `TEST_BASE_URL` | `http://localhost:3000` | API base URL |
| `HEALTH_TIMEOUT_MS` | `30000` | Max wait for Next.js to respond |
| `DOCKER_START_WAIT_MS` | `15000` | Max wait for MongoDB after `docker start` |

**What it does:**
- Starts `npm run dev` automatically if the server is not reachable
- Tries `docker start ticketing-mongo` automatically if MongoDB is disconnected (`AUTO_START_DOCKER=true`)
- Requires users seeded (`npm run db:seed`)
- Runs 13 HTTP tests against `http://localhost:3000` (override with `TEST_BASE_URL`)
- Prints `PASS` / `FAIL` per test; exits `1` if any fail

**Covered scenarios:**

| # | Test |
|---|------|
| 1 | `GET /api/health` — database connected |
| 2 | Login success — `accessToken` + HttpOnly refresh cookie |
| 3 | Login wrong password — `401` |
| 4 | Login missing fields — `400` |
| 5 | Refresh without cookie — `401` |
| 6 | Refresh with cookie — new `accessToken` |
| 7 | Refresh rotation — second refresh returns different token |
| 8 | Register success — `201` + cookie |
| 9 | Register duplicate email — `409` |
| 10 | Register short password — `400` |
| 11 | Logout — `200` |
| 12 | Refresh after logout — `401` |
| 13 | Access token is valid JWT format |

**Not covered yet (Phase 2+):** protected ticket routes, expired access token middleware.

Record results in [test-results.md](test-results.md).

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

- [ ] Protected routes return `401` without access token *(Phase 2 — no ticket routes yet)*
- [ ] Expired access token returns `401` *(Phase 2 — verify on `GET /api/tickets`)*
- [x] Register creates user — smoke: `register creates user with accessToken and cookie`
- [x] Login returns `accessToken` + sets refresh cookie — smoke: `login returns accessToken and refresh cookie`
- [x] Login fails with wrong password — smoke
- [x] `POST /api/auth/refresh` returns new `accessToken` — smoke
- [x] `POST /api/auth/refresh` rotates refresh token — smoke: `refresh rotates token`
- [x] `POST /api/auth/refresh` returns `401` without cookie / after logout — smoke
- [x] `POST /api/auth/logout` clears session — smoke: `logout clears session`
- [x] `passwordHash` and `refreshTokens` never in API JSON — smoke: `assertNoSensitiveFields`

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
# Phase 1 auth smoke tests (recommended after auth changes)
npm run test:auth

# Future Jest suites (Phase 5)
npm test
npm test -- tests/integration
npm test -- tests/integration/state-machine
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
