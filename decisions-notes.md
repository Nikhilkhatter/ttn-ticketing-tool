# Decisions & Requirement Clarifications

> Last updated: 2026-07-23  
> Status: **Approved** — Phases 0–6 complete (Jul 22–23, 2026). All milestones delivered.
This document captures agreed decisions and clarifications derived from [business-requirement_given.md](business-requirement_given.md) and planning discussions. It is the working decision log until implementation starts.

## Related Documents

| Document | Role |
|----------|------|
| [business-requirement_given.md](business-requirement_given.md) | Original assessment brief (immutable source) |
| [requirements-analysis.md](requirements-analysis.md) | Structured analysis derived from brief + decisions |
| [design-notes.md](design-notes.md) | Architecture and technical design |
| [api-contract.md](api-contract.md) | API specification |
| [data-model.md](data-model.md) | MongoDB schema and enums |

---

## Tech Stack (Decided)

| Layer | Choice | Notes |
|-------|--------|-------|
| Language | **JavaScript** | No TypeScript for MVP (`--no-typescript` on Next.js scaffold) |
| Framework | **Next.js** (App Router) | Full-stack: UI + API routes in one project |
| Frontend | Next.js React pages | Ticket list + detail; minimal routes for MVP |
| Backend | Next.js API Routes (`/api/*`) | Server-side logic and DB access |
| Database | **MongoDB** | NoSQL; scales for users, roles, tickets, comments |
| ODM | **Mongoose** | Confirmed for Phase 1 |
| Auth | Register + Login + Refresh + Logout | Dual JWT: 15m access token (Bearer) + 30d refresh token (HttpOnly cookie); bcrypt + `ENV_SECRET_KEY` pepper |
| Testing | Jest + integration tests | State-machine tests mandatory per brief |

---

## Scope: MVP vs Future

### In MVP

- Auth (register, login, refresh, logout) with RBAC
- Seed 100+ dummy users from CSV with role mapping to RBAC roles
- **RBAC:** Permission → Role → User; 6 permissions, 3 roles (ADMIN, AGENT, USER)
- Ticket CRUD with permission enforcement (API)
- User management API (`user.manage`)
- Comments (add and delete with audit bump)
- Status state machine (backend enforced)
- Paginated ticket list with search, status filter, sort by `updatedAt`
- Audit fields: `createdBy`, `createdAt`, `updatedBy`, `updatedAt`
- Backend validation + meaningful UI error states
- State-machine integration tests

### Deferred (Future Upgrade)

| Item | Notes |
|------|-------|
| **Project-scoped multi-tenancy** | `Project` + `ProjectMember` entities; tickets scoped by `projectId`; project switcher UI |
| Filter by priority and assignee | List API supports `status` + `search` in MVP |
| Swagger / OpenAPI | Stretch goal |
| Docker, CI | Stretch goal |
| Title/description edit | **Explicitly not planned** — use comments for corrections |
| **`ENV_SECRET_KEY` rotation** | Dual-pepper + re-hash on login; secrets from AWS SSM Parameter Store |
| **File attachments** | Tickets and comments; max 3 MB; `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls` — see [Future: Attachments](#future-attachments) |

---

## Requirement Clarifications

### Q: Tech stack?

**Decision:** Next.js + MongoDB. API routes talk directly to MongoDB. UI shows ticket listing and individual tickets.

### Q: How does RBAC work?

**Decision:** Permission → Role → User hierarchy (implemented 2026-07-23).

| Layer | Storage | Notes |
|-------|---------|-------|
| Permission | `permissions` collection | `name` unique (e.g. `ticket.create`) |
| Role | `roles` collection | `permissions[]` → Permission ObjectIds |
| User | `users.role` | ObjectId ref to Role — never stores permissions |

- Permissions resolved from DB on every protected request — changes apply without re-login.
- JWT access token: `{ userId, roleId, type }` only — no permissions in token.
- API errors: `{ "error": string }` — `401` unauthorized, `403` permission denied.
- Constants: `lib/constants/permissions.js`, `lib/constants/roles.js`.
- Full spec: [ai-prompts/rbac-implementation.md](ai-prompts/rbac-implementation.md).

### Q: Can `assignedTo` be null?

**Decision:** Yes. On create, `assignedTo` is **`null`** (unassigned). Reassign rules enforced via RBAC: `ticket.update.any` (ADMIN) or `ticket.update.own` (AGENT on own tickets only); USER cannot PATCH ticket fields. Assignee picker: `GET /api/users/assignees` (`ticket.view`).

### Q: Are title and description required?

**Decision:**

| Context | title | description |
|---------|-------|-------------|
| **Create ticket** | Required (max 150 chars) | Required (max 2000 chars) |
| **Update status** | Not required | Not required |
| **Update assignee** | Not required | Not required |
| **Update priority** | Not required | Not required |
| **After creation** | **Immutable** | **Immutable** |

Corrections to title/description must be made via **comments**, not ticket updates.

### Q: Comment max length?

**Decision:** `Comment.message` max **2000** characters — same as ticket `description`. Required on create; empty or over limit → `400`.

### Q: How are passwords stored?

**Decision:** bcrypt with env pepper.

```text
hashInput    = plainPassword + process.env.ENV_SECRET_KEY
passwordHash = bcrypt.hash(hashInput, BCRYPT_ROUNDS)
```

| Secret | Purpose | MVP source |
|--------|---------|------------|
| `ENV_SECRET_KEY` | Pepper for password hashing **and** refresh-token hash pepper | `.env.local` |
| `ACCESS_TOKEN_SECRET` | Sign/verify access JWT (15 min) | `.env.local` |
| `REFRESH_TOKEN_SECRET` | Sign/verify refresh JWT (30 days) | `.env.local` |
| `ACCESS_TOKEN_EXPIRY` | Access token lifetime (default `15m`) | `.env.local` optional |
| `REFRESH_TOKEN_EXPIRY` | Refresh token lifetime (default `30d`) | `.env.local` optional |
| `BCRYPT_ROUNDS` | bcrypt cost factor (default `12`) | `.env.local` optional |

- `passwordHash` stored on User in MongoDB — **never** returned in API responses.
- Register, login, and CSV seed script all use the same `hashPassword()` helper.
- Pepper is **not** stored in the database.

**Rotation:** Not implemented in MVP. See [Future: Secret management & pepper rotation](#future-secret-management--pepper-rotation).

### Q: How does authentication work?

**Decision:** Dual-JWT (access + refresh) — production-ready session model.

| Token | Type | Lifetime | Transport | Storage |
|-------|------|----------|-----------|---------|
| **Access Token** | JWT | 15 minutes | `Authorization: Bearer` header | Client memory only — never in DB |
| **Refresh Token** | JWT | 30 days | HttpOnly, Secure, SameSite cookie (`path=/api/auth`) | bcrypt hash in `User.refreshTokens[]` — never exposed to JS |

**Rules:**

- Middleware validates **access token only**; expired access token → **401** (no auto-refresh in middleware).
- Client calls `POST /api/auth/refresh` on 401; refresh verified by JWT signature **and** matching hash in MongoDB.
- Refresh endpoint **rotates** token: remove old hash, store new hash, set new cookie.
- `POST /api/auth/logout` clears cookie and removes matching refresh hash from DB.
- Register/login return `accessToken` in JSON body; refresh token set via `Set-Cookie` only.

**Helpers:** `lib/auth/tokens.js`, `lib/auth/refreshToken.js`, `lib/auth/cookies.js`, `lib/auth/middleware.js` — see [docs/phase1-foundation.md](docs/phase1-foundation.md).

### Q: Priority values?

**Decision:** Enum `LOW` | `MEDIUM` | `HIGH`. Default on create: `MEDIUM`.

### Q: Status state machine?

**Decision:** Enforce on backend per brief:

| From | To |
|------|-----|
| `OPEN` | `IN_PROGRESS`, `CANCELLED` |
| `IN_PROGRESS` | `RESOLVED`, `CANCELLED` |
| `RESOLVED` | `CLOSED` |

Invalid transitions → `400` with clear error. UI must handle rejection gracefully.

### Q: Search and filter — Core or later?

**Decision:** **In MVP (Core).** List API supports:

```
GET /api/tickets?page=1&limit=20&sort=desc&status=OPEN&search=TKT-1234
```

- Default sort: `updatedAt` descending
- `search`: keyword match on ticket **title** and **description** (case-insensitive `$regex`); valid MongoDB ObjectId also matches `_id`. No text index in MVP.
- `status`: filter by status enum
- Pagination: `page` + `limit`

Filter by priority/assignee — **later**.

### Q: Audit trail?

**Decision:** Every ticket tracks:

| Field | Set when |
|-------|----------|
| `createdBy` | Ticket created |
| `createdAt` | Ticket created |
| `updatedBy` | Any ticket-changing action |
| `updatedAt` | Any ticket-changing action |

**Actions that update `updatedAt` + `updatedBy`:**

- Status change
- Assignee change
- Priority change
- Comment added
- Comment removed

### Q: Project-specific access for multiple users?

**Decision:** **Deferred to future upgrade.** MVP uses a single global ticket pool. All authenticated users access the same data. Design should centralize data access to ease adding `projectId` later. See [Future: Project-Scoped Multi-Tenancy](#future-project-scoped-multi-tenancy).

### Q: Attachments on tickets and comments?

**Decision:** **Deferred to post-MVP.** MVP is text-only for tickets and comments.

| Rule | Value |
|------|-------|
| Applies to | Tickets **and** comments |
| Max file size | **3 MB** per file |
| Allowed extensions | `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls` |
| Allowed MIME types | `text/plain`, `text/markdown`, `application/pdf`, `text/csv`, `application/csv`, Excel MIME types |
| Excluded | Executables, archives (`.exe`, `.js`, `.html`, `.zip`, etc.) |
| Validation | Server-side: size, extension, and MIME type; sanitize filename |
| Storage | TBD post-MVP (local dev folder, S3, or GridFS) |
| Audit | Upload/delete bumps parent ticket `updatedAt` / `updatedBy` (including attachments on comments) |
| Count limit | TBD (e.g. max 5 per ticket/comment) |

See [Future: Attachments](#future-attachments).

### Q: Auth in scope?

**Decision:** Yes — beyond minimal brief but chosen for realistic multi-user demo. Register + login + refresh + logout. Seed 100+ users from CSV before MVP.

---

## API Decisions Summary

| Endpoint | Decision |
|----------|----------|
| `GET /api/tickets` | Paginated list; query: `page`, `limit`, `sort`, `status`, `search` |
| `GET /api/tickets/:id` | Detail with comments |
| `POST /api/tickets` | Create; requires `title` + `description`; `assignedTo` null |
| `PATCH /api/tickets/:id` | Only `priority`, `status`, `assignedTo` — reject `title`/`description` |
| `POST /api/tickets/:id/comments` | Add comment; bumps ticket audit |
| `DELETE /api/tickets/:id/comments/:commentId` | Remove comment; bumps ticket audit |
| `POST /api/auth/register` | User registration; returns `accessToken` + sets refresh cookie |
| `POST /api/auth/login` | User login; returns `accessToken` + sets refresh cookie |
| `POST /api/auth/refresh` | Rotate refresh token; return new `accessToken` |
| `DELETE /api/tickets/:id` | Delete ticket; requires `ticket.delete` (ADMIN only) |
| `GET /api/users` | List users; requires `user.manage` |
| `GET /api/roles` | List roles for admin dropdown; requires `user.manage` |
| `PATCH /api/users/:id` | Change user role (`roleId`); requires `user.manage` |
| `GET /api/users/assignees` | Assignee picker list; requires `ticket.view` |
| `GET /api/auth/me` | Current user + role + permissions |

---

## UI Route Decisions

| Route | Purpose |
|-------|---------|
| `/login` | Login |
| `/register` | Register |
| `/dashboard/tickets` | Ticket list (search, filter, pagination) |
| `/dashboard/tickets/[id]` | Ticket detail (status, assignee, priority, comments) |
| `/dashboard/users` | Admin only: list users, change role (`user.manage`) |

No separate edit page for title/description (immutable). Status/assignee/priority updated inline on detail view with explicit **Save changes**.

**Client permission sync (code review 2026-07-23):** On API `403`, client re-fetches `/api/auth/me` so UI updates when admin changes a user's role mid-session — see [debugging-notes.md](debugging-notes.md).

---

## Seed Data Plan

| File | Contents |
|------|----------|
| `database/seed-data/users.csv` | 100+ users: name, email, plain password (hashed on import), role |
| `database/seed-data/tickets.csv` | **Not implemented** — optional sample tickets for demo; create via UI/API |

**Note (code review 2026-07-23):** `npm run db:seed` loads users + RBAC only. Fresh DB has 0 tickets. Search and pagination demos require manually creating tickets or a future seed script.

---

## Deviations from Given Brief

| Brief says | Our decision | Rationale |
|------------|--------------|-----------|
| User seeded only, no user UI | Auth + register/login | Realistic multi-user demo |
| Update ticket fields incl. title/description | Title/description immutable | Clarified requirement |
| Auth is stretch | Auth in MVP | Supports seeded users + login |
| Pagination is stretch | Pagination in MVP | Needed for list API design |

---

## Future: Project-Scoped Multi-Tenancy

**Status:** Out of scope for MVP; planned upgrade.

**Planned additions:**

- `Project` entity (workspace)
- `ProjectMember` (user ↔ project many-to-many with project role)
- `Ticket.projectId` (required FK)
- `GET /api/projects` — list user's projects
- All ticket APIs scoped by `projectId` + membership check
- UI project switcher; routes like `/dashboard/projects/[projectId]/tickets`
- Seed: `projects.csv`, `project_members.csv`

**Design for upgrade:** Centralize ticket queries in a service layer; use auth middleware pattern that can add `requireProjectAccess()` later.

---

## Future: Secret Management & Pepper Rotation

**Status:** Out of scope for MVP; planned upgrade.

### MVP (now)

- `ENV_SECRET_KEY`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` read from `.env.local`
- No rotation logic
- No AWS integration

### Future (production)

| Item | Approach |
|------|----------|
| Store secrets | AWS SSM Parameter Store SecureString (e.g. `/ticketing-app/prod/ENV_SECRET_KEY`) |
| Read at runtime | AWS SDK + IAM role on deploy target (ECS, Lambda, etc.) |
| Per-project pepper | `project.secretKey` from SSM path `/ticketing-app/projects/{id}/secret` when multi-tenancy added |
| Rotate `ENV_SECRET_KEY` | Dual-pepper window: `ENV_SECRET_KEY` (new) + `ENV_SECRET_KEY_PREVIOUS` (old) |
| Migration | `verifyPassword()` tries both peppers; re-hash with new pepper on successful login |
| Access token rotation | Separate `ACCESS_TOKEN_SECRET` param; short TTL limits blast radius |
| Refresh token rotation | Separate `REFRESH_TOKEN_SECRET` param; invalidate all refresh hashes on rotate |

**Why careful rotation:** Changing pepper without dual-pepper breaks all existing logins. Never rotate in one step without a reset plan.

**Helper pattern (future):**

```javascript
// lib/auth/password.js — single place for hash/verify
hashPassword(plain)     → bcrypt(plain + ENV_SECRET_KEY)
verifyPassword(plain)   → try current pepper, then ENV_SECRET_KEY_PREVIOUS if set
needsRehash on login    → upgrade hash to new pepper
```

---

## Future: Attachments

**Status:** Out of scope for MVP; planned post-MVP upgrade.

### Scope

- Upload files to **tickets** and **comments**
- Download with auth and access check
- Delete attachment (permissions TBD with RBAC)

### Constraints

| Constraint | Value |
|------------|-------|
| Max size | 3 MB per file |
| Extensions | `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls` |
| MVP | No file upload — text-only tickets and comments |

### Planned entity: `Attachment`

| Field | Description |
|-------|-------------|
| `parentType` | `TICKET` \| `COMMENT` |
| `parentId` | Reference to ticket or comment |
| `fileName` | Original filename (sanitized) |
| `mimeType` | Validated server-side |
| `sizeBytes` | ≤ 3 MB |
| `storageKey` | Path/key in storage backend |
| `uploadedBy` | User ref |
| `createdAt` | Upload timestamp |

### Planned API (sketch)

| Method | Path |
|--------|------|
| `POST` | `/api/tickets/:id/attachments` |
| `POST` | `/api/tickets/:id/comments/:commentId/attachments` |
| `GET` | `/api/tickets/:id/attachments` |
| `GET` | `/api/attachments/:id/download` |
| `DELETE` | `/api/attachments/:id` |

### Design notes

- Validate MIME type **and** extension; never trust client-only checks
- Reject path traversal in filenames (`../`)
- Attachment on comment still bumps parent **ticket** audit fields
- When project scoping is added, inherit ticket `projectId` access rules

---

## Open Items (Resolve During Implementation)

Resolved for Phase 1 start:

| Item | Decision |
|------|----------|
| Language | **JavaScript** — no TypeScript unless a dependency requires it |
| ODM | **Mongoose** |
| Auth library | **Dual JWT** — access (15m Bearer) + refresh (30d HttpOnly cookie, hashed in DB) |
| Comment delete | **Hard delete** (MVP) |
| Max `limit` cap | **100** |
| Register | **Open** register + CSV seed |
| Ticket display ID | MongoDB `_id` for MVP |

Still TBD during dev:

- [ ] Ticket display ref format (`TKT-####`) — optional later

---

## Review Checklist

Approved 2026-07-23 — Phases 0–6 complete.

- [x] Tech stack (Next.js + MongoDB + JavaScript) approved
- [x] Title/description immutability approved
- [x] List API query params approved
- [x] Audit trail rules approved
- [x] Project scoping deferred (documented as future)
- [x] Auth in MVP approved
- [x] Password hashing (bcrypt + `ENV_SECRET_KEY`) approved
- [x] Dual-token auth (access + refresh) approved
- [x] Comment max length 2000 approved
- [x] Secret rotation deferred to future (AWS SSM) approved
- [x] Attachments deferred to post-MVP approved
- [x] Open items acceptable to resolve during dev
- [x] Jest integration tests (Phase 5) — 44 tests, `npm test`
- [x] Full test run — 89 tests (`npm run test:all`: 45 smoke + 44 Jest)
- [x] Self-review and delivery docs (Phase 6) — complete
