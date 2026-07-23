# Pull Request Description

> Last updated: 2026-07-23  
> **Status:** Ready for PR submission.

Use this as the body when opening your PR.

## Summary

Delivers the full MVP Support Ticket Management System for the TTN AI Practical Assessment: dual-JWT auth with RBAC, ticket CRUD with enforced status state machine, comments, paginated search/filter UI, admin user role management, and a comprehensive test suite (89 tests).

## Changes

### Backend
- Next.js API routes for auth (`register`, `login`, `refresh`, `logout`, `me`), tickets, comments, users, and roles
- MongoDB/Mongoose models: User, Role, Permission, Ticket, Comment
- Service layer: `TicketService`, `CommentService`, `StateMachineService`, `userService`
- RBAC: Permission → Role → User; `withPermission` middleware; ownership checks (`ticket.update.own` vs `ticket.update.any`)
- Dual JWT auth: 15m access token (Bearer) + 30d refresh token (HttpOnly cookie, hashed in DB)
- CSV seed for 105 users + idempotent RBAC seed (`npm run db:seed`)
- Audit trail: `createdBy`/`updatedBy`/`updatedAt` on ticket changes and comment add/remove

### Frontend
- Auth pages: `/login`, `/register`
- Ticket list: `/dashboard/tickets` — search, status filter, pagination, create modal
- Ticket detail: `/dashboard/tickets/[id]` — read-only title/description; draft + **Save changes** for status/priority/assignee; comments; toast feedback
- Admin users page: `/dashboard/users` — role change with per-row Save/Cancel (`user.manage`)
- `AuthContext` with `apiFetch` (401 refresh retry, 403 permission sync), `PermissionGate`, `RequireAuth`, `ToastContext`

### Testing
- Smoke scripts: auth (13), RBAC (22), comments (10)
- Jest: state machine unit (14), state machine API (11), tickets API (15), users API (4)
- Full orchestrator: `npm run test:all` — Docker, seed, dev server on port 3099, all suites

### Documentation
- Requirements, decisions, API contract, data model, UI flow, test strategy, acceptance criteria
- Phase plans, code review notes, review fixes, debugging notes, AI prompt log

## Related Documents

- Requirements: [requirements-analysis.md](requirements-analysis.md)
- Acceptance criteria: [acceptance-criteria.md](acceptance-criteria.md)
- API: [api-contract.md](api-contract.md)
- Self-review: [code-review-notes.md](code-review-notes.md)
- Test results: [test-results.md](test-results.md)

## Test Plan

See [SUBMISSION-VERIFY.md](SUBMISSION-VERIFY.md) for full step-by-step reviewer guide (Mac / Linux / Windows).

- [x] `npm run test:all` passes (89 total: 45 smoke + 44 Jest)
- [x] `npm test` — Jest unit + integration (44 tests)
- [x] Manual: create ticket flow works
- [x] Manual: list and detail views work
- [x] Manual: Save/Cancel + toast on ticket detail
- [x] Manual: admin role change on `/dashboard/users`
- [x] Manual: role-change mid-session syncs permissions (`403` + toast)
- [x] Database seed runs on clean DB (`npm run db:seed`)

**Test accounts:** `admin@test.com`, `agent@test.com`, `user@test.com` / `password123`

## Screenshots / Demos

<!-- Add before submission if required:
- Login → ticket list
- Ticket detail with Save/Cancel
- Invalid status transition error toast
- Admin Users page with role change
-->

## Notes for Reviewers

### Intentional MVP tradeoffs (deferred — see [review-fixes.md](review-fixes.md))
- Title/description immutable after create (use comments for corrections)
- No ticket CSV seed — fresh DB has 0 tickets; create via UI for search/pagination demos
- `createdBy`/`updatedBy` on detail only, not list table
- Comment pagination not implemented — all comments load with ticket detail
- `handleCreate` on list page lacks try/catch (low severity)

### Areas to focus review on
- **RBAC enforcement** — server-side on every route; client mirrors for UX only
- **State machine** — `StateMachineService` is single source of truth; 25 Jest tests cover transitions
- **Permission sync** — `403` triggers `/api/auth/me` re-fetch so UI updates when admin changes roles mid-session
- **Auth security** — refresh token in HttpOnly cookie; `passwordHash` never in JSON

### Dev-only behavior
- `GET /api/tickets/:id` may appear twice in Network tab during `npm run dev` (React Strict Mode) — not a production issue
