# UI Flow

> Last updated: 2026-07-23 (admin users UI)

Screens and user journeys. API: [api-contract.md](api-contract.md) | Decisions: [decisions-notes.md](decisions-notes.md)

## Screen Map

```
/login ──────────────┐
/register ───────────┤
                     ▼
            /dashboard/tickets ──────► /dashboard/tickets/[id]
                 (list)                    (detail + comments)
                     │
                     ├── Create ticket (modal)
                     │
            /dashboard/users (ADMIN only — user.manage)
                 (list + change role)
```

## Screens

### Login

**Route:** `/login`

**Purpose:** Authenticate existing user.

**Elements:**
- Email, password fields
- Submit → redirect to `/dashboard/tickets`
- Link to register

**States:** Loading, error (invalid credentials)

**Session handling (client):**
- Store `accessToken` in memory only (not localStorage)
- Refresh cookie set automatically by server (`HttpOnly`)
- On API `401`: call `POST /api/auth/refresh` with `credentials: 'include'`; retry request or redirect to `/login`

---

### Register

**Route:** `/register`

**Purpose:** Create new account.

**Elements:**
- Name, email, password fields
- Submit → redirect to `/dashboard/tickets`
- Link to login

**States:** Loading, error (validation, duplicate email)

**Session handling:** Same as login — `accessToken` in memory + refresh cookie

---

### Ticket List

**Route:** `/dashboard/tickets`

**Purpose:** Paginated list with search and status filter.

**Elements:**
- Table/cards: title, status, priority, assignee, updatedAt
- Search input → `search` query param
- Status filter dropdown → `status` query param
- Pagination controls → `page`, `limit`
- "Create ticket" button/form
- Row click → Ticket Detail

**API:** `GET /api/tickets?page&limit&sort&status&search`

**States:** Loading, empty (no tickets), error, paginated results

---

### Ticket Detail

**Route:** `/dashboard/tickets/[id]`

**Purpose:** View ticket; update status, assignee, priority; manage comments.

**Elements:**
- **Read-only:** title, description, createdBy, createdAt, updatedBy, updatedAt (helper text: title/description immutable)
- **Editable (draft + Save):** status dropdown (valid transitions only), assignee picker, priority selector
- **Save changes** / **Cancel** buttons — changes are **not** auto-saved on dropdown change
- **Comments:** list + add comment form (message max 2000 chars; character counter)
- Back to list link

**API:**
- `GET /api/tickets/:id`
- `GET /api/users/assignees` — assignee picker options (`ticket.view`)
- `PATCH /api/tickets/:id` (priority, status, assignedTo only) — triggered by Save
- `POST /api/tickets/:id/comments`

**States:** Loading, not found, saving (toast), success toast, error toast + inline field errors

**Note:** No edit page for title/description — immutable after create.

---

### Create Ticket

**Location:** Modal or inline form on list page (no separate route required)

**Purpose:** Create new ticket.

**Elements:**
- Title (required, max 150), description (required, max 2000), priority (optional)
- Submit / Cancel

**API:** `POST /api/tickets`

**Validation:** Client-side for UX; server enforces max 2000 chars.

**On success:** Redirect to detail or refresh list.

---

### Users (Admin only)

**Route:** `/dashboard/users`

**Purpose:** List users and change roles. Visible only to users with `user.manage` (ADMIN).

**Nav:** "Users" link in dashboard header — hidden for AGENT/USER.

**Elements:**
- Table: name, email, current role badge, role dropdown (AGENT / USER only — ADMIN not assignable)
- Admin account row: role change disabled (single admin)
- **Save** / **Cancel** per row when role draft differs from saved value
- Pagination (`page`, `limit`)

**API:**
- `GET /api/users`
- `GET /api/roles`
- `PATCH /api/users/:id` with `{ roleId }`

**States:** Loading, empty, access denied (non-admin direct URL), saving toast, success/error toast, inline row error

**Out of scope:** Create/delete user UI (API-only).

---

## User Journeys

### Register and create first ticket

1. User visits `/register`, creates account
2. Redirected to `/dashboard/tickets` (empty state)
3. Clicks "Create ticket", fills title + description
4. Ticket created with `OPEN` status, no assignee
5. User sees ticket in list

### Progress ticket through lifecycle

1. User opens ticket detail
2. Changes status `OPEN` → `IN_PROGRESS` in dropdown (draft only)
3. Selects assignee from picker
4. Clicks **Save changes** — toast shows saving, then success
5. Adds comment with update notes (separate **Post comment** button)
6. Saves `IN_PROGRESS` → `RESOLVED` → `CLOSED` via Save after each change
7. List re-sorts by `updatedAt` after each saved action

### Invalid status change

1. User opens ticket in `OPEN` status
2. Selects invalid target status in dropdown (if shown) or saves invalid combination
3. Clicks **Save changes**
4. API returns `400`
5. UI shows error toast and inline message: e.g. "Invalid status transition from OPEN to CLOSED"

### Admin changes user role

1. Admin logs in as `admin@test.com`
2. Clicks **Users** in nav → `/dashboard/users`
3. Selects new role for a user in dropdown
4. Clicks **Save** — toast shows saving, then success
5. Current role badge updates; AGENT/USER do not see Users link

### Search and filter

1. User enters "login" in search box
2. Selects status filter `OPEN`
3. List shows matching paginated results
4. User clears filters to see all

## Navigation

| From | Action | To |
|------|--------|-----|
| Login | Success | `/dashboard/tickets` |
| Register | Success | `/dashboard/tickets` |
| Ticket List | Create | Detail or refreshed list |
| Ticket List | Select row | `/dashboard/tickets/[id]` |
| Ticket Detail | Back | `/dashboard/tickets` |
| Users (admin) | Save role | Row updates; toast feedback |

## Error States

| Scenario | UI behavior |
|----------|-------------|
| Invalid status transition | Error toast + inline error on detail form |
| Ticket save in progress | Loading toast: "Saving ticket…" |
| Ticket save success | Success toast: "Ticket updated successfully." |
| Missing title/description on create | Form field errors |
| Comment too long (> 2000) | Inline error on comment form |
| Unauthorized / expired session | Redirect to `/login` (after failed refresh) |
| Ticket not found | Error message + back link |
| Network / API error | Toast or banner with error message |
| Non-admin visits `/dashboard/users` | Access denied message |
| Cannot demote last admin | Error toast + inline row error |
| Role changed while user is logged in | API returns `403`; client re-fetches `/api/auth/me` and updates nav/permissions; edit controls hide without logout |

## Future UI (Deferred)

- Project switcher sidebar
- Routes: `/dashboard/projects/[projectId]/tickets`
- Role-based disabled actions
- **File attachments** on ticket detail and comment form:
  - Upload button; allowed types: `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls`
  - Max 3 MB per file; show error if exceeded or wrong type
  - List attachments with download link
  - Delete attachment (permissions TBD)

## Related Documents

- [api-contract.md](api-contract.md)
- [acceptance-criteria.md](acceptance-criteria.md)
- [design-notes.md](design-notes.md)
