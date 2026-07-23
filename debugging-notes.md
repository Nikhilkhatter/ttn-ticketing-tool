# Debugging Notes

> Last updated: 2026-07-23 (Phase 6 complete — full doc validation)  
> **Status:** 1 fixed bug, 1 known dev behavior, 3 investigated (not bugs), 1 open gap.

Log of bugs encountered, root cause analysis, and fixes during development and code review (Jul 22–23).

## Summary

| # | Issue | Severity | Status |
|---|-------|----------|--------|
| 1 | Stale UI after admin changes user role mid-session | Medium | **Fixed** |
| 2 | Double `GET /api/tickets/:id` on detail (dev) | Low | Known behavior — deferred |
| 3 | Search returns no results on fresh DB | — | Not a bug — no ticket seed |
| 4 | `204` response during role change testing | — | Not a bug — DELETE-only status code |
| 5 | Create ticket errors unhandled on list page | Low | **Open** — deferred |

---

## Template (copy for each bug)

### Bug: <!-- short title -->

| Field | Value |
|-------|-------|
| **Date** | <!-- YYYY-MM-DD --> |
| **Severity** | <!-- Low / Medium / High --> |
| **Status** | <!-- Open / Fixed / Known behavior --> |

**Symptoms**

**Root cause**

**Fix**

**Prevention**

---

## Bug Log

### 1. Stale permissions after admin role change (mid-session)

| Field | Value |
|-------|-------|
| **Date** | 2026-07-23 |
| **Severity** | Medium |
| **Status** | **Fixed** |

**Symptoms**

- Admin demotes AGENT → USER on `/dashboard/users` while agent still has ticket detail open.
- Agent clicks **Save changes** → API returns `403`, but UI still showed edit controls until page refresh/logout.
- Nav links (e.g. Users) did not update until re-login.

**Root cause**

- Permissions are resolved from DB per request on the server, but the client cached `user` and `permissions` from login/`/api/auth/me` only.
- `apiFetch` threw on `403` without refreshing session state, so `PermissionGate` and `canUpdateTicket()` used stale permissions.

**Fix**

- `lib/api/errors.js` — `ApiError` with `permissionsSynced` flag on `403`.
- `contexts/AuthContext.jsx` — on `403`, call `fetchMe()` to re-sync `user` and `permissions`; same on `401` retry path.
- `components/tickets/TicketDetail.jsx` — toast when permissions changed; call `loadTicket()` after sync so edit panel becomes read-only.

**Prevention**

- Manual QA scenario documented in [test-strategy.md](test-strategy.md#role-change-mid-session).
- Logged in [review-fixes.md](review-fixes.md) #2.

---

### 2. Double `GET /api/tickets/:id` on detail page (dev)

| Field | Value |
|-------|-------|
| **Date** | 2026-07-23 |
| **Severity** | Low |
| **Status** | Known behavior — not fixed (deferred) |

**Symptoms**

Opening `/dashboard/tickets/[id]` in development shows two identical `GET /api/tickets/:id` requests in the Network tab.

**Root cause**

1. **React Strict Mode** (enabled by default in Next.js dev) double-invokes `useEffect` on mount.
2. **`loadTicket` dependency chain** in `components/tickets/TicketDetail.jsx`: `useCallback` deps include `apiFetch`, `permissions`, `user`. If `AuthContext` updates after mount, `loadTicket` identity changes and the effect re-rans.

```39:65:components/tickets/TicketDetail.jsx
  const loadTicket = useCallback(async () => {
    // ...
    const data = await getTicket(apiFetch, ticketId);
    // ...
  }, [apiFetch, ticketId, permissions, user]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);
```

**Fix**

Not applied — acceptable for MVP. Production builds (`npm run build` + `npm start`) typically issue one request.

**Prevention / follow-up**

- Narrow `loadTicket` deps (e.g. `user?.id` instead of full `user` object).
- Add `AbortController` in `useEffect` cleanup to cancel stale requests.
- See [code-review-notes.md](code-review-notes.md) #8, [review-fixes.md](review-fixes.md) #8.

**How to verify**

1. Dev: Network tab → two GETs on first load (expected).
2. Prod: `npm run build && npm start` → one GET (expected).

---

### 3. Search appears broken on fresh database (investigated — not a bug)

| Field | Value |
|-------|-------|
| **Date** | 2026-07-23 |
| **Severity** | — |
| **Status** | Not a bug |

**Symptoms**

After `npm run db:seed`, searching on `/dashboard/tickets` returns no results.

**Root cause**

- Seed script loads **users + RBAC only** — no `tickets.csv` import.
- Fresh DB has **0 tickets**; empty search results are correct.

**Fix**

None required. Create tickets via UI or API before testing search.

**Prevention**

- Documented in [decisions-notes.md](decisions-notes.md) and [test-strategy.md](test-strategy.md#search).
- Future: add ticket seed script for demos.

---

### 4. `204` response confused with role-change failure (investigated — not a bug)

| Field | Value |
|-------|-------|
| **Date** | 2026-07-23 |
| **Severity** | — |
| **Status** | Not a bug |

**Symptoms**

During role-change testing, reviewer saw `204` in Network tab and wondered if it indicated a role-change error.

**Root cause**

- `204 No Content` is returned only for successful **DELETE** operations (ticket delete, comment delete).
- Role change uses `PATCH /api/users/:id` → `200` with user body on success, `403` on permission denied.

**Fix**

None — clarified during code review Q&A.

---

### 5. Unhandled errors on create ticket (list page)

| Field | Value |
|-------|-------|
| **Date** | 2026-07-23 |
| **Severity** | Low |
| **Status** | **Open** — deferred |

**Symptoms**

If `POST /api/tickets` fails (validation, network), `handleCreate` in `app/dashboard/tickets/page.js` has no try/catch — error may surface as unhandled promise rejection; no toast shown.

**Root cause**

```60:64:app/dashboard/tickets/page.js
  async function handleCreate(body) {
    const ticket = await createTicket(apiFetch, body);
    setShowCreateModal(false);
    router.push(`/dashboard/tickets/${ticket.id}`);
  }
```

Create flow was implemented before toast/error pattern used on detail page and admin users UI.

**Fix**

Not applied — deferred post-MVP. Should wrap in try/catch + `ToastContext` error toast (same pattern as ticket save).

**Prevention**

- Logged in [code-review-notes.md](code-review-notes.md) #3, [review-fixes.md](review-fixes.md) #3.

---

## Related

- Fixes applied: [review-fixes.md](review-fixes.md)
- Manual QA / investigation steps: [test-strategy.md](test-strategy.md#manual-qa-scenarios-code-review)
- Self-review findings: [code-review-notes.md](code-review-notes.md)
