# AI Prompts — Code Review

> Append new entries at the bottom.

## Entry Template

```markdown
### YYYY-MM-DD — <!-- short title -->

**Scope:** <!-- files or area reviewed -->

**Prompt:**

**Findings:**

**Actions taken:**

**Verified manually:** yes / no
```

---

## Entries

### 2026-07-23 — Self-review (interactive Q&A session)

**Scope:** Full app — RBAC, tickets, comments, admin users UI, auth, error handling, search, pagination, audit fields

**Prompt:** User-led code review via Ask mode — questions on createdBy/updatedBy, search, pagination, error handling, role-change mid-session, double API fetch on detail page.

**Findings:**

- Fixed during review: admin users UI (`GET /api/roles`, `/dashboard/users`), permission sync on `403`
- Deferred: create-ticket error handling, audit on list, ticket seed, comment pagination, pagination label, double GET in dev
- Verified: AGENT→USER demotion blocks PATCH but allows comments; search uses regex; pagination needs 21+ tickets

**Actions taken:**

- Documented in `code-review-notes.md`, `review-fixes.md`, `test-strategy.md`, `debugging-notes.md`
- Updated `acceptance-criteria.md`, `implementation-plan.md`, `decisions-notes.md`, `design-notes.md`

**Verified manually:** yes — scenarios in [test-strategy.md](../test-strategy.md#manual-qa-scenarios-code-review)
