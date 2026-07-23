# Cursor Workflow

> Last updated: 2026-07-23

Tool-specific notes for using **Cursor** on the Support Ticket Management System (TTN assessment).

## Project Context

| Item | Value |
|------|-------|
| Stack | Next.js (App Router) + MongoDB + API Routes |
| Decision log | [decisions-notes.md](../../decisions-notes.md) |
| Brief (immutable) | [business-requirement_given.md](../../business-requirement_given.md) |
| Current phase | **Complete** — all phases 0–6 done. See [implementation-plan.md](../../implementation-plan.md) |

---

## Cursor Setup (Project)

| Asset | Path | Purpose |
|-------|------|---------|
| Documentation sync rule | [.cursor/rules/documentation-sync.mdc](../../.cursor/rules/documentation-sync.mdc) | Always-on: update mapped `.md` files after code changes |
| Stop hook | [.cursor/hooks.json](../../.cursor/hooks.json) | End-of-session reminder to sync docs |
| Doc map | [docs/DOCUMENTATION_MAP.md](../../docs/DOCUMENTATION_MAP.md) | Which files to update when code changes |
| AI prompt log | [ai-prompts/](../../ai-prompts/) | Append prompts by phase (planning, design, implementation, etc.) |

---

## Agent vs Ask Mode

| Mode | When to use |
|------|-------------|
| **Ask** | Understand requirements, review decisions, explore options, clarify design before coding |
| **Agent** | Scaffold code, implement features, update docs, run commands, write tests |

**Pattern used on this project:**

1. **Ask** — discuss and refine requirements (tech stack, API shape, auth, state machine).
2. **Agent** — write/update planning docs (`decisions-notes.md`, `api-contract.md`, etc.).
3. **Review** — confirm decisions before implementation.
4. **Agent** — implement phase by phase per [implementation-plan.md](../../implementation-plan.md).

---

## Session Starter Prompts

### General (every implementation session)

```
We're building the TTN Support Ticket Management System.

Before coding:
- Read decisions-notes.md and api-contract.md
- Follow .cursor/rules/documentation-sync.mdc and docs/DOCUMENTATION_MAP.md

After each feature:
- Update mapped markdown files and set Last updated dates
- Append AI prompts to ai-prompts/<phase>.md
- Mark acceptance-criteria.md items [x] when implemented and tested
```

### Phase 1 — Project setup

```
Initialize Next.js (App Router, JavaScript) + MongoDB (Mongoose) via Docker.
Create .env.example with MONGODB_URI, ENV_SECRET_KEY, ACCESS_TOKEN_SECRET,
REFRESH_TOKEN_SECRET, ACCESS_TOKEN_EXPIRY, REFRESH_TOKEN_EXPIRY, BCRYPT_ROUNDS.
Follow docs/phase1-foundation.md and database/setup-notes.md. Do not commit secrets.
```

### Phase 2 — Auth

```
Implement register/login/refresh/logout per api-contract.md.
Dual JWT: access token (15m, Bearer) + refresh token (30d, HttpOnly cookie).
Password hashing: bcrypt(plain + ENV_SECRET_KEY) in lib/auth/password.js.
Refresh hashes: lib/auth/refreshToken.js. Never return passwordHash or refreshTokens in API.
Seed users from database/seed-data/users.csv using same hash logic.
```

### Phase 3 — Tickets + state machine

```
Implement ticket APIs per api-contract.md.
State machine in StateMachineService — backend enforced.
Title/description immutable after create; PATCH only priority, status, assignedTo.
List API: GET /api/tickets?page&limit&sort&status&search
```

### Phase 4 — Frontend UI

```
Build /login, /register, /dashboard/tickets, /dashboard/tickets/[id].
Use AuthContext apiFetch (401 refresh retry). Assignee picker via GET /api/users/assignees.
Ticket detail: draft state for status/priority/assignee — explicit Save changes / Cancel (not auto-save).
Toast feedback on ticket PATCH. Plain CSS only — no new UI libraries.
Follow docs/phase_4_frontend.md and ui-flow.md.
```

### Phase 5 — Jest integration tests

```
Write mandatory state-machine integration tests per test-strategy.md.
Run npm run test:all (89 total: 45 smoke + 44 Jest) and record in test-results.md.
```

---

## Workflow by Phase

| Phase | Status | Cursor usage | Key docs |
|-------|--------|--------------|----------|
| **0 — Planning** | ✅ Done | Ask for analysis; Agent to scaffold and write docs | `decisions-notes.md`, `requirements-analysis.md`, `api-contract.md`, `data-model.md` |
| **1 — Foundation** | ✅ Done | Agent: Next.js, Docker MongoDB, dual-token auth, `.env.example`, seed script | `docs/phase1-foundation.md`, `database/setup-notes.md` |
| **1.5 — RBAC** | ✅ Done | Agent: Permission/Role models, `withPermission`, ticket + user APIs | `ai-prompts/rbac-implementation.md`, `api-contract.md` |
| **2 — Tickets API** | ✅ Done | Agent: CRUD, list with pagination/search/filter, state machine service | `api-contract.md`, `design-notes.md` |
| **3 — Comments** | ✅ Done | Agent: comment routes, audit bump on parent ticket | `docs/phase_3_comments_api.md`, `data-model.md` |
| **4 — UI** | ✅ Done | Agent: `/dashboard/tickets`, detail page, auth pages, Save + toast UX | `docs/phase_4_frontend.md`, `ui-flow.md` |
| **5 — Jest tests** | ✅ Done | Agent: state-machine unit + API integration tests (44) | `tests/`, `test-strategy.md` |
| **6 — Full test run** | ✅ Done | `npm run test:all` — 89 passed (smoke 45 + Jest 44) | `test-results.md` |
| **7 — Code review** | ✅ Done | Self-review, permission sync fix, debugging log | `code-review-notes.md`, `debugging-notes.md` |
| **8 — Delivery** | ✅ Done | PR description, reflection (24h), AI usage summary | `pr-description.md`, `reflection.md`, `final-ai-usage-summary.md` |

---

## Key Decisions to Enforce in Cursor Sessions

Always align implementation with [decisions-notes.md](../../decisions-notes.md):

| Rule | Detail |
|------|--------|
| Stack | Next.js API Routes + MongoDB — no separate Express server |
| Auth | Dual JWT: access (15m Bearer) + refresh (30d HttpOnly cookie, hashed in DB); bcrypt + `ENV_SECRET_KEY` pepper |
| Create ticket | title + description required; `assignedTo = null` |
| Update ticket | **No** title/description PATCH — comments only for corrections |
| Field limits | title 150, description 2000, comment 2000 |
| Status | State machine enforced in **backend** — not UI-only |
| List API | `page`, `limit`, `sort=desc`, `status`, `search` — Core requirement |
| Audit | `createdBy/At`, `updatedBy/At`; comments bump ticket audit |
| Secrets | `ENV_SECRET_KEY`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` in env only — never in repo |
| Deferred | Project scoping, pepper rotation (AWS SSM), priority/assignee list filters, file attachments |

---

## Documentation Sync Rules

When Cursor (Agent) changes code, update mapped docs per [DOCUMENTATION_MAP.md](../../docs/DOCUMENTATION_MAP.md):

| Code change | Update |
|-------------|--------|
| API routes | `api-contract.md`, `design-notes.md` |
| Models / schema | `data-model.md`, `database/setup-notes.md` |
| UI pages | `ui-flow.md` |
| New decision | `decisions-notes.md` |
| Tests run | `test-results.md` |
| AI-assisted work | `ai-prompts/<phase>.md` |

The **stop hook** prompts a final doc sync check at session end.

---

## AI Prompt Logging

Append to the matching file under `ai-prompts/` after each significant AI-assisted step:

| Phase | File |
|-------|------|
| Planning / requirements | `planning.md` |
| Architecture / API design | `design.md` |
| Coding | `implementation.md` |
| Tests | `testing.md` |
| Bug fixes | `debugging.md` |
| Self-review | `code-review.md` |
| Doc updates | `documentation.md` |

**Do not delete** prior entries — evaluators review the full prompt history.

---

## Tips & Gotchas

### What works well

- Start sessions by referencing `@decisions-notes.md` and `@api-contract.md` so Agent stays aligned.
- Use **Ask** to explore tradeoffs; switch to **Agent** only after decisions are documented.
- Implement `StateMachineService` early and test it before building UI.
- Centralize `hashPassword()` / `verifyPassword()` — seed script must use the same logic as register.
- Keep ticket queries in one service layer — eases future project scoping.

### Common pitfalls to avoid

- Letting UI alone enforce status transitions (backend must reject invalid transitions).
- Allowing `title`/`description` in PATCH body (explicitly forbidden).
- Forgetting to bump `updatedAt`/`updatedBy` when comments are added/removed.
- Committing `.env.local` or real `ENV_SECRET_KEY` / `ACCESS_TOKEN_SECRET` / `REFRESH_TOKEN_SECRET` values.
- Storing plain refresh tokens in DB or returning them in JSON (hash only).
- Auto-refreshing access tokens in middleware (client must call `/api/auth/refresh`).
- Skipping doc updates after code changes (breaks assessment traceability).
- Implementing project scoping or pepper rotation in MVP (documented as future).

### Future upgrades (do not build in MVP)

- Project-scoped multi-tenancy (`Project`, `ProjectMember`, `projectId`)
- `ENV_SECRET_KEY` rotation via AWS SSM Parameter Store + dual-pepper migration
- Filter by priority/assignee on list API
- **File attachments** on tickets and comments (max 3 MB; `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls`)

---

## Related Documents

- [tool-workflow.md](../../tool-workflow.md) — general tool workflow (tool-agnostic)
- [decisions-notes.md](../../decisions-notes.md) — all agreed decisions
- [implementation-plan.md](../../implementation-plan.md) — build phases
- [acceptance-criteria.md](../../acceptance-criteria.md) — definition of done
