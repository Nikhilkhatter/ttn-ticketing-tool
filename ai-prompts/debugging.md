# AI Prompts — Debugging

> Append new entries at the bottom.

## Entry Template

```markdown
### YYYY-MM-DD — <!-- short title -->

**Symptom:**

**Prompt:**

**Outcome:**

**Root cause:**

**Fix applied:**

**Verified manually:** yes / no
```

---

## Entries

### 2026-07-23 — Double GET on ticket detail page

**Symptom:** `GET /api/tickets/:id` called twice when opening detail page in dev.

**Prompt:** Ask mode — "When I go to detail page, why this API gets called twice?"

**Outcome:** Explained React Strict Mode + `loadTicket` useCallback dependency chain.

**Root cause:** Dev-only double `useEffect` invocation; optional re-fetch when `apiFetch`/`user`/`permissions` change.

**Fix applied:** None — documented as known behavior in `debugging-notes.md`.

**Verified manually:** yes — Network tab in `npm run dev`

---

### 2026-07-23 — Stale permissions after admin role change

**Symptom:** Agent demoted to USER could still see edit controls until logout; `403` on save without UI sync.

**Prompt:** Code review — test AGENT → USER role change while agent logged in.

**Outcome:** Implemented `403` session sync in `AuthContext`; toast + reload in `TicketDetail`.

**Root cause:** Client cached permissions from login; server enforced new role but client did not re-fetch.

**Fix applied:** `lib/api/errors.js`, `contexts/AuthContext.jsx`, `components/tickets/TicketDetail.jsx`

**Verified manually:** yes — two-browser test (admin + agent)

---

### 2026-07-23 — Search returns empty on fresh DB

**Symptom:** Search on ticket list returns nothing after seed.

**Prompt:** Code review — "how does search work?"

**Outcome:** Confirmed not a bug — `db:seed` loads users only; 0 tickets in DB.

**Root cause:** No `tickets.csv` seed script.

**Fix applied:** None — documentation updated.

**Verified manually:** yes — create ticket then search works

---

### 2026-07-23 — `204` during role change testing

**Symptom:** Reviewer saw `204` in Network tab during role-change test.

**Prompt:** Code review — is `204` related to role change failure?

**Outcome:** Clarified `204` is DELETE success only; role PATCH returns `200` or `403`.

**Root cause:** Misread Network tab entry (likely comment/ticket delete).

**Fix applied:** None — documented in `debugging-notes.md`.

**Verified manually:** yes
