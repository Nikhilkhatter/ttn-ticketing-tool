# Test Results

> Last updated: 2026-07-23 (Phase 6 complete)

## Full Test Run (`npm run test:all`)

**Smoke scripts:** 45 passed, 0 failed (auth 13 + RBAC 22 + comments 10)

**Jest suite:** 44 passed, 0 failed (unit 14 + integration 30)

**Combined:** 89 tests when orchestrator runs smoke + `npm test`

Orchestrator: [`scripts/test-all.mjs`](scripts/test-all.mjs) — Docker, user reset, seed, dev server on port 3099, then auth + RBAC + comment smoke scripts + Jest.

## Jest (`npm test`)

**Result:** 44 passed, 0 failed

| Suite | Tests | Location |
|-------|-------|----------|
| State machine unit | 14 | `tests/unit/stateMachine.test.js` |
| State machine API | 11 | `tests/integration/state-machine-api.test.js` |
| Tickets API | 15 | `tests/integration/tickets-api.test.js` |
| Users API | 4 | `tests/integration/users-api.test.js` |

**Prerequisites for integration tests:** `TEST_BASE_URL` set (orchestrator sets this automatically). Unit tests run without a server.

```bash
npm test              # all Jest suites
npm run test:unit     # unit only (no server)
npm run test:integration  # requires TEST_BASE_URL
```

## Auth Smoke Tests (`npm run test:auth`)

**Result:** 13 passed, 0 failed

## RBAC Smoke Tests (`npm run test:rbac`)

**Result:** 22 passed, 0 failed

| Role | Create | View | Update Own | Update Any | Delete | Manage Users |
|------|--------|------|------------|------------|--------|--------------|
| ADMIN | pass | pass | pass | pass | pass | pass |
| AGENT | pass | pass | pass | fail (403) | fail (403) | fail (403) |
| USER | pass | pass | fail (403) | fail (403) | fail (403) | fail (403) |

*Note: "fail (403)" for AGENT/USER on restricted actions is **expected** — tests assert permission denied.*

**Test users:** `admin@test.com`, `agent@test.com`, `user@test.com` (password: `password123`)

**CSV users:** `user001@example.com` / `password123` (used by `test:auth`)

## Comment Smoke Tests (`npm run test:comments`)

**Result:** 10 passed, 0 failed

| Scenario | Result |
|----------|--------|
| USER adds comment | pass |
| Empty message → 400 | pass |
| Message > 2000 chars → 400 | pass |
| Missing ticket → 404 | pass |
| GET ticket includes comment | pass |
| Audit bump on add | pass |
| USER cannot delete other's comment → 403 | pass |
| Author deletes own comment → 204 | pass |
| ADMIN deletes any comment → 204 | pass |
| Delete missing comment → 404 | pass |

## Jest integration coverage (Phase 5)

| Area | Result |
|------|--------|
| Valid state transitions via PATCH | pass |
| Invalid transitions → 400 | pass |
| `401` without Bearer token | pass |
| Expired access token → `401` | pass |
| `GET /api/auth/me` | pass |
| Create defaults (OPEN, MEDIUM, unassigned) | pass |
| Title/description immutability | pass |
| Pagination, status filter, search, sort | pass |
| Ticket detail includes comments | pass |
| `GET /api/roles` admin only | pass |
| `PATCH /api/users/:id` role change | pass |

## Manual QA (code review)

Scenarios verified during self-review — documented in [test-strategy.md](test-strategy.md#manual-qa-scenarios-code-review).

| Scenario | Result |
|----------|--------|
| Admin demotes AGENT → USER mid-session | pass — `403` + permission sync + toast |
| Demoted USER can comment | pass |
| Demoted USER cannot PATCH ticket | pass |
| Search (regex on title/description) | pass — requires tickets to exist |
| Pagination (21+ tickets) | pass — requires manual ticket creation |
| Audit fields on detail | pass |
| Double GET on detail (dev) | known behavior — not a failure |

## Not yet run

- UI E2E automation — manual checklist in [test-strategy.md](test-strategy.md)
