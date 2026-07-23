# Phase 4: Frontend

> Last updated: 2026-07-23 (Phase 6 complete)

## Summary

MVP React UI on Next.js App Router: auth pages, protected dashboard, ticket list/detail with explicit Save for field updates, toast feedback, and comments. Includes `GET /api/users/assignees` for the assignee picker.

**Routes:** `/login`, `/register`, `/dashboard/tickets`, `/dashboard/tickets/[id]`, `/dashboard/users` (admin, added during code review)

## Key files

| Area | Path |
|------|------|
| App providers | [`components/Providers.jsx`](../components/Providers.jsx) — Auth + Toast |
| API client | [`lib/api/client.js`](../lib/api/client.js) |
| Client RBAC helpers | [`lib/auth/clientTicketHelpers.js`](../lib/auth/clientTicketHelpers.js) |
| Auth context | [`contexts/AuthContext.jsx`](../contexts/AuthContext.jsx) — includes `apiFetch` |
| Toast | [`contexts/ToastContext.jsx`](../contexts/ToastContext.jsx), [`hooks/useToast.js`](../hooks/useToast.js) |
| Assignee API | [`app/api/users/assignees/route.js`](../app/api/users/assignees/route.js) |
| Auth guard | [`components/RequireAuth.jsx`](../components/RequireAuth.jsx) |
| Ticket UI | [`components/tickets/`](../components/tickets/) |
| Styles | [`app/globals.css`](../app/globals.css) |

## Design decisions

- **No new UI dependencies** — plain CSS only
- **Client-first** — all data fetching via `apiFetch` from `AuthContext`
- **RBAC in UI** — mirrors server via `clientTicketHelpers.js` + `PermissionGate`
- **Status dropdown** — uses [`getAllowedTransitions`](../lib/services/stateMachine.js); options based on saved ticket status until next save
- **Explicit Save** — status/priority/assignee use draft state; **Save changes** / **Cancel** buttons (not auto-save on `onChange`)
- **Toast feedback** — loading ("Saving ticket…"), success, and error toasts on ticket save
- **Assignee picker** — `GET /api/users/assignees` (`ticket.view`), paginated (max 100 per request)

## RBAC UI matrix

| Action | Rule |
|--------|------|
| View list/detail | `ticket.view` |
| Create ticket | `ticket.create` |
| Edit status/priority/assignee | `canUpdateTicket` (owner + `ticket.update.own`, or `ticket.update.any`) |
| Delete ticket | `ticket.delete` |
| Add comment | `ticket.view` |
| Delete comment | author or `ticket.update.any` |

## Ticket detail UX flow

1. User edits status, priority, and/or assignee in dropdowns (local draft only).
2. User clicks **Save changes** → loading toast → `PATCH /api/tickets/:id` with changed fields only.
3. Success toast on save; error toast + inline message on failure (e.g. invalid transition).
4. **Cancel** resets draft to last saved ticket values.
5. Comments are separate — **Post comment** button posts immediately.

## Manual verification

1. Register → ticket list
2. Login/logout cycle
3. Create ticket → detail shows OPEN, MEDIUM, unassigned
4. Search, status filter, pagination
5. AGENT saves own ticket changes; invalid transition shows error toast
6. USER cannot edit ticket fields (read-only panel)
7. ADMIN updates/deletes any ticket
8. Add/delete comments
9. Assignee dropdown for editable tickets
10. Save/Cancel and toast behavior

## Out of scope (original Phase 4)

Filter by priority/assignee on list, project scoping, attachments, E2E automation.

**Added post-Phase 4 (code review):** Admin user role management UI at `/dashboard/users`; client permission sync on `403` in `AuthContext`. See [review-fixes.md](../review-fixes.md).

## Related

- [ui-flow.md](../ui-flow.md)
- [api-contract.md](../api-contract.md)
- [acceptance-criteria.md](../acceptance-criteria.md)
