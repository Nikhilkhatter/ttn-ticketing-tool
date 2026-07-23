# Code Review Notes

> Last updated: 2026-07-23  
> **Status:** Self-review complete — Phase 6 delivery docs ready for PR submission.

Self-review findings before opening a PR. Discussion scenarios and manual QA steps are in [test-strategy.md](test-strategy.md#manual-qa-scenarios-code-review).

## Review Checklist

- [x] Code matches [api-contract.md](api-contract.md) and [data-model.md](data-model.md)
- [x] UI matches [ui-flow.md](ui-flow.md)
- [x] No hardcoded secrets or credentials
- [x] Input validation on API boundaries
- [x] Error handling is consistent (minor gap on create-ticket UI — see deferred)
- [x] Tests cover critical paths — see [test-strategy.md](test-strategy.md)
- [x] README setup steps are accurate
- [x] No dead code or commented-out blocks left behind

## Findings

| # | Area | Issue | Severity | Status |
|---|------|-------|----------|--------|
| 1 | User management | Admin could not change user roles from UI (API existed) | Med | **Fixed** — `/dashboard/users` + `GET /api/roles` |
| 2 | Permission sync | Role change while user logged in did not update UI without logout | Med | **Fixed** — `AuthContext` re-fetches `/api/auth/me` on `403`; `TicketDetail` toast + reload |
| 3 | Create ticket UI | `handleCreate` on list page has no try/catch — API errors unhandled | Low | **Deferred** — see [review-fixes.md](review-fixes.md) |
| 4 | Ticket list UI | `createdBy` / `updatedBy` shown on detail only, not list table | Low | **Deferred** — acceptable for MVP |
| 5 | Seed data | No `tickets.csv` seed — fresh DB has 0 tickets after `db:seed` | Low | **Deferred** — create tickets manually or add seed script later |
| 6 | Comments | All comments loaded with ticket detail — no pagination | Low | **Deferred** — acceptable for MVP volume |
| 7 | Pagination label | `Pagination.jsx` hardcodes "tickets" even on Users page | Low | **Deferred** — cosmetic |
| 8 | Detail page fetch | `GET /api/tickets/:id` called twice on load in dev | Low | **Known behavior** — React Strict Mode + `loadTicket` deps; see [debugging-notes.md](debugging-notes.md) |

## Discussion Scenarios (verified during review)

| Scenario | Expected behavior | Verified |
|----------|-------------------|----------|
| Admin changes AGENT → USER while agent is logged in | Agent's next PATCH returns `403`; UI syncs permissions; edit controls hide; toast shown | Yes |
| Demoted USER views own ticket | Can view and comment; cannot PATCH status/assignee/priority | Yes |
| Demoted USER comments on ticket | `POST /api/tickets/:id/comments` still works (`comment.create`) | Yes |
| Search by keyword | Case-insensitive regex on `title` and `description`; valid ObjectId also matches `_id` | Yes |
| Search on fresh DB | Returns empty — no tickets seeded | Yes (by design today) |
| Pagination | API + UI work; default limit 20; need 21+ tickets to demo page 2 | Yes |
| Audit fields | `createdBy`/`updatedBy` set in `ticketService`; populated in API; shown on detail (`TicketMeta.jsx`) | Yes |
| User model audit | No `createdBy`/`updatedBy` on User — admin Users page shows name/email/role only | Yes (by design) |
| Error responses | Service throws → routes return `400`/`403`/`404`/`409`/`500` with `{ error }` | Yes |
| `204` on DELETE | Ticket delete and comment delete return `204` with empty body — unrelated to role change | Yes |

## Security Review

- Passwords hashed with bcrypt + `ENV_SECRET_KEY` pepper; `passwordHash` never in JSON responses
- RBAC enforced server-side on every protected route; permissions not embedded in JWT
- `403` triggers client session sync — prevents stale UI after admin role change
- Input validation on ticket create, comment message, user role PATCH
- No `eval`, no hardcoded credentials, refresh token in HttpOnly cookie

## Performance Notes

- Search uses MongoDB `$regex` on title/description — no text index (acceptable for MVP scale)
- Ticket detail: all comments loaded in one `GET /api/tickets/:id` — fine for small volumes
- Dev-only double fetch on detail mount (Strict Mode + `loadTicket` callback identity) — not a prod concern

## Style & Maintainability

- Consistent service layer pattern (`ticketService`, `userService`, `commentService`)
- Client API helpers centralized in `lib/api/client.js`
- Permission checks shared between server (`permissionHelpers`) and client (`clientTicketHelpers`)
- Explicit Save/Cancel UX on ticket detail and admin user role rows

## Positive Observations

- State machine enforced in dedicated service with strong Jest coverage (14 unit + 11 integration)
- RBAC smoke tests cover all three roles comprehensively (22 tests)
- Permission sync on `403` gives good UX when admin changes roles mid-session
- Admin Users UI: per-row Save/Cancel, ADMIN role not assignable, admin row read-only
- Toast + inline error pattern consistent across ticket save, role change, and comments
- Full test orchestrator (`npm run test:all`) — 89 tests (45 smoke + 44 Jest)

## Related

- Fixes applied: [review-fixes.md](review-fixes.md)
- Manual QA scenarios: [test-strategy.md](test-strategy.md)
- Parked items: [implementation-plan.md](implementation-plan.md#parked-after-code-review-post-mvp-polish)
