# API Contract

> Last updated: 2026-07-23 (admin users UI + GET /api/roles)

Base URL: `http://localhost:3000/api`

Decisions: [decisions-notes.md](decisions-notes.md) | Data model: [data-model.md](data-model.md)

## Conventions

- Content-Type: `application/json`
- Auth: `Authorization: Bearer <accessToken>` on protected routes; refresh token in HttpOnly cookie (not sent by client JS)
- Error format: `{ "error": string, "details"?: object }`
- Auth errors: `401` → `{ "error": "Unauthorized" }` or `{ "error": "Invalid token" }`; `403` → `{ "error": "Permission denied" }`
- IDs: MongoDB ObjectId as string in JSON
- Enums: UPPERCASE (`OPEN`, `LOW`, etc.)
- Timestamps: ISO-8601 UTC
- Passwords: hashed server-side with bcrypt + `ENV_SECRET_KEY` pepper; never stored or returned in plain text

## Auth

Dual-JWT model: **access token** (15 min, JSON body) + **refresh token** (30 days, HttpOnly cookie). See [decisions-notes.md](decisions-notes.md).

### `POST /api/auth/register`

Register a new user.

**Request body**

```json
{
  "name": "string (required)",
  "email": "string (required, unique)",
  "password": "string (required, min 8)"
}
```

**Response `201`**

```json
{
  "user": {
    "id": "string",
    "name": "string",
    "email": "string",
    "isVerified": true,
    "role": { "id": "string", "name": "USER", "description": "string" },
    "permissions": ["ticket.create", "ticket.view"]
  },
  "accessToken": "string"
}
```

Access JWT payload: `{ userId, roleId, type: "access" }` — permissions are **not** in JWT; loaded from DB per request.

**Response headers:** `Set-Cookie: refreshToken=...` (HttpOnly, Secure in production, SameSite=Lax, `path=/api/auth`)

**Response `400`** — validation error  
**Response `409`** — email already exists

---

### `POST /api/auth/login`

**Request body**

```json
{
  "email": "string (required)",
  "password": "string (required)"
}
```

**Response `200`** — same shape as register (`accessToken` + `Set-Cookie`)  
**Response `401`** — invalid credentials

---

### `POST /api/auth/refresh`

Issue a new access token using the refresh cookie. **No request body.**

**Cookie required:** `refreshToken` (sent automatically by browser with `credentials: 'include'`)

**Response `200`**

```json
{
  "accessToken": "string"
}
```

**Response headers:** `Set-Cookie` with rotated refresh token

**Response `401`** — missing, invalid, or expired refresh token

**Notes:**
- Verifies JWT signature **and** matching bcrypt hash in `User.refreshTokens[]`
- Rotates refresh token on each call (old hash removed, new hash stored)

---

### `POST /api/auth/logout`

End session. **No request body.**

**Cookie:** `refreshToken` (if present, hash removed from DB)

**Response `200`**

```json
{
  "message": "Logged out"
}
```

**Response headers:** Clears `refreshToken` cookie (`maxAge=0`)

---

### `GET /api/auth/me`

Return current user with role and permissions. **Requires auth.**

**Response `200`**

```json
{
  "user": { "id": "string", "name": "string", "email": "string", "isVerified": true, "role": { "id": "string", "name": "ADMIN" } },
  "role": { "id": "string", "name": "ADMIN", "description": "string" },
  "permissions": ["ticket.create", "ticket.view", "user.manage"]
}
```

**Response `401`** — missing or invalid access token

---

### `GET /api/users/assignees`

Minimal user list for assignee picker on ticket detail. **Requires `ticket.view`.**

**Query:** `page` (default `1`), `limit` (default `100`, max `100`)

**Response `200`**

```json
{
  "users": [{ "id": "string", "name": "string" }],
  "pagination": { "page": 1, "limit": 100, "total": 105, "totalPages": 2 }
}
```

---

## Users (Admin)

All endpoints require `user.manage` permission.

### `GET /api/users`

Paginated user list.

**Query:** `page`, `limit`

**Response `200`:** `{ users: [...], pagination: {...} }`

### `POST /api/users`

Create user with role assignment.

**Request body:** `{ name, email, password, roleId, isVerified? }`

**Response `201`** — created user  
**Response `403`** — permission denied

### `PATCH /api/users/:id`

Update user role.

**Request body:** `{ roleId }`

### `DELETE /api/users/:id`

Delete user. **Response `204`**

### `GET /api/roles`

List assignable roles for user management. **Requires `user.manage`.**

**Response `200`:**

```json
{
  "roles": [
    { "id": "...", "name": "ADMIN", "description": "Full system access..." },
    { "id": "...", "name": "AGENT", "description": "Support agent..." },
    { "id": "...", "name": "USER", "description": "Standard user..." }
  ]
}
```

**Response `403`** — permission denied

---

## Tickets

### `GET /api/tickets`

Paginated, searchable, filterable ticket list. **Requires `ticket.view`.**

**Query parameters**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | number | `1` | Page number (1-based) |
| `limit` | number | `20` | Items per page (max 100) |
| `sort` | string | `desc` | Sort by `updatedAt`: `asc` \| `desc` |
| `status` | string | — | Filter: `OPEN` \| `IN_PROGRESS` \| `RESOLVED` \| `CLOSED` \| `CANCELLED` |
| `search` | string | — | Keyword search (id, title, description) |

**Example**

```
GET /api/tickets?page=1&limit=20&sort=desc&status=OPEN&search=login
```

**Response `200`**

```json
{
  "tickets": [
    {
      "id": "string",
      "title": "string",
      "description": "string",
      "status": "OPEN",
      "priority": "MEDIUM",
      "assignedTo": null,
      "createdBy": { "id": "string", "name": "string" },
      "updatedBy": { "id": "string", "name": "string" },
      "createdAt": "2026-07-23T10:00:00.000Z",
      "updatedAt": "2026-07-23T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 142,
    "totalPages": 8
  }
}
```

**Response `400`** — invalid query params

---

### `GET /api/tickets/:id`

Get ticket detail with comments. **Requires `ticket.view`.**

**Response `200`**

```json
{
  "id": "string",
  "title": "string",
  "description": "string",
  "status": "OPEN",
  "priority": "MEDIUM",
  "assignedTo": { "id": "string", "name": "string" },
  "createdBy": { "id": "string", "name": "string" },
  "updatedBy": { "id": "string", "name": "string" },
  "createdAt": "ISO-8601",
  "updatedAt": "ISO-8601",
  "comments": [
    {
      "id": "string",
      "message": "string",
      "createdBy": { "id": "string", "name": "string" },
      "createdAt": "ISO-8601"
    }
  ]
}
```

**Response `404`** — ticket not found

---

### `POST /api/tickets`

Create a ticket. **Requires `ticket.create`.**

**Request body**

```json
{
  "title": "string (required, max 150)",
  "description": "string (required, max 2000)",
  "priority": "LOW | MEDIUM | HIGH (optional, default: MEDIUM)"
}
```

**Auto-set fields:** `status = OPEN`, `assignedTo = null`, `createdBy` / `updatedBy` = current user, timestamps.

**Response `201`** — created ticket object (without comments)  
**Response `400`** — validation error (missing title/description, exceeds max length)

---

### `PATCH /api/tickets/:id`

Update ticket. **Requires `ticket.update.own` (own ticket) or `ticket.update.any`.**

**Allowed fields only:** `priority`, `status`, `assignedTo`

**Request body** (partial)

```json
{
  "priority": "HIGH",
  "status": "IN_PROGRESS",
  "assignedTo": "userId | null"
}
```

**Response `200`** — updated ticket object  
**Response `400`** — validation error, invalid state transition, or if `title`/`description` included  
**Response `404`** — ticket not found

**State machine rules:**

| From | Allowed To |
|------|------------|
| `OPEN` | `IN_PROGRESS`, `CANCELLED` |
| `IN_PROGRESS` | `RESOLVED`, `CANCELLED` |
| `RESOLVED` | `CLOSED` |

Invalid transition → `400` with `{ "error": "Invalid status transition from X to Y" }`

**Response `403`** — permission denied (update own vs any)

---

### `DELETE /api/tickets/:id`

Delete ticket. **Requires `ticket.delete`.**

**Response `204`** — deleted  
**Response `403`** — permission denied  
**Response `404`** — ticket not found

---

## Comments

### `POST /api/tickets/:id/comments`

Add a comment. **Requires `ticket.view`.** Bumps parent ticket `updatedAt` and `updatedBy`.

**Request body**

```json
{
  "message": "string (required, max 2000)"
}
```

**Response `201`** — created comment object  
**Response `400`** — validation error (empty message or exceeds 2000 chars)  
**Response `404`** — ticket not found

---

### `DELETE /api/tickets/:id/comments/:commentId`

Remove a comment. **Requires auth.** Caller must be the comment author **or** have `ticket.update.any` (ADMIN). Bumps parent ticket audit fields.

**Response `204`** — no content  
**Response `403`** — not author and lacks `ticket.update.any`  
**Response `404`** — ticket or comment not found

---

## Error Responses

| Status | When |
|--------|------|
| `400` | Invalid body, query params, state transition, title/desc in PATCH |
| `401` | Missing or invalid access token; invalid refresh token |
| `403` | Permission denied (RBAC) |
| `404` | Resource not found |
| `409` | Duplicate email on register |
| `500` | Internal server error |

---

## Future (Not in MVP)

| Endpoint | Notes |
|----------|-------|
| `GET /api/tickets?priority=HIGH` | Priority filter — deferred |
| `GET /api/tickets?assignedTo=userId` | Assignee filter — deferred |
| `GET /api/projects` | Project-scoped access — deferred |
| `PATCH` title/description | Not planned — use comments |
| `ENV_SECRET_KEY` rotation | Dual-pepper + AWS SSM Parameter Store — deferred |
| `POST /api/tickets/:id/attachments` | Upload file to ticket (`multipart/form-data`, max 3 MB) — deferred |
| `POST /api/tickets/:id/comments/:commentId/attachments` | Upload file to comment — deferred |
| `GET /api/tickets/:id/attachments` | List ticket attachments — deferred |
| `GET /api/attachments/:id/download` | Download file (auth required) — deferred |
| `DELETE /api/attachments/:id` | Remove attachment — deferred |

**Allowed types (future):** `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls` — max **3 MB** per file. See [decisions-notes.md](decisions-notes.md#future-attachments).

---

## Changelog

| Date | Change |
|------|--------|
| 2026-07-23 | Admin UI: `GET /api/roles`; `/dashboard/users` role management page |
| 2026-07-23 | Phase 4 UI: explicit Save for ticket fields; toast feedback documented in ui-flow |
| 2026-07-23 | `GET /api/users/assignees` for assignee picker (ticket.view) |
| 2026-07-23 | Comments API RBAC: POST requires `ticket.view`; DELETE author or `ticket.update.any` |
| 2026-07-23 | RBAC: Permission → Role → User; `/api/auth/me`, `/api/users`, ticket permission requirements; `403` errors |
| 2026-07-23 | Dual-token auth: `accessToken` in JSON; refresh via HttpOnly cookie; `/refresh` and `/logout` endpoints |
| 2026-07-23 | Future attachments spec (tickets + comments, 3 MB, doc types) |
| 2026-07-23 | Comment max 2000; bcrypt + ENV_SECRET_KEY pepper documented |
| 2026-07-23 | Full contract from planning decisions |
| — | Initial scaffold |
