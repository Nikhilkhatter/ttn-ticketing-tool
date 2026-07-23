# Requirements Analysis

> Last updated: 2026-07-23 (Phase 6 complete — RBAC + UI + tests)

Derived from [business-requirement_given.md](business-requirement_given.md) with clarifications in [decisions-notes.md](decisions-notes.md).

## Problem Statement

Internal support teams need a web application to create, track, assign, and resolve support tickets through a defined lifecycle. Users must be able to comment on tickets, search and filter the ticket list, and change status only through valid workflow transitions. All data must persist across application restarts.

## Users & Roles

| Role | Description | Key Actions (MVP) |
|------|-------------|-------------------|
| **ADMIN** | Full access | All ticket actions, user management, delete tickets |
| **AGENT** | Support handler | Create/view tickets; update own tickets (status, priority, assignee) |
| **USER** | Standard user | Create/view tickets; comment; cannot PATCH ticket fields |
| **Seeded User** | 105 users from CSV | Assignee picker + demo data (`ADMIN` / `AGENT` / `USER`) |

**Note:** RBAC implemented — Permission → Role → User. See [data-model.md](data-model.md) and `npm run test:rbac`.

## Functional Requirements

### Must Have (MVP / Core)

| ID | Requirement |
|----|-------------|
| FR-01 | User can register and log in |
| FR-01a | User can refresh session via HttpOnly cookie (`POST /api/auth/refresh`) |
| FR-01b | User can log out (`POST /api/auth/logout`) — clears refresh cookie and DB hash |
| FR-02 | User can create a ticket with **required** title (≤150 chars) and description (≤2000 chars) |
| FR-03 | New tickets have `status = OPEN`, `priority = MEDIUM` (default), `assignedTo = null` |
| FR-04 | User can view paginated ticket list sorted by `updatedAt` descending |
| FR-05 | User can filter tickets by `status` |
| FR-06 | User can keyword-search tickets (id, title, description) |
| FR-07 | User can open a ticket detail view with full ticket data and comments |
| FR-08 | User can update ticket `priority`, `status`, and `assignedTo` |
| FR-09 | User **cannot** update `title` or `description` after creation |
| FR-10 | User can add comments to a ticket (max 2000 chars; corrections/clarifications via comments) |
| FR-11 | Status changes follow enforced state machine; invalid transitions rejected by backend |
| FR-12 | Backend validates all input; returns meaningful errors |
| FR-13 | UI displays meaningful error states for API failures |
| FR-14 | All data persists in MongoDB across restarts |
| FR-15 | Ticket audit: `createdBy`, `createdAt`, `updatedBy`, `updatedAt` maintained |
| FR-16 | Comment add/remove updates parent ticket `updatedAt` and `updatedBy` |
| FR-17 | Integration tests prove state-machine rules (valid succeed, invalid rejected) |
| FR-18 | Seed 100+ users from CSV before MVP demo |
| FR-19 | Passwords hashed with bcrypt + `ENV_SECRET_KEY` pepper; never stored in plain text |
| FR-20 | Comment delete with audit bump — `npm run test:comments` |
| FR-21 | Assignee picker populated from users — UI + `GET /api/users/assignees` |
| FR-23 | Role-based permissions (ADMIN / AGENT / USER) — `npm run test:rbac` (22 tests) |
| FR-24 | Admin can change user roles via UI — `/dashboard/users`, `GET /api/roles` |
| FR-25 | Client syncs permissions on `403` without logout — mid-session role change UX |

### Should Have

All original Should Have items (FR-20, FR-21) are implemented — see Must Have above.

### Could Have / Out of Scope (MVP)

| ID | Item |
|----|------|
| FR-22 | Project-scoped multi-tenancy — see [decisions-notes.md](decisions-notes.md#future-project-scoped-multi-tenancy) |
| FR-26 | Filter by priority or assignee on list API |
| FR-27 | Swagger / OpenAPI documentation |
| FR-28 | Docker setup, CI workflow |
| FR-29 | Title/description editing after create |
| FR-30 | `ENV_SECRET_KEY` rotation and AWS SSM Parameter Store — see [decisions-notes.md](decisions-notes.md#future-secret-management--pepper-rotation) |
| FR-31 | File attachments on tickets and comments (max 3 MB; `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls`) — see [decisions-notes.md](decisions-notes.md#future-attachments) |

## Status State Machine

```
OPEN ──────────► IN_PROGRESS ──────► RESOLVED ──────► CLOSED
  │                    │
  └──────► CANCELLED ◄─┘
```

| From | Allowed To |
|------|------------|
| `OPEN` | `IN_PROGRESS`, `CANCELLED` |
| `IN_PROGRESS` | `RESOLVED`, `CANCELLED` |
| `RESOLVED` | `CLOSED` |

Terminal states: `CLOSED`, `CANCELLED` — no further transitions.

## Non-Functional Requirements

| Category | Requirement |
|----------|-------------|
| **Reliability** | Data persists across app restarts (MongoDB) |
| **Validation** | Server-side validation on all write operations |
| **Usability** | Clear error messages; invalid status transitions explained in UI |
| **Testability** | State-machine integration tests mandatory |
| **Security** | No secrets in repo; passwords hashed with bcrypt + `ENV_SECRET_KEY`; dual JWT (`ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`); refresh hashes in DB only |
| **Performance** | Paginated list API; default `limit=20` |
| **Maintainability** | Follow required repo structure; docs stay aligned |

## Tech Stack

| Layer | Technology |
|-------|------------|
| Language | JavaScript (no TypeScript for MVP) |
| Framework | Next.js (App Router) |
| API | Next.js API Routes |
| Database | MongoDB (Mongoose) |
| Auth | Register + Login + Refresh + Logout; dual JWT (15m access + 30d refresh cookie); bcrypt + `ENV_SECRET_KEY` |

See [design-notes.md](design-notes.md) and [decisions-notes.md](decisions-notes.md).

## Constraints

- Must satisfy Core acceptance criteria in [business-requirement_given.md](business-requirement_given.md)
- Must follow required repository structure
- State machine enforced in **backend**, not UI only
- Title/description immutable after create
- Search + status filter required for Core sign-off

## Assumptions

1. Single global ticket pool for MVP (no project scoping).
2. **RBAC enforced** — ADMIN, AGENT, and USER have different permissions; not equal access.
3. `assignedTo` may be `null` (unassigned) and can be set/changed via PATCH (with RBAC).
4. Search is case-insensitive regex on **title** and **description**; valid MongoDB ObjectId also matches `_id`. No text index in MVP.
5. Default list sort is `updatedAt` descending.
6. Priority enum: `LOW`, `MEDIUM`, `HIGH`.
7. Status enum: `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `CANCELLED`.
8. 100+ users seeded from CSV before MVP demo.
9. `Comment.message` max 2000 characters (same as ticket description).
10. `ENV_SECRET_KEY`, `ACCESS_TOKEN_SECRET`, and `REFRESH_TOKEN_SECRET` loaded from environment; pepper rotation deferred to future (AWS SSM).
11. File attachments on tickets/comments deferred to post-MVP (max 3 MB; doc types only).

## Open Questions

See [decisions-notes.md](decisions-notes.md#open-items-resolve-during-implementation) — to be resolved during implementation.

## References

- [business-requirement_given.md](business-requirement_given.md) — original assessment brief
- [decisions-notes.md](decisions-notes.md) — decisions and clarifications log
- [acceptance-criteria.md](acceptance-criteria.md) — testable done conditions
- [api-contract.md](api-contract.md) — API specification
- [data-model.md](data-model.md) — data model
- [debugging-notes.md](debugging-notes.md) — bugs investigated and fixed during review
- [code-review-notes.md](code-review-notes.md) — self-review findings
