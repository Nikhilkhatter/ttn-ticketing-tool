# Test Results

> Last updated: 2026-07-23

Record outcomes after running the test suite. Update after each significant test run.

## Latest Run — Auth Smoke (Phase 1)

| Field | Value |
|-------|-------|
| **Date** | 2026-07-23 |
| **Command** | `npm run test:auth` |
| **Environment** | Windows, Node v22, Docker MongoDB (`ticketing-mongo`), Next.js dev server |
| **Result** | **Pass** |
| **Bootstrap** | Split-check: auto-start Next.js + optional Docker (`AUTO_START_DOCKER=true`) |

### Summary

```
13 passed, 0 failed
```

### Tests executed

| Test | Result |
|------|--------|
| health returns connected | PASS |
| login returns accessToken and refresh cookie | PASS |
| login fails with wrong password | PASS |
| login fails with missing fields | PASS |
| refresh fails without cookie | PASS |
| refresh returns new accessToken with valid cookie | PASS |
| refresh rotates token (new accessToken issued) | PASS |
| register creates user with accessToken and cookie | PASS |
| register fails with duplicate email | PASS |
| register fails with short password | PASS |
| logout clears session | PASS |
| refresh fails after logout | PASS |
| seeded login accessToken is a JWT string | PASS |

### Failures (if any)

None.

## Coverage (if available)

| File / Area | Coverage |
|-------------|----------|
| Auth API routes | Smoke-tested via `scripts/test-auth.mjs` |
| Jest integration | Not yet implemented (Phase 5) |

## Historical Runs

| Date | Suite | Passed | Failed | Notes |
|------|-------|--------|--------|-------|
| 2026-07-23 | `npm run test:auth` | 13 | 0 | Split-check bootstrap + Docker auto-start |
| 2026-07-23 | `npm run test:auth` | 13 | 0 | Phase 1 auth smoke script added |

## Manual Testing

| Scenario | Steps | Result | Date |
|----------|-------|--------|------|
| Docker stop/start | Stop `ticketing-mongo`, run `npm run test:auth` | Fail-fast with Docker fix instructions; auto-start when enabled | 2026-07-23 |
| Login via API | `POST /api/auth/login` seeded user | `accessToken` in body, refresh in cookie | 2026-07-23 |
