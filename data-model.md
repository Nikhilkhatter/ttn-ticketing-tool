# Data Model

> Last updated: 2026-07-23 (RBAC)

MongoDB collections. Decisions: [decisions-notes.md](decisions-notes.md) | API: [api-contract.md](api-contract.md)

## Entity Relationship Overview

```
Permission ◄── permissions[] ── Role ◄── role ── User
                                                    │
User ────── creates ──────► Ticket ◄────── has ────── Comment
  │                            │
  └──── assignedTo ────────────┘
  └──── createdBy (ticket)     createdBy (comment)
  └──── updatedBy (ticket)
```

## Entities

### Permission

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `_id` | ObjectId | Yes | Primary key |
| `name` | string | Yes | Unique permission key (e.g. `ticket.create`) |
| `description` | string | Yes | Human-readable description |
| `createdAt` | Date | Yes | Auto-set |
| `updatedAt` | Date | Yes | Auto-set |

**Notes:** Permissions are never stored on User documents or in JWT. Loaded from DB via Role populate on each authorized request.

---

### Role

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `_id` | ObjectId | Yes | Primary key |
| `name` | string | Yes | Unique role name (`ADMIN`, `AGENT`, `USER`) |
| `description` | string | Yes | Role description |
| `permissions` | ObjectId[] | Yes | References to Permission documents |
| `createdAt` | Date | Yes | Auto-set |
| `updatedAt` | Date | Yes | Auto-set |

---

### User

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `_id` | ObjectId | Yes | Primary key |
| `name` | string | Yes | Display name |
| `email` | string | Yes | Unique, used for login |
| `passwordHash` | string | Yes | bcrypt(`password` + `ENV_SECRET_KEY`); never expose in API |
| `role` | ObjectId | Yes | Reference to Role (user has exactly one role) |
| `isVerified` | boolean | No | Default `false`; seeded users set `true` |
| `refreshTokens` | array | No | Active refresh sessions; each entry: `{ tokenHash, createdAt, expiresAt }` — bcrypt hash of refresh JWT + `ENV_SECRET_KEY`; never expose in API |
| `createdAt` | Date | Yes | Auto-set |

**Notes:** Seeded from CSV (100+ users). Register also creates users. Passwords hashed with bcrypt + env pepper — see [decisions-notes.md](decisions-notes.md). Refresh token hashes stored for multi-device sessions; plain refresh tokens never stored. `toJSON` / API responses strip `passwordHash` and `refreshTokens`. No user-management UI in MVP.

---

### Ticket

| Field | Type | Required | Immutable | Description |
|-------|------|----------|-----------|-------------|
| `_id` | ObjectId | Yes | Yes | Primary key |
| `title` | string | Yes | **Yes** after create | Max 150 chars |
| `description` | string | Yes | **Yes** after create | Max 2000 chars |
| `status` | enum | Yes | No | See TicketStatus |
| `priority` | enum | Yes | No | See TicketPriority; default `MEDIUM` |
| `assignedTo` | ObjectId \| null | No | No | User ref; `null` on create |
| `createdBy` | ObjectId | Yes | Yes | User ref |
| `updatedBy` | ObjectId | Yes | No | User ref; updated on any change |
| `createdAt` | Date | Yes | Yes | Auto-set on create |
| `updatedAt` | Date | Yes | No | Bumped on status/assignee/priority/comment changes |

---

### Comment

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `_id` | ObjectId | Yes | Primary key |
| `ticketId` | ObjectId | Yes | Parent ticket ref |
| `message` | string | Yes | Comment text; max **2000** chars (same as ticket description) |
| `createdBy` | ObjectId | Yes | User ref |
| `createdAt` | Date | Yes | Auto-set |

**Notes:** Adding or removing a comment updates parent ticket `updatedAt` and `updatedBy`.

---

## Field Length Limits

| Entity | Field | Max length |
|--------|-------|------------|
| Ticket | `title` | 150 |
| Ticket | `description` | 2000 |
| Comment | `message` | 2000 |

---

## Enums

### TicketStatus

| Value | Description | Terminal? |
|-------|-------------|-----------|
| `OPEN` | Newly created (default) | No |
| `IN_PROGRESS` | Being worked on | No |
| `RESOLVED` | Work complete, pending close | No |
| `CLOSED` | Fully closed | **Yes** |
| `CANCELLED` | Cancelled | **Yes** |

### TicketPriority

| Value | Description |
|-------|-------------|
| `LOW` | Low urgency |
| `MEDIUM` | Default on create |
| `HIGH` | High urgency |

### UserRole (RBAC)

| Value | Permissions |
|-------|-------------|
| `ADMIN` | All: create, view, update own/any, delete, user.manage |
| `AGENT` | create, view, update own |
| `USER` | create, view |

Constants: [`lib/constants/roles.js`](lib/constants/roles.js), [`lib/constants/permissions.js`](lib/constants/permissions.js)

Legacy CSV role `MANAGER` maps to `AGENT` via [`lib/constants/roleMigration.js`](lib/constants/roleMigration.js).

---

## State Machine

| From | Allowed To |
|------|------------|
| `OPEN` | `IN_PROGRESS`, `CANCELLED` |
| `IN_PROGRESS` | `RESOLVED`, `CANCELLED` |
| `RESOLVED` | `CLOSED` |
| `CLOSED` | *(none)* |
| `CANCELLED` | *(none)* |

Enforced in service layer — see [design-notes.md](design-notes.md).

---

## Relationships

| From | To | Cardinality |
|------|-----|-------------|
| Ticket | User (`createdBy`) | many-to-one |
| Ticket | User (`updatedBy`) | many-to-one |
| Ticket | User (`assignedTo`) | many-to-one, optional |
| Comment | Ticket | many-to-one |
| Comment | User (`createdBy`) | many-to-one |

---

## Indexes

| Collection | Index | Purpose |
|------------|-------|---------|
| `permissions` | `{ name: 1 }` unique | Permission lookup |
| `roles` | `{ name: 1 }` unique | Role lookup |
| `users` | `{ email: 1 }` unique | Login lookup |
| `tickets` | `{ updatedAt: -1 }` | Default list sort |
| `tickets` | `{ status: 1, updatedAt: -1 }` | Status filter + sort |
| `tickets` | `{ title: "text", description: "text" }` | Keyword search (or regex MVP) |
| `comments` | `{ ticketId: 1, createdAt: 1 }` | Comments by ticket |

---

## Seed Data

| File | Contents |
|------|----------|
| [database/seed-data/users.csv](database/seed-data/users.csv) | 100+ users: name, email, password, role |
| [database/seed-data/tickets.csv](database/seed-data/tickets.csv) | Optional sample tickets |

---

## Future: Project Scoping (Deferred)

```
Project ── has many ──► Ticket
User ── member of ──► Project (via ProjectMember)
```

Add `projectId` to Ticket when implemented. Per-project `secretKey` for password pepper may use AWS SSM. See [decisions-notes.md](decisions-notes.md).

---

## Future: Attachments (Deferred)

```
Ticket ── has many ──► Attachment
Comment ── has many ──► Attachment
```

| Field | Type | Description |
|-------|------|-------------|
| `_id` | ObjectId | Primary key |
| `parentType` | enum | `TICKET` \| `COMMENT` |
| `parentId` | ObjectId | Ticket or Comment ref |
| `fileName` | string | Original filename (sanitized) |
| `mimeType` | string | Validated server-side |
| `sizeBytes` | number | Max 3 MB (3,145,728 bytes) |
| `storageKey` | string | Storage backend path/key |
| `uploadedBy` | ObjectId | User ref |
| `createdAt` | Date | Upload time |

**Allowed extensions:** `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls`

**MVP:** No attachments — tickets and comments are text-only. See [decisions-notes.md](decisions-notes.md#future-attachments).

---

## Related Files

- Schema (Mongoose): [lib/models/](lib/models/) — `Permission.js`, `Role.js`, `User.js`, `Ticket.js`, `Comment.js`
- Seed: [database/seed-data/](database/seed-data/)
- Setup: [database/setup-notes.md](database/setup-notes.md)
- Pre-Phase 2 gate: [before_phase_2_check.md](before_phase_2_check.md)
