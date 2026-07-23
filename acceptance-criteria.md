# Acceptance Criteria

> Last updated: 2026-07-23 (Phase 4 UI)

Testable conditions that define "done". Mark `[x]` when implemented **and** tested.

Derived from [business-requirement_given.md](business-requirement_given.md) and [decisions-notes.md](decisions-notes.md).

## Authentication

- [x] User can register with name, email, password — `npm run test:auth`, UI `/register`
- [x] User can log in and receive `accessToken` + HttpOnly refresh cookie — `npm run test:auth`, UI `/login`
- [x] User can refresh session (`POST /api/auth/refresh`) — `npm run test:auth`
- [x] User can log out (`POST /api/auth/logout`) — `npm run test:auth`, dashboard nav
- [x] Login returns `role` object and `permissions` array — `npm run test:auth`, `test:rbac`
- [ ] Unauthenticated requests to ticket APIs return `401` — API implemented; dedicated smoke test pending
- [ ] Expired access token returns `401` — not smoke-tested yet
- [x] 100+ users seeded from CSV — `npm run db:seed` (105 users; 1 ADMIN, rest AGENT/USER)

## RBAC

- [x] Permission → Role → User hierarchy implemented — see [data-model.md](data-model.md)
- [x] Permissions loaded from DB per request (not in JWT) — `lib/auth/resolveAuthUser.js`
- [x] ADMIN / AGENT / USER roles with correct permission sets — `npm run test:rbac`
- [x] `ticket.update.own` vs `ticket.update.any` ownership enforced — `npm run test:rbac`
- [x] User management requires `user.manage` — `npm run test:rbac`
- [x] Frontend `AuthContext` + `PermissionGate` + dashboard UI — implemented

## Ticket Management (API)

- [x] User can create a ticket via UI — `/dashboard/tickets` create modal
- [x] User can create a ticket via API — `npm run test:rbac`
- [ ] New ticket defaults: `OPEN`, `MEDIUM`, `assignedTo=null` — implemented; not smoke-tested
- [x] User can view paginated ticket list via API — `npm run test:rbac`
- [x] User can view paginated ticket list via UI — `/dashboard/tickets`
- [ ] List defaults to `updatedAt` descending — API default; UI uses `sort=desc`; not smoke-tested
- [ ] Filter by status, keyword search — API + UI implemented; not smoke-tested
- [x] User can open ticket detail view with comments — `/dashboard/tickets/[id]`
- [x] User can update `priority`, `status`, `assignedTo` via API (with RBAC) — `npm run test:rbac`
- [x] User can update ticket fields via UI with explicit **Save changes** — detail page
- [ ] User **cannot** update `title` or `description` after creation — implemented; not smoke-tested
- [x] User can add comments — `npm run test:comments`, UI comment form
- [x] Comment validation and audit bump — `npm run test:comments`

## Status State Machine

- [ ] Valid transitions succeed — implemented in `stateMachine.js`; Jest tests pending (Phase 5)
- [ ] Invalid transitions rejected with `400` — Jest tests pending
- [x] UI shows clear error for invalid status change — toast + inline error on detail page
- [ ] State-machine integration tests pass — Phase 5

## Data & Persistence

- [x] Tickets persist in MongoDB — verified via `test:rbac`
- [x] Schema matches [data-model.md](data-model.md) — Permission, Role, User, Ticket, Comment
- [x] Seed data loads successfully — `npm run db:seed`

## API

- [x] All MVP endpoints in [api-contract.md](api-contract.md) implemented
- [ ] `GET /api/tickets` supports `page`, `limit`, `sort`, `status`, `search` — implemented; not fully tested
- [x] `GET /api/users/assignees` for assignee picker — `ticket.view`
- [x] Backend RBAC validation on ticket and user routes — `npm run test:rbac`
- [x] Passwords hashed with bcrypt + `ENV_SECRET_KEY` — seed + register
- [x] `passwordHash` never exposed in API responses — `npm run test:auth`

## UI

- [x] Routes per [ui-flow.md](ui-flow.md) implemented
- [x] Meaningful error states shown for API failures (inline + toast)
- [x] Loading, empty, and error states on list and detail
- [x] Ticket field updates require explicit Save (not auto-save on dropdown change)
- [x] Toast feedback while saving ticket (`Saving…` / success / error)

## Quality

- [x] Auth smoke tests pass — `npm run test:auth` (13/13)
- [x] RBAC smoke tests pass — `npm run test:rbac` (17/17)
- [x] Comment smoke tests pass — `npm run test:comments` (10/10)
- [x] Full test run passes — `npm run test:all` (40/40)
- [ ] State-machine Jest integration tests pass — Phase 5
- [ ] README setup instructions work on clean environment
- [ ] No secrets committed to repo

## Out of Scope (MVP) — Do Not Block Sign-off

- [ ] Project-scoped multi-tenancy
- [ ] Filter by priority or assignee on list
- [ ] Title/description edit after create
- [ ] `ENV_SECRET_KEY` rotation / AWS SSM
- [ ] File attachments
- [ ] Swagger, Docker CI pipeline

## Notes

- RBAC prompt archived in [ai-prompts/rbac-implementation.md](ai-prompts/rbac-implementation.md)
- Phase 4 UI: [docs/phase_4_frontend.md](docs/phase_4_frontend.md)
- Latest results: [test-results.md](test-results.md)
