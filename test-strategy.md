# Test Strategy

> Last updated: 2026-07-23 (Phase 6 complete — full doc validation)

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

**Mandatory (Phase 5):** Jest integration tests for state machine — **done** (`npm test`, 44 tests).

---

## Full Test Run (recommended)

**Command:** `npm run test:all`

**Prerequisites:** `.env.local` configured (copy from `.env.example`).

**What it does:**

1. Starts/creates Docker MongoDB (`ticketing-mongo`)
2. Resets all users (`scripts/reset-users.mjs`) — ensures password hashes match current `ENV_SECRET_KEY`
3. Seeds RBAC + CSV users (`npm run db:seed`)
4. Starts Next.js on dedicated port **3099** (`TEST_ALL_PORT`)
5. Runs `test:auth` (13) + `test:rbac` (22) + `test:comments` (10) + `npm test` (44)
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

**Covered (22 tests):**

| Area | ADMIN | AGENT | USER |
|------|-------|-------|------|
| Login + permissions | ✓ | ✓ | ✓ |
| Create ticket | ✓ | ✓ | ✓ |
| View tickets | ✓ | ✓ | ✓ |
| Update own ticket | ✓ | ✓ | — |
| Update others' ticket | ✓ | 403 | — |
| Delete ticket | ✓ | 403 | 403 |
| List users (`user.manage`) | ✓ | 403 | 403 |
| `GET /api/roles` | ✓ | 403 | 403 |
| `PATCH /api/users/:id` role change | ✓ | 403 | 403 |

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
11. Role change mid-session: demote AGENT → USER while agent has ticket detail open → Save returns `403`, toast, edit controls hide; comments still work
12. Search: create tickets with distinct titles → search by keyword returns matches (case-insensitive regex on title/description)
13. Pagination: create 21+ tickets → page 2 appears and loads correctly

## Manual QA Scenarios (code review)

Verified during self-review ([code-review-notes.md](code-review-notes.md)). Not automated.

### Role change mid-session

**Setup:** Two browsers — admin on `/dashboard/users`, agent on `/dashboard/tickets/[id]` for agent's own ticket.

| Step | Actor | Action | Expected |
|------|-------|--------|----------|
| 1 | Admin | Change agent role to USER, Save | Success toast; role badge updates |
| 2 | Agent | Click **Save changes** on ticket | `403`; toast: "Your permissions have changed…"; status/assignee/priority controls become read-only |
| 3 | Agent | Post a comment | Success — `comment.create` still allowed |
| 4 | Agent | Refresh page | Ticket viewable; no edit controls |

**Note:** `204` responses are for DELETE success only — not related to role changes.

### Search

| Step | Action | Expected |
|------|--------|----------|
| 1 | Fresh DB after `npm run db:seed` | 0 tickets — search returns empty |
| 2 | Create ticket titled "Login issue" | Appears in list |
| 3 | Search "login" | Ticket found (case-insensitive regex) |
| 4 | Search valid MongoDB `_id` | Ticket found via ObjectId match |

**Implementation:** `buildSearchFilter()` in `lib/services/ticketService.js` — regex on title/description; no text index.

### Pagination

| Step | Action | Expected |
|------|--------|----------|
| 1 | Fewer than 21 tickets | Single page; no page 2 |
| 2 | Create 21+ tickets | Page 2 control appears |
| 3 | Navigate to page 2 | Next 20 tickets load |

**Note:** Comments have no pagination — all loaded with `GET /api/tickets/:id`.

### Audit fields

| Location | Fields shown |
|----------|--------------|
| Ticket detail (`TicketMeta.jsx`) | `createdBy`, `createdAt`, `updatedBy`, `updatedAt` |
| Ticket list (`TicketTable.jsx`) | Not shown (deferred) |
| Users page | Name, email, role only — User model has no audit fields |

### Error handling

| Flow | Behavior |
|------|----------|
| Invalid status transition | `400` + toast + inline error on detail |
| Permission denied | `403` + session sync + toast |
| Ticket not found | `404` + error message |
| Create ticket (list page) | **Gap:** `handleCreate` has no try/catch — errors may surface as unhandled promise (deferred) |

### Double fetch on detail (dev only)

Opening `/dashboard/tickets/[id]` may show two identical `GET /api/tickets/:id` in Network tab during `npm run dev`:

1. React Strict Mode double-invokes `useEffect` in development
2. `loadTicket` depends on `apiFetch`, `user`, `permissions` — identity change can re-trigger fetch

Production build typically shows one request. See [debugging-notes.md](debugging-notes.md).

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
