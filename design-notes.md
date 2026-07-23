# Design Notes

> Last updated: 2026-07-23

High-level architecture and technical design. Decisions log: [decisions-notes.md](decisions-notes.md).

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js App                          │
│  ┌──────────────────┐    ┌──────────────────────────┐  │
│  │  React UI        │    │  API Routes (/api/*)      │  │
│  │  - /dashboard/   │───►│  - auth                   │  │
│  │    tickets       │    │  - tickets                │  │
│  │  - /login        │    │  - comments               │  │
│  └──────────────────┘    └───────────┬──────────────┘  │
│                                       │                 │
│                          ┌────────────▼──────────────┐  │
│                          │  Service Layer             │  │
│                          │  - TicketService           │  │
│                          │  - StateMachineService     │  │
│                          │  - CommentService          │  │
│                          └────────────┬──────────────┘  │
└───────────────────────────────────────┼─────────────────┘
                                        │
                             ┌──────────▼──────────┐
                             │      MongoDB         │
                             │  users, tickets,     │
                             │  comments            │
                             └─────────────────────┘
```

## Key Decisions

| Decision | Choice | Rationale | Alternatives Considered |
|----------|--------|-----------|-------------------------|
| Full-stack framework | Next.js App Router | UI + API in one repo; good for ticket list/detail pages | Separate React + Express |
| Language | JavaScript | Team preference; simpler MVP scaffold | TypeScript |
| Database | MongoDB | Flexible schema; scales for users/tickets/comments | PostgreSQL, SQLite |
| API style | REST via Next.js API Routes | Simple, matches assessment; easy to test | GraphQL, tRPC |
| Title/description updates | Immutable after create | Clarified requirement; comments for corrections | Allow PATCH on title/desc |
| List API | Paginated with search/filter | Core requirement; supports large datasets | Simple unpaginated list |
| Project scoping | Deferred | Reduces MVP complexity | Build now with Project entity |
| Auth | Register + login; bcrypt + `ENV_SECRET_KEY` pepper | Supports multi-user demo; secrets from env | Seeded users only (brief minimum) |
| Password secrets | `ENV_SECRET_KEY` + `JWT_SECRET` from env | Pepper hardens hashes; JWT for sessions | Plain bcrypt only |

## Component Boundaries

### Frontend (`app/` or `src/app/`)

| Route | Component responsibility |
|-------|-------------------------|
| `/login`, `/register` | Auth forms |
| `/dashboard/tickets` | Paginated list, search, status filter |
| `/dashboard/tickets/[id]` | Detail: read-only title/desc; inline status/assignee/priority; comments |

**State:** Server components where possible; client components for forms and interactive filters.

### Backend (`app/api/`)

| Route group | Responsibility |
|-------------|----------------|
| `/api/auth/*` | Register, login, session/JWT |
| `/api/tickets` | List (paginated), create |
| `/api/tickets/[id]` | Get, patch (priority/status/assignedTo only) |
| `/api/tickets/[id]/comments` | List, create comments |

**Middleware:** `requireAuth` on all ticket/comment routes.

### Service Layer

Centralize business logic (important for future project scoping):

- `TicketService` — CRUD, list with filters, audit updates
- `StateMachineService` — validate transitions; single source of truth
- `CommentService` — add/delete comments; bump parent ticket audit
- `PasswordService` (or `lib/auth/password.js`) — `hashPassword()`, `verifyPassword()` using bcrypt + `ENV_SECRET_KEY`

### Database

MongoDB collections: `users`, `tickets`, `comments`. See [data-model.md](data-model.md).

## Cross-Cutting Concerns

### Error Handling

```
MongoDB → Service (throw AppError) → API Route (map to HTTP) → UI (toast/inline)
```

| HTTP | When |
|------|------|
| `400` | Validation failure, invalid state transition, title/desc in PATCH |
| `401` | Unauthenticated |
| `404` | Ticket/comment not found |
| `500` | Unexpected server error |

Error body: `{ "error": string, "details"?: object }`

### Validation

| Layer | What |
|-------|------|
| API route | Parse query params, auth check, reject unknown fields |
| Service | Business rules, state machine, field lengths |
| Mongoose schema | Types, enums, max lengths, required fields |

Field length limits: title 150, description 2000, comment message 2000.

Client-side validation for UX only — never trust client.

### Password Hashing

```text
Register / seed:
  passwordHash = bcrypt(plainPassword + ENV_SECRET_KEY, BCRYPT_ROUNDS)

Login:
  bcrypt.compare(plainPassword + ENV_SECRET_KEY, user.passwordHash)

JWT (separate secret):
  token = sign({ userId }, JWT_SECRET)
```

| Secret | Stored in DB? | Purpose |
|--------|---------------|---------|
| `ENV_SECRET_KEY` | **No** — env only | Password pepper |
| `JWT_SECRET` | **No** — env only | Token signing |
| `passwordHash` | Yes (User doc) | bcrypt output |

**Future rotation:** Dual-pepper (`ENV_SECRET_KEY` + `ENV_SECRET_KEY_PREVIOUS`), re-hash on login; secrets from AWS SSM Parameter Store. Not in MVP — see [decisions-notes.md](decisions-notes.md).

### Authentication / Authorization

- **MVP:** Register + login; JWT (library TBD)
- **Passwords:** bcrypt + `ENV_SECRET_KEY` pepper via shared `hashPassword()` / `verifyPassword()` helpers
- **Protected routes:** All `/api/tickets*` and comment routes require auth
- **Authorization:** All authenticated users equal access in MVP; RBAC deferred
- **Future:** `requireProjectAccess(projectId)` when project scoping added

### Audit Trail

On every ticket-changing action, set `updatedBy = currentUser.id` and `updatedAt = now()`.

Triggers: status change, assignee change, priority change, comment add/remove.

## State Machine Design

Implemented in `StateMachineService` — not duplicated in routes or UI.

```javascript
const ALLOWED_TRANSITIONS = {
  OPEN: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['RESOLVED', 'CANCELLED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
};
```

UI may disable invalid options, but backend always validates.

## List API Design

`GET /api/tickets?page=1&limit=20&sort=desc&status=OPEN&search=keyword`

- MongoDB query built from params
- Index on `{ updatedAt: -1 }` and `{ status: 1, updatedAt: -1 }`
- Text search on title/description (regex or text index)

**Future upgrade:** Add `projectId` filter; per-project pepper from AWS SSM when multi-tenancy added.

## Tradeoffs

| Optimized for | Deferred |
|---------------|----------|
| Core acceptance criteria delivery | Project multi-tenancy |
| Backend-enforced state machine | Role-based permissions |
| Simple auth + CSV seed | Full user management UI |
| Paginated search/filter list | Priority/assignee filters |
| Immutable title/description | Edit-after-create workflow |
| Env-based secrets (simple) | AWS SSM + pepper rotation |
| Text-only tickets/comments | File attachments (3 MB, doc types) |

## Future Upgrade Notes

**Project scoping:** Add `projectId` to tickets; `ProjectMember` collection; filter all queries by user's projects. Service layer pattern above makes this a contained change.

**Attachments:** `Attachment` entity linked to tickets and comments; `multipart/form-data` upload; max 3 MB; `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls`; storage TBD (S3/GridFS); upload/delete bumps ticket audit. See [decisions-notes.md](decisions-notes.md#future-attachments).

## Related Documents

- [decisions-notes.md](decisions-notes.md)
- [requirements-analysis.md](requirements-analysis.md)
- [api-contract.md](api-contract.md)
- [data-model.md](data-model.md)
- [ui-flow.md](ui-flow.md)
