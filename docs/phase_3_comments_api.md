# Phase 3: Comments API

> Last updated: 2026-07-23  
> **Status:** Implemented

## Context

**Already in place:**
- [`lib/models/Comment.js`](../lib/models/Comment.js) — schema with `ticketId`, `message` (max 2000), `createdBy`, `createdAt`; index on `{ ticketId, createdAt }`
- [`lib/services/ticketService.js`](../lib/services/ticketService.js) — `getTicketById()` already loads comments; `deleteTicket()` cascades `Comment.deleteMany`
- [`GET /api/tickets/:id`](../app/api/tickets/[id]/route.js) — returns ticket + comments (requires `ticket.view`)
- API contract defined in [`api-contract.md`](../api-contract.md) (Comments section)

**Implemented in Phase 3:** `CommentService`, comment routes, delete-authorization rules, comment smoke tests.

```mermaid
sequenceDiagram
  participant Client
  participant Route as comments/route.js
  participant Auth as withPermission
  participant Svc as commentService
  participant Ticket as Ticket model
  participant Comment as Comment model

  Client->>Route: POST /api/tickets/:id/comments
  Route->>Auth: ticket.view
  Auth->>Svc: addComment(ticketId, message, authUser)
  Svc->>Ticket: findById + bump updatedAt/updatedBy
  Svc->>Comment: create
  Svc-->>Client: 201 comment JSON
```

---

## Design decisions

### Permissions (no new permission constants)

Reuse existing RBAC — avoids seed/role migration:

| Action | Permission / rule |
|--------|-------------------|
| **Add comment** | `ticket.view` — user must be able to see the ticket |
| **Delete comment** | Comment author **OR** `ticket.update.any` (ADMIN) |

Rationale: [`api-contract.md`](../api-contract.md) says "Requires auth" only; all roles with `ticket.view` can add comments per [requirements-analysis.md](../requirements-analysis.md) FR-10. Delete is FR-20 (should-have); author-or-admin is a minimal rule without new permissions.

Add helper in [`lib/auth/permissionHelpers.js`](../lib/auth/permissionHelpers.js):

```js
export function canDeleteComment(user, comment) {
  if (hasPermission(user, PERMISSIONS.TICKET_UPDATE_ANY)) return true;
  const authorId = comment.createdBy?._id?.toString() || comment.createdBy?.toString();
  return authorId === user._id?.toString();
}
```

### Audit trail

On **add** and **delete**, update parent ticket:

```js
ticket.updatedBy = authUser._id;
ticket.updatedAt = new Date();
await ticket.save();
```

Extract shared `bumpTicketAudit(ticket, authUser)` in comment service (or ticket service) to avoid duplication.

### Response shapes (per api-contract)

**POST `201`:**
```json
{
  "id": "...",
  "ticketId": "...",
  "message": "...",
  "createdBy": { "id": "...", "name": "..." },
  "createdAt": "ISO-8601"
}
```

**DELETE:** `204` no body.

**Errors:** `{ "error": string }` — `400` validation, `401` auth, `403` forbidden delete, `404` ticket/comment not found.

---

## Implementation steps

### 1. `lib/services/commentService.js` (new)

| Function | Behavior |
|----------|----------|
| `addComment(ticketId, message, authUser)` | Validate ticket exists; validate message (required, trim, 1–2000 chars); create Comment; bump ticket audit; return formatted comment |
| `deleteComment(ticketId, commentId, authUser)` | Load ticket + comment; verify `comment.ticketId` matches path; `canDeleteComment` or throw `ForbiddenError`; delete comment; bump ticket audit; return status object |

Reuse `formatUserRef` pattern from ticketService (extract to `lib/services/formatters.js` **only if** duplication is >5 lines — otherwise inline copy to keep diff small).

Validation errors throw `Error` with message → route maps to `400`.

---

## Pseudocode

### `lib/auth/permissionHelpers.js` — `canDeleteComment`

```
FUNCTION canDeleteComment(user, comment):
  IF hasPermission(user, TICKET_UPDATE_ANY):
    RETURN true

  authorId = comment.createdBy._id OR comment.createdBy (as string)
  userId   = user._id (as string)

  RETURN authorId === userId
```

### `lib/services/commentService.js`

```
FUNCTION validateMessage(message):
  IF message is missing OR trim(message) is empty:
    THROW Error("Message is required")

  trimmed = trim(message)

  IF length(trimmed) > 2000:
    THROW Error("Message must be at most 2000 characters")

  RETURN trimmed

FUNCTION formatComment(comment):
  RETURN {
    id: comment.id,
    ticketId: comment.ticketId as string,
    message: comment.message,
    createdBy: { id, name } from populated createdBy,
    createdAt: comment.createdAt
  }

FUNCTION bumpTicketAudit(ticket, authUser):
  ticket.updatedBy = authUser._id
  ticket.updatedAt = now()
  AWAIT ticket.save()

FUNCTION addComment(ticketId, message, authUser):
  ticket = AWAIT Ticket.findById(ticketId)
  IF ticket is null:
    RETURN null   // route → 404

  trimmed = validateMessage(message)

  comment = AWAIT Comment.create({
    ticketId: ticket._id,
    message: trimmed,
    createdBy: authUser._id,
    createdAt: now()
  })

  AWAIT bumpTicketAudit(ticket, authUser)

  AWAIT comment.populate("createdBy", "name")
  RETURN formatComment(comment)

FUNCTION deleteComment(ticketId, commentId, authUser):
  ticket = AWAIT Ticket.findById(ticketId)
  IF ticket is null:
    RETURN { status: "ticket_not_found" }

  comment = AWAIT Comment.findById(commentId)
  IF comment is null:
    RETURN { status: "comment_not_found" }

  IF comment.ticketId !== ticket._id:
    RETURN { status: "comment_not_found" }   // wrong ticket in URL

  IF NOT canDeleteComment(authUser, comment):
    THROW ForbiddenError()

  AWAIT comment.deleteOne()
  AWAIT bumpTicketAudit(ticket, authUser)

  RETURN { status: "deleted" }
```

### `POST /api/tickets/[id]/comments/route.js`

```
POST = withPermission(async (request, context, authUser), TICKET_VIEW):
  AWAIT connectDB()
  ticketId = context.params.id
  body = AWAIT request.json()

  TRY:
    comment = AWAIT addComment(ticketId, body.message, authUser)

    IF comment is null:
      RETURN 404 { error: "Ticket not found" }

    RETURN 201 comment

  CATCH error:
    IF error is validation Error:
      RETURN 400 { error: error.message }
    RETURN 500 { error: "Internal server error" }
```

### `DELETE /api/tickets/[id]/comments/[commentId]/route.js`

```
DELETE = withAuthUser(async (request, context, authUser)):
  AWAIT connectDB()
  ticketId = context.params.id
  commentId = context.params.commentId

  TRY:
    result = AWAIT deleteComment(ticketId, commentId, authUser)

    IF result.status === "ticket_not_found":
      RETURN 404 { error: "Ticket not found" }
    IF result.status === "comment_not_found":
      RETURN 404 { error: "Comment not found" }

    RETURN 204 (no body)

  CATCH error:
    IF error is ForbiddenError:
      RETURN handleAuthError(error)   // 403
    RETURN 500 { error: "Internal server error" }
```

### `scripts/test-comments.mjs` (flow)

```
MAIN:
  loadEnv()
  ensureServer()          // same pattern as test-rbac
  ensureDatabase()

  // Setup: login as user, agent, admin
  userToken  = login("user@test.com")
  adminToken = login("admin@test.com")

  // Create ticket as USER for comment tests
  ticket = POST /api/tickets { title, description } with userToken
  ticketId = ticket.id
  updatedAtBefore = ticket.updatedAt

  TEST "USER adds comment" → POST /api/tickets/:id/comments { message } → 201
  TEST "empty message"     → POST { message: "" } → 400
  TEST "message too long"  → POST { message: "x" * 2001 } → 400
  TEST "missing ticket"    → POST on fake ticketId → 404
  TEST "GET includes comment" → GET /api/tickets/:id → comments array has new item
  TEST "audit bump on add" → GET ticket.updatedAt > updatedAtBefore

  commentId = created comment id from first test

  TEST "author deletes own"     → DELETE .../comments/:commentId userToken → 204
  TEST "USER cannot delete other" → agent adds comment; USER DELETE → 403
  TEST "ADMIN deletes any"      → DELETE with adminToken → 204
  TEST "delete missing"         → DELETE fake commentId → 404

  print passed/failed summary
```

### `scripts/test-all.mjs` (addition)

```
// After test:rbac step:
AWAIT run("npm", ["run", "test:comments"], testEnv)
// Total smoke: 13 auth + 22 rbac + 10 comments = 45; + Jest 44 = 89 via test:all
```

---

### 2. API routes (new)

**[`app/api/tickets/[id]/comments/route.js`](../app/api/tickets/[id]/comments/route.js)**

```js
export const POST = withPermission(async (request, context, authUser) => {
  const { id } = await context.params;
  const { message } = await request.json();
  // addComment → 201 or 400/404
}, PERMISSIONS.TICKET_VIEW);
```

**[`app/api/tickets/[id]/comments/[commentId]/route.js`](../app/api/tickets/[id]/comments/[commentId]/route.js)**

```js
export const DELETE = withAuthUser(async (request, context, authUser) => {
  const { id, commentId } = await context.params;
  // deleteComment → 204 or 403/404
});
```

Follow patterns from [`app/api/tickets/[id]/route.js`](../app/api/tickets/[id]/route.js): `connectDB()`, `handleAuthError` for `ForbiddenError`.

### 3. Smoke tests — `scripts/test-comments.mjs` (new)

Mirror [`scripts/test-rbac.mjs`](../scripts/test-rbac.mjs) bootstrap (reuse env, login helpers).

| # | Test |
|---|------|
| 1 | USER adds comment on own ticket → `201` |
| 2 | Empty message → `400` |
| 3 | Message > 2000 chars → `400` |
| 4 | Comment on missing ticket → `404` |
| 5 | GET ticket includes new comment |
| 6 | Ticket `updatedAt` / `updatedBy` changed after add |
| 7 | Author (USER) deletes own comment → `204` |
| 8 | USER cannot delete another user's comment → `403` |
| 9 | ADMIN deletes any comment → `204` |
| 10 | Delete missing comment → `404` |

Add to [`package.json`](../package.json): `"test:comments": "node scripts/test-comments.mjs"`.

Extend [`scripts/test-all.mjs`](../scripts/test-all.mjs) to run `test:comments` after `test:rbac`, then `npm test` (89 total).

### 4. Documentation sync

| File | Updates |
|------|---------|
| [`implementation-plan.md`](../implementation-plan.md) | Mark Phase 3 items `[x]` |
| [`acceptance-criteria.md`](../acceptance-criteria.md) | Comment add/delete + audit criteria |
| [`test-strategy.md`](../test-strategy.md) | Comments smoke section |
| [`test-results.md`](../test-results.md) | After running tests |
| [`api-contract.md`](../api-contract.md) | Clarify RBAC: POST=`ticket.view`, DELETE=author or `ticket.update.any` |
| [`ai-prompts/implementation.md`](../ai-prompts/implementation.md) | Append Phase 3 entry |

**Not changing:** Permission/Role seed data (no new permissions).

---

## Files summary

| Action | Path |
|--------|------|
| Create | `lib/services/commentService.js` |
| Create | `app/api/tickets/[id]/comments/route.js` |
| Create | `app/api/tickets/[id]/comments/[commentId]/route.js` |
| Update | `lib/auth/permissionHelpers.js` — `canDeleteComment` |
| Create | `scripts/test-comments.mjs` |
| Update | `package.json`, `scripts/test-all.mjs` |
| Update | docs listed above |

No changes to Comment model or RBAC seed. Frontend comment UI completed in Phase 4 — see [phase_4_frontend.md](phase_4_frontend.md).

---

## Verification

```bash
npm run test:comments    # 10 tests
npm run test:all         # auth + rbac + comments
```

Manual spot-check:

```bash
# Login as user@test.com, create ticket, POST comment, GET ticket detail
```

---

## Out of scope (Phase 3)

- Comment edit / PATCH
- New RBAC permissions (`comment.create`, `comment.delete`)
- ~~UI comment form (Phase 4)~~ — **done** in [phase_4_frontend.md](phase_4_frontend.md)
- Jest integration tests (Phase 5) — **done** (44 tests)
- File attachments on comments (post-MVP)
