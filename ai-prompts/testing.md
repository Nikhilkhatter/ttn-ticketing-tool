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

**Verified manually:** yes — `npm run test:all` (45 smoke passed at time of orchestrator; later 89 total with Jest)

### 2026-07-23 — Phase 5 Jest tests

**Goal:** Mandatory state-machine Jest tests + API integration coverage per `test-strategy.md`.

**Prompt:** Implement phase 5 — Jest unit tests for state machine and integration tests for ticket API (auth 401, validation, pagination, transitions).

**Outcome:** `jest.config.mjs`, `tests/unit/stateMachine.test.js` (14), `tests/integration/state-machine-api.test.js` (11), `tests/integration/tickets-api.test.js` (15). Wired into `npm test` and `test:all`.

**Verified manually:** yes — `npm test` (44/44); `npm run test:all` (89 total)
