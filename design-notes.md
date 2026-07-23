# Design Notes

> Last updated: 2026-07-23 (Phase 6 complete)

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
| Auth | Register + login + refresh + logout; dual JWT (access + refresh) | Supports multi-user demo; HttpOnly refresh cookie; secrets from env | Seeded users only (brief minimum) |
| Password secrets | `ENV_SECRET_KEY` + separate access/refresh JWT secrets | Pepper hardens password and refresh hashes; short-lived access token | Plain bcrypt only; single long-lived JWT |

## Component Boundaries

### Frontend (`app/` or `src/app/`)

| Route | Component responsibility |
|-------|-------------------------|
| `/login`, `/register` | Auth forms |
| `/dashboard/tickets` | Paginated list, search, status filter |
| `/dashboard/tickets/[id]` | Detail: read-only title/desc; draft status/assignee/priority + **Save changes**; comments; toast on save |
| `/dashboard/users` | Admin only: list users, change role with Save/Cancel + toast |

**Client infrastructure:** `AuthContext` (`apiFetch` with refresh retry; on `403` re-fetches `/api/auth/me` to sync role/permissions), `ToastContext`, `RequireAuth`, `PermissionGate`, `lib/api/client.js`, `lib/auth/clientTicketHelpers.js`.

**State:** Client components for all interactive UI; data fetched via authenticated `apiFetch`.

### Backend (`app/api/`)

| Route group | Responsibility |
|-------------|----------------|
| `/api/auth/*` | Register, login, refresh, logout, me |
| `/api/tickets` | List (paginated), create |
| `/api/tickets/[id]` | Get, patch (priority/status/assignedTo only) |
| `/api/tickets/[id]/comments` | Create comments |
| `/api/tickets/[id]/comments/[commentId]` | Delete comments |
| `/api/users/assignees` | Assignee picker list (`ticket.view`) |
| `/api/users`, `/api/users/:id` | User list and role PATCH (`user.manage`) |
| `/api/roles` | Role list for admin dropdown (`user.manage`) |

**Middleware:** `requireAuth` on all ticket/comment routes.

### Service Layer

Centralize business logic (important for future project scoping):

- `TicketService` — CRUD, list with filters, audit updates
- `StateMachineService` — validate transitions; single source of truth
- `CommentService` — add/delete comments; bump parent ticket audit
- `PasswordService` (or `lib/auth/password.js`) — `hashPassword()`, `verifyPassword()` using bcrypt + `ENV_SECRET_KEY`
- `lib/auth/tokens.js` — `generateAccessToken`, `generateRefreshToken`, `verifyAccessToken`, `verifyRefreshToken`
- `lib/auth/refreshToken.js` — hash/store/verify/remove refresh token entries on User
- `lib/auth/cookies.js` — set/clear HttpOnly refresh cookie
- `lib/auth/middleware.js` — `requireAuth()` validates access token only; expired → 401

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

Access token (15 min):
  jwt.sign({ userId, roleId, type: 'access' }, ACCESS_TOKEN_SECRET)
  // Permissions NOT in JWT — loaded from DB via Role populate per request

Refresh token (30 days):
  jwt.sign({ userId, type: 'refresh', jti }, REFRESH_TOKEN_SECRET)
  → bcrypt hash stored in User.refreshTokens[]; plain token in HttpOnly cookie only
```

| Secret | Stored in DB? | Purpose |
|--------|---------------|---------|
| `ENV_SECRET_KEY` | **No** — env only | Password pepper; refresh-token hash pepper |
| `ACCESS_TOKEN_SECRET` | **No** — env only | Access JWT signing |
| `REFRESH_TOKEN_SECRET` | **No** — env only | Refresh JWT signing |
| `passwordHash` | Yes (User doc) | bcrypt output |
| `refreshTokens[].tokenHash` | Yes (User doc) | bcrypt hash of refresh JWT — never plain token |

**Future rotation:** Dual-pepper (`ENV_SECRET_KEY` + `ENV_SECRET_KEY_PREVIOUS`), re-hash on login; secrets from AWS SSM Parameter Store. Not in MVP — see [decisions-notes.md](decisions-notes.md).

### Authentication / Authorization

- **Auth:** Register + login + refresh + logout; dual JWT via `jsonwebtoken`
- **Access token:** 15 min; `Authorization: Bearer`; payload `{ userId, roleId, type }` only
- **Refresh token:** 30 days; HttpOnly cookie; bcrypt hash in `User.refreshTokens[]`
- **Passwords:** bcrypt + `ENV_SECRET_KEY` pepper
- **RBAC:** Permission → Role → User; `withPermission(handler, permission)` on API routes
- **Permission resolution:** `resolveAuthUser()` loads user → role → permissions from DB on each request
- **Ownership:** `canUpdateTicket()` — `ticket.update.any` OR (`ticket.update.own` + `createdBy` match)
- **Frontend:** `AuthContext` exposes `permissions`, `can()`, `canAny()`, `canAll()`; `PermissionGate` for UI
- **Future:** Project-scoped `requireProjectAccess(projectId)`

### Audit Trail

On every ticket-changing action, set `updatedBy = currentUser.id` and `updatedAt = now()`.

Triggers: status change, assignee change, priority change, comment add/remove.

**UI display (code review 2026-07-23):** Audit fields shown on ticket detail (`TicketMeta.jsx`) only — not on list table. User model has no audit fields.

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
| Backend-enforced state machine | Full user management UI (create/delete) |
| RBAC (Permission → Role → User) | Priority/assignee list filters |
| Admin role-change UI (`/dashboard/users`) | Create/delete user UI |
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
