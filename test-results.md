# Test Results

> Last updated: 2026-07-23 (Phase 4 UI)

## Full Test Run (`npm run test:all`)

**Result:** 40 passed, 0 failed (auth 13 + RBAC 17 + comments 10)

Orchestrator: [`scripts/test-all.mjs`](scripts/test-all.mjs) — Docker, user reset, seed, dev server on port 3099, then auth + RBAC + comment suites.

## Auth Smoke Tests (`npm run test:auth`)

**Result:** 13 passed, 0 failed

## RBAC Smoke Tests (`npm run test:rbac`)

**Result:** 17 passed, 0 failed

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

## Not yet run

- Jest state-machine integration tests (Phase 5)
- Ticket API validation edge cases (pagination, search, immutability) — automated
- UI E2E automation — manual checklist in [test-strategy.md](test-strategy.md)
