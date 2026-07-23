# Phase 4: Frontend

> Last updated: 2026-07-23  
> **Status:** Implemented

## Summary

MVP React UI on Next.js App Router: auth pages, protected dashboard, ticket list/detail with inline updates and comments, plus `GET /api/users/assignees` for the assignee picker.

**Routes:** `/login`, `/register`, `/dashboard/tickets`, `/dashboard/tickets/[id]`

## Key files

| Area | Path |
|------|------|
| API client | [`lib/api/client.js`](../lib/api/client.js) |
| Client RBAC helpers | [`lib/auth/clientTicketHelpers.js`](../lib/auth/clientTicketHelpers.js) |
| Auth context | [`contexts/AuthContext.jsx`](../contexts/AuthContext.jsx) — includes `apiFetch` |
| Assignee API | [`app/api/users/assignees/route.js`](../app/api/users/assignees/route.js) |
| Auth guard | [`components/RequireAuth.jsx`](../components/RequireAuth.jsx) |
| Ticket UI | [`components/tickets/`](../components/tickets/) |
| Styles | [`app/globals.css`](../app/globals.css) |

## Design decisions

- **No new UI dependencies** — plain CSS only
- **Client-first** — all data fetching via `apiFetch` from `AuthContext`
- **RBAC in UI** — mirrors server via `clientTicketHelpers.js` + `PermissionGate`
- **Status dropdown** — uses [`getAllowedTransitions`](../lib/services/stateMachine.js)
- **Assignee picker** — `GET /api/users/assignees` (`ticket.view`), not admin-only `GET /api/users`

## RBAC UI matrix

| Action | Rule |
|--------|------|
| View list/detail | `ticket.view` |
| Create ticket | `ticket.create` |
| Edit status/priority/assignee | `canUpdateTicket` (owner + `ticket.update.own`, or `ticket.update.any`) |
| Delete ticket | `ticket.delete` |
| Add comment | `ticket.view` |
| Delete comment | author or `ticket.update.any` |

## Manual verification

1. Register → ticket list
2. Login/logout cycle
3. Create ticket → detail shows OPEN, MEDIUM, unassigned
4. Search, status filter, pagination
5. AGENT updates own ticket; invalid transition shows error
6. USER cannot edit ticket fields
7. ADMIN updates/deletes any ticket
8. Add/delete comments
9. Assignee dropdown for editable tickets

## Out of scope

User management UI, E2E automation, project scoping, attachments.

## Related

- [ui-flow.md](../ui-flow.md)
- [api-contract.md](../api-contract.md)
- [acceptance-criteria.md](../acceptance-criteria.md)
