# Review Fixes

> Last updated: 2026-07-23  
> **Status:** Self-review complete — fixes applied; remaining items deferred.

Changes made in response to [code-review-notes.md](code-review-notes.md).

## Fixes Applied

| # | Review Finding | Fix Applied | File(s) | Date |
|---|----------------|-------------|---------|------|
| 1 | Admin could not change user roles from UI | Added `/dashboard/users` page with per-row role dropdown, Save/Cancel, toast feedback; `GET /api/roles`; ADMIN not assignable; admin row read-only | `app/dashboard/users/page.js`, `components/users/*`, `app/api/roles/route.js`, `lib/services/userService.js`, `lib/api/client.js`, `components/DashboardNav.jsx` | 2026-07-23 |
| 2 | Role change while user logged in did not update UI | On API `403`, `apiFetch` re-fetches `/api/auth/me`; `ApiError` with `permissionsSynced` flag; `TicketDetail` shows toast and reloads ticket | `contexts/AuthContext.jsx`, `lib/api/errors.js`, `components/tickets/TicketDetail.jsx` | 2026-07-23 |

## Deferred Items

| # | Finding | Reason Deferred | Follow-up |
|---|---------|-----------------|-----------|
| 3 | `handleCreate` on ticket list has no try/catch | Low severity; create rarely fails in normal use | Wrap in try/catch + toast on error in `app/dashboard/tickets/page.js` |
| 4 | `createdBy`/`updatedBy` not on ticket list table | Detail page shows audit fields; list would add clutter | Add columns to `TicketTable.jsx` if stakeholders want it |
| 5 | No ticket seed script | Users seed fine; tickets created via UI/API during demo | Add `database/seed-data/tickets.csv` + seed script for search/pagination demos |
| 6 | Comment pagination | All comments load with ticket; fine for MVP volume | Add paginated comments API + UI when needed |
| 7 | Pagination label hardcodes "tickets" | Cosmetic; Users page still works | Pass `itemLabel` prop to `Pagination.jsx` |
| 8 | Double `GET /api/tickets/:id` in dev | React Strict Mode + `loadTicket` deps; prod is single fetch | Optional: narrow deps or AbortController in cleanup |

## Verification

- [x] Re-ran tests after fixes — see [test-results.md](test-results.md) (89 passed)
- [x] Re-checked acceptance criteria — [acceptance-criteria.md](acceptance-criteria.md)
- [x] Manual QA scenarios documented — [test-strategy.md](test-strategy.md#manual-qa-scenarios-code-review)
