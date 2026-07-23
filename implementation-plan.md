# Implementation Plan

> Last updated: 2026-07-23 (Phase 6 delivery complete)

Based on [requirements-analysis.md](requirements-analysis.md) and [decisions-notes.md](decisions-notes.md).

## Milestones

| # | Milestone | Status | Notes |
|---|-----------|--------|-------|
| 1 | Planning & documentation | **Complete** | Requirements, decisions, API contract, data model |
| 2 | Project setup (Next.js + MongoDB) | **Complete** | Phase 1 foundation |
| 3 | Auth + user seed (CSV) | **Complete** | Dual-token auth + 105 users |
| 3.5 | RBAC module | **Complete** | Permission → Role → User; ticket + user APIs |
| 4 | Ticket API + state machine | **Complete** | Core backend with RBAC |
| 5 | Comments API + audit trail | **Complete** | CommentService, POST/DELETE routes, smoke tests |
| 6 | UI (list, detail, auth) | **Complete** | Dashboard, auth pages, explicit Save + toast feedback |
| 7 | Integration tests | **Complete** | Jest: 44 tests (14 unit + 30 integration); 89 total with smoke |
| 8 | Review, fixes & delivery | **Complete** | Self-review, PR description, reflection, AI summary |

## Step-by-Step Plan

### Phase 0: Planning ✅

- [x] Scaffold repository structure
- [x] Add [business-requirement_given.md](business-requirement_given.md)
- [x] Write [decisions-notes.md](decisions-notes.md)
- [x] Complete [requirements-analysis.md](requirements-analysis.md)
- [x] Define [api-contract.md](api-contract.md), [data-model.md](data-model.md), [ui-flow.md](ui-flow.md)
- [x] **Review and approve decisions** — approved 2026-07-23 (see [decisions-notes.md](decisions-notes.md))

### Phase 1: Foundation ✅

Detailed step-by-step plan: [docs/phase1-foundation.md](docs/phase1-foundation.md)

- [x] Initialize Next.js project (App Router, **JavaScript** — no TypeScript)
- [x] Docker MongoDB + environment setup — [database/setup-notes.md](database/setup-notes.md)
- [x] `lib/db/connect.js` — Mongoose singleton
- [x] Mongoose models (User with `refreshTokens[]`, Ticket, Comment)
- [x] Auth helpers: `password.js`, `tokens.js`, `refreshToken.js`, `cookies.js`, `middleware.js`
- [x] Auth routes: `POST /api/auth/register`, `/login`, `/refresh`, `/logout`
- [x] `GET /api/health` — DB connectivity check
- [x] CSV seed script for 100+ users — [database/seed-data/](database/seed-data/)

### Pre-Phase 2: Doc & schema sync ✅

Complete [before_phase_2_check.md](before_phase_2_check.md) before starting ticket APIs.

- [x] Create `before_phase_2_check.md` gate checklist
- [x] Point docs to `lib/models/` as schema source of truth
- [x] Clarify `database/schema-or-migrations/` (Mongoose, not SQL migrations)

### Phase 1.5: RBAC ✅

- [x] Permission, Role models; User.role → ObjectId ref
- [x] Constants: `lib/constants/permissions.js`, `roles.js`
- [x] Idempotent seed: `scripts/seed-rbac.mjs` (`npm run db:seed:rbac`)
- [x] Authorization: `withPermission`, `resolveAuthUser`, permission helpers
- [x] `GET /api/auth/me` — user + role + permissions for frontend
- [x] User management APIs (`user.manage`)
- [x] Frontend: `AuthContext`, `PermissionGate`, client permission helpers
- [x] RBAC smoke tests: `npm run test:rbac` (17 passed)

### Phase 2: Backend — Tickets ✅

> Prerequisite: [before_phase_2_check.md](before_phase_2_check.md) signed off.

- [x] `StateMachineService` with transition rules
- [x] `TicketService` — create, list (paginated/search/filter), get, patch, delete
- [x] `GET /api/tickets` with query params
- [x] `POST /api/tickets` — validation (title, description required)
- [x] `GET /api/tickets/:id`
- [x] `PATCH /api/tickets/:id` — priority, status, assignedTo only; RBAC ownership check
- [x] `DELETE /api/tickets/:id` — requires `ticket.delete`
- [x] Audit trail on all updates

### Phase 3: Backend — Comments

- [x] `CommentService` — add, delete
- [x] `POST /api/tickets/:id/comments`
- [x] `DELETE /api/tickets/:id/comments/:commentId`
- [x] Bump parent ticket audit on comment changes

### Phase 4: Frontend ✅

- [x] Auth pages: `/login`, `/register`
- [x] Ticket list: `/dashboard/tickets` (search, filter, pagination)
- [x] Ticket detail: `/dashboard/tickets/[id]` (Save/Cancel for fields, comments)
- [x] Create ticket form (modal)
- [x] Error states for invalid transitions and validation
- [x] Toast feedback on ticket save (`ToastContext`)
- [x] `GET /api/users/assignees` for assignee picker

Plan: [docs/phase_4_frontend.md](docs/phase_4_frontend.md)

### Phase 5: Testing & Quality ✅

- [x] Phase 1 auth smoke tests — `scripts/test-auth.mjs` (`npm run test:auth`)
- [x] Full test orchestrator — `scripts/test-all.mjs` (`npm run test:all`)
- [x] State-machine unit tests — `tests/unit/stateMachine.test.js` (14 tests)
- [x] State-machine API integration tests — `tests/integration/state-machine-api.test.js`
- [x] Tickets API integration tests — `tests/integration/tickets-api.test.js` (auth, validation, list)
- [x] Jest suite — `npm test` (44 tests total)
- [x] Self-review — [code-review-notes.md](code-review-notes.md)
- [x] Fixes — [review-fixes.md](review-fixes.md) (2 fixed, 6 deferred)

### Phase 6: Delivery

- [x] Update [README.md](README.md) with setup instructions
- [x] Self-review and QA scenarios — [code-review-notes.md](code-review-notes.md), [test-strategy.md](test-strategy.md)
- [x] Write [pr-description.md](pr-description.md)
- [x] Write [reflection.md](reflection.md)
- [x] Complete [final-ai-usage-summary.md](final-ai-usage-summary.md)

## Parked After Code Review (post-MVP polish)

Items discussed during self-review; deferred intentionally. See [review-fixes.md](review-fixes.md).

| Item | Notes |
|------|-------|
| Create-ticket error handling | `handleCreate` in `app/dashboard/tickets/page.js` — no try/catch |
| Audit fields on list | `createdBy`/`updatedBy` on detail only today |
| Ticket seed script | `users.csv` seeds; no `tickets.csv` — create tickets manually for search/pagination demos |
| Comment pagination | All comments in one `GET /api/tickets/:id` |
| Pagination label | `Pagination.jsx` hardcodes "tickets" on Users page |
| Double detail fetch (dev) | React Strict Mode + `loadTicket` deps — harmless in prod |

## Future Phases (Post-MVP)

- Project-scoped multi-tenancy (`Project`, `ProjectMember`, `projectId`)
- Filter by priority and assignee on list API
- File attachments on tickets and comments (max 3 MB; `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls`)
- Swagger/OpenAPI, Docker, CI

### Phase 8 — Attachments (post-MVP)

- [ ] `Attachment` model and storage backend (S3 / GridFS / TBD)
- [ ] Upload endpoints for tickets and comments (`multipart/form-data`)
- [ ] Download endpoint with auth + access check
- [ ] Server validation: size ≤ 3 MB, allowed types, filename sanitization
- [ ] UI: upload on ticket detail and comment form
- [ ] Audit: upload/delete bumps parent ticket `updatedAt` / `updatedBy`

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| State machine complexity | High — core requirement | Dedicated service + integration tests first |
| Scope creep (auth, projects) | Timeline | Strict MVP boundary in [decisions-notes.md](decisions-notes.md) |
| MongoDB setup issues | Blocks development | Document in setup-notes; use Atlas or local Docker |
| Immutable title/desc confusion | UX complaints | Clear UI copy; comments for corrections |

## Dependencies

- Node.js 18+
- MongoDB (local or Atlas)
- Decisions review approval before Phase 1 — **approved 2026-07-23**

## Related Documents

- [decisions-notes.md](decisions-notes.md)
- [acceptance-criteria.md](acceptance-criteria.md)
- [test-strategy.md](test-strategy.md)
