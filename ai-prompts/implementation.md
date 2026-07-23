# AI Prompts — Implementation

> Append new entries at the bottom.

## Entry Template

```markdown
### YYYY-MM-DD — <!-- short title -->

**Goal:**

**Prompt:**

**Outcome:**

**Files changed:**

**Verified manually:** yes / no
```

---

## Entries

### 2026-07-23 — RBAC module + ticket APIs

**Goal:** Implement Permission → Role → User RBAC integrated with existing dual-JWT auth; ticket and user management APIs with permission enforcement.

**Prompt:** See [rbac-implementation.md](rbac-implementation.md) for full prompt.

**Outcome:** RBAC models, seed script, `withPermission` middleware, ticket/user APIs, frontend `AuthContext`, smoke tests (`test:rbac`), orchestrator (`test:all`).

**Files changed:** See rbac-implementation.md summary.

**Verified manually:** yes — `npm run test:all` (40 passed)

### 2026-07-23 — Phase 3 Comments API

**Goal:** Implement CommentService with POST/DELETE comment routes, audit trail bumps, RBAC (author-or-admin delete), and smoke tests.

**Prompt:** See [docs/phase_3_comments_api.md](../docs/phase_3_comments_api.md) for full plan and pseudocode.

**Outcome:** `commentService.js`, comment API routes, `canDeleteComment` helper, `test:comments` (10 tests), wired into `test:all`.

**Files changed:** `lib/services/commentService.js`, `lib/auth/permissionHelpers.js`, `app/api/tickets/[id]/comments/route.js`, `app/api/tickets/[id]/comments/[commentId]/route.js`, `scripts/test-comments.mjs`, `package.json`, `scripts/test-all.mjs`, docs.

**Verified manually:** yes — `npm run test:all` (40 passed)

### 2026-07-23 — Phase 4 Frontend

**Goal:** Build MVP UI — auth pages, protected dashboard, ticket list/detail with Save/Cancel field updates, comments, and toasts.

**Prompt:** See [docs/phase_4_frontend.md](../docs/phase_4_frontend.md).

**Outcome:** Login/register, dashboard layout, ticket list (search/filter/pagination/create modal), ticket detail (status/priority/assignee edits, comments), `GET /api/users/assignees`, `lib/api/client.js`, plain CSS.

**Files changed:** `app/login`, `app/register`, `app/dashboard`, `components/`, `lib/api/client.js`, `lib/auth/clientTicketHelpers.js`, `app/api/users/assignees`, `app/globals.css`, docs.

**Verified manually:** `npm run build` passes; API smoke tests unchanged.

### 2026-07-23 — Ticket detail UX: explicit Save + toasts

**Goal:** Replace ambiguous auto-save on dropdown change with explicit Save/Cancel and toast feedback during ticket PATCH.

**Outcome:** `TicketEditPanel` draft state + Save/Cancel; `ToastContext` + `Providers` wrapper; loading/success/error toasts on save in `TicketDetail.jsx`.

**Files changed:** `components/tickets/TicketEditPanel.jsx`, `components/tickets/TicketDetail.jsx`, `contexts/ToastContext.jsx`, `components/Providers.jsx`, `hooks/useToast.js`, `app/layout.js`, `app/globals.css`, docs.

**Verified manually:** yes — `npm run build` passes; docs synced

<!-- Coding prompts: features, refactors, bug fixes -->
