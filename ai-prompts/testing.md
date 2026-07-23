# AI Prompts — Testing

> Append new entries at the bottom.

## Entry Template

```markdown
### YYYY-MM-DD — <!-- short title -->

**Goal:**

**Prompt:**

**Outcome:**

**Verified manually:** yes / no — test command run
```

---

## Entries

### 2026-07-23 — Full test orchestrator (`test:all`)

**Goal:** Single command to test the app from scratch (Docker + seed + dev server + auth + RBAC).

**Prompt:** Implement `npm run test:all` so users can run all test commands via one script.

**Outcome:** `scripts/test-all.mjs` — starts MongoDB, resets users, seeds DB, starts Next.js on port 3099, runs `test:auth` + `test:rbac` + `test:comments`. Supporting `scripts/reset-users.mjs`.

**Verified manually:** yes — `npm run test:all` (40 passed, 0 failed)

<!-- Test generation, test strategy, fixing failing tests -->
