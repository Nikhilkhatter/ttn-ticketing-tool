# Test Strategy

> Last updated: 2026-07-23 (Phase 5 Jest)

Verify [acceptance-criteria.md](acceptance-criteria.md). Mandatory state-machine Jest tests per [business-requirement_given.md](business-requirement_given.md) — **implemented**.

## Goals

- Prove RBAC rules: roles receive correct permissions; forbidden actions return `403`
- Prove state-machine rules: valid transitions succeed, invalid rejected
- Verify API contract in [api-contract.md](api-contract.md)
- Validate audit trail and immutability rules
- Record results in [test-results.md](test-results.md)

## Test Levels

| Level | Scope | Tool | Location |
|-------|-------|------|----------|
| **Full run** | Docker + seed + server + all smoke tests | Node script | [`scripts/test-all.mjs`](scripts/test-all.mjs) |
| **Smoke — Auth** | Dual-JWT auth flow | Node script | [`scripts/test-auth.mjs`](scripts/test-auth.mjs) |
| **Smoke — RBAC** | Permissions on ticket + user APIs | Node script | [`scripts/test-rbac.mjs`](scripts/test-rbac.mjs) |
| Integration | API + MongoDB | Jest | `tests/integration/` |
| Unit | StateMachineService, validators | Jest | `tests/unit/` |
| E2E | Full user flows (optional) | Playwright (optional) | `tests/e2e/` |

**Mandatory (Phase 5):** Jest integration tests for state machine — **done** (`npm test`, 40 tests).

---

## Full Test Run (recommended)

**Command:** `npm run test:all`

**Prerequisites:** `.env.local` configured (copy from `.env.example`).

**What it does:**

1. Starts/creates Docker MongoDB (`ticketing-mongo`)
2. Resets all users (`scripts/reset-users.mjs`) — ensures password hashes match current `ENV_SECRET_KEY`
3. Seeds RBAC + CSV users (`npm run db:seed`)
4. Starts Next.js on dedicated port **3099** (`TEST_ALL_PORT`)
5. Runs `test:auth` (13) + `test:rbac` (17) + `test:comments` (10) + `npm test` (40)
6. Stops test dev server

| Variable | Default | Description |
|----------|---------|-------------|
| `TEST_ALL_PORT` | `3099` | Port for test dev server |
| `SKIP_SEED` | `false` | Set `true` to skip reset + seed |
| `REUSE_SERVER` | `false` | Set `true` to reuse server on 3099 |
| `DOCKER_MONGO_CONTAINER` | `ticketing-mongo` | Docker container name |
| `HEALTH_TIMEOUT_MS` | `90000` | Max wait for dev server |

---

## Auth Smoke Script

**Command:** `npm run test:auth`

**Bootstrap:** Auto-starts Next.js if `/api/health` does not respond; auto-starts Docker MongoDB when `AUTO_START_DOCKER=true` (default).

| Variable | Default | Description |
|----------|---------|-------------|
| `TEST_BASE_URL` | `http://localhost:3000` | API base URL |
| `AUTO_START_DOCKER` | `true` | Docker auto-start |
| `HEALTH_TIMEOUT_MS` | `30000` | Max wait for Next.js |

**Covered (13 tests):** health, login, refresh, register, logout, JWT format, no sensitive fields in JSON.

---

## RBAC Smoke Script

**Command:** `npm run test:rbac`

**Test users:** `admin@test.com`, `agent@test.com`, `user@test.com` (password: `password123`)

**Covered (17 tests):**

| Area | ADMIN | AGENT | USER |
|------|-------|-------|------|
| Login + permissions | ✓ | ✓ | ✓ |
| Create ticket | ✓ | ✓ | ✓ |
| View tickets | ✓ | ✓ | ✓ |
| Update own ticket | ✓ | ✓ | — |
| Update others' ticket | ✓ | 403 | — |
| Delete ticket | ✓ | 403 | 403 |
| List users (`user.manage`) | ✓ | 403 | 403 |

---

## What We Test

### RBAC (smoke — covered)

- [x] ADMIN has all permissions — `test:rbac`
- [x] AGENT: create/view/update own; denied delete/manage users — `test:rbac`
- [x] USER: create/view only — `test:rbac`
- [x] `ticket.update.own` vs `ticket.update.any` ownership — `test:rbac`
- [x] Login response includes `role` object + `permissions` array — `test:auth`, `test:rbac`
- [x] `GET /api/auth/me` — `tests/integration/tickets-api.test.js`
- [x] `401` without Bearer token on ticket routes — Jest integration
- [x] Expired access token → `401` — Jest integration

### State Machine (Jest — Phase 5) ✅

- [x] `OPEN` → `IN_PROGRESS` — succeeds
- [x] `OPEN` → `CANCELLED` — succeeds
- [x] `IN_PROGRESS` → `RESOLVED` — succeeds
- [x] `IN_PROGRESS` → `CANCELLED` — succeeds
- [x] `RESOLVED` → `CLOSED` — succeeds
- [x] `OPEN` → `CLOSED` — rejected `400`
- [x] `OPEN` → `RESOLVED` — rejected `400`
- [x] `RESOLVED` → `OPEN` — rejected `400`
- [x] `CLOSED` → any — rejected `400`
- [x] `CANCELLED` → any — rejected `400`

### Ticket API (partial smoke + Jest)

- [x] `POST /api/tickets` — creates with RBAC — `test:rbac`
- [x] `GET /api/tickets` — list — `test:rbac`
- [x] `PATCH /api/tickets/:id` — RBAC ownership — `test:rbac`
- [x] `DELETE /api/tickets/:id` — RBAC — `test:rbac`
- [x] Validation: missing title/description, max lengths — Jest integration
- [x] Pagination, status filter, search, sort — Jest integration
- [x] `GET /api/tickets/:id` with comments — Jest integration

### Comments API

- [x] `POST /api/tickets/:id/comments` — `test:comments`
- [x] `DELETE /api/tickets/:id/comments/:commentId` — `test:comments`
- [x] Audit bump on comment changes — `test:comments`

### Auth

- [x] Register, login, refresh, logout — `test:auth`
- [x] `passwordHash` / `refreshTokens` never in JSON — `test:auth`
- [x] Protected routes `401` without token — Jest integration
- [x] Expired access token `401` — Jest integration

## What We Don't Test (yet)

- UI E2E automation (manual checklist below)
- Project scoping (deferred)
- File attachments (deferred)

## Manual UI checklist (Phase 4)

1. Register → lands on ticket list
2. Login/logout; expired session redirects to `/login`
3. Create ticket → detail shows OPEN, MEDIUM, unassigned
4. Search + status filter + pagination on list
5. AGENT updates own ticket via **Save changes**; invalid transition shows toast + inline error
6. USER views tickets but cannot edit status/assignee/priority (read-only panel)
7. ADMIN updates any ticket; deletes ticket
8. Add/delete comments; list re-sorts by `updatedAt` after comment
9. Assignee dropdown loads for users who can edit tickets
10. Admin changes user role on `/dashboard/users`; AGENT/USER cannot access page

## Running Tests

```bash
# Recommended — full run from scratch
npm run test:all

# Individual suites (set TEST_BASE_URL if dev server not on 3000)
npm run test:auth
npm run test:rbac
npm run test:comments

# Jest suites (Phase 5)
npm test
npm run test:unit
npm run test:integration   # requires TEST_BASE_URL
npm test -- tests/integration/state-machine-api
```

## Coverage Targets

| Area | Target |
|------|--------|
| StateMachineService | 100% |
| RBAC permission helpers | ≥ 90% |
| Ticket API routes | ≥ 80% |
| Comment API routes | ≥ 80% |

## Related Documents

- [acceptance-criteria.md](acceptance-criteria.md)
- [api-contract.md](api-contract.md)
- [test-results.md](test-results.md)
- [ai-prompts/rbac-implementation.md](ai-prompts/rbac-implementation.md)
