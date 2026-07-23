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

**Verified manually:** yes — `npm run test:all` (30 passed)

<!-- Coding prompts: features, refactors, bug fixes -->
