# Acceptance Criteria

> Last updated: 2026-07-23

Testable conditions that define "done". Mark `[x]` when implemented **and** tested.

Derived from [business-requirement_given.md](business-requirement_given.md) and [decisions-notes.md](decisions-notes.md).

## Authentication

- [x] User can register with name, email, password — verified by `npm run test:auth`
- [x] User can log in and receive `accessToken` + HttpOnly refresh cookie — verified by `npm run test:auth`
- [x] User can refresh session (`POST /api/auth/refresh`) and receive new `accessToken` — verified by `npm run test:auth`
- [x] User can log out (`POST /api/auth/logout`) — cookie cleared, refresh hash removed — verified by `npm run test:auth`
- [ ] Unauthenticated requests to ticket APIs return `401` — Phase 2 (no ticket routes yet)
- [ ] Expired access token returns `401` (client must call refresh) — Phase 2
- [x] 100+ users seeded from CSV — `npm run db:seed` (105 users)

## Ticket Management

- [ ] User can create a ticket via UI with required title (≤150) and description (≤2000)
- [ ] New ticket has `status=OPEN`, `priority=MEDIUM`, `assignedTo=null`
- [ ] User can view paginated ticket list from database
- [ ] List defaults to `updatedAt` descending
- [ ] User can filter list by status
- [ ] User can keyword-search tickets (id, title, description)
- [ ] User can open ticket detail view with comments
- [ ] User can update `priority`, `status`, and `assignedTo`
- [ ] User **cannot** update `title` or `description` after creation (API returns `400`)
- [ ] User can add comments to a ticket (max 2000 chars)
- [ ] API rejects comment with empty message or > 2000 chars
- [ ] Comment add/remove updates ticket `updatedAt` and `updatedBy`

## Status State Machine

- [ ] `OPEN` → `IN_PROGRESS` succeeds
- [ ] `OPEN` → `CANCELLED` succeeds
- [ ] `IN_PROGRESS` → `RESOLVED` succeeds
- [ ] `IN_PROGRESS` → `CANCELLED` succeeds
- [ ] `RESOLVED` → `CLOSED` succeeds
- [ ] Invalid transitions rejected by backend with `400`
- [ ] UI shows clear error for invalid status change
- [ ] State-machine integration tests pass

## Data & Persistence

- [ ] Tickets and comments persist across app restarts (MongoDB)
- [ ] Schema matches [data-model.md](data-model.md)
- [x] Seed data loads successfully — `npm run db:seed` (105 users)

## API

- [ ] All MVP endpoints in [api-contract.md](api-contract.md) implemented
- [ ] `GET /api/tickets` supports `page`, `limit`, `sort`, `status`, `search`
- [ ] Backend validation prevents invalid records
- [x] Passwords hashed with bcrypt + `ENV_SECRET_KEY`; not stored in plain text — seed + register
- [x] `passwordHash` never exposed in API responses — verified by `npm run test:auth`

## UI

- [ ] Routes per [ui-flow.md](ui-flow.md) implemented
- [ ] Meaningful error states shown for API failures
- [ ] Loading, empty, and error states on list and detail

## Quality

- [x] Phase 1 auth tests pass — `npm run test:auth` (see [test-results.md](test-results.md))
- [ ] State-machine integration tests pass (mandatory) — Phase 5
- [ ] README setup instructions work on clean environment
- [ ] No critical open issues in [code-review-notes.md](code-review-notes.md)
- [ ] No secrets committed to repo (`ENV_SECRET_KEY`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` in env only)

## Out of Scope (MVP) — Do Not Block Sign-off

- [ ] Project-scoped multi-tenancy
- [ ] Role-based permissions for status/assignee
- [ ] Filter by priority or assignee on list
- [ ] Title/description edit after create
- [ ] `ENV_SECRET_KEY` rotation / AWS SSM Parameter Store
- [ ] File attachments on tickets and comments (max 3 MB; doc types only)
- [ ] Swagger, Docker, CI

## Notes

Link test cases and PRs here as work progresses.
