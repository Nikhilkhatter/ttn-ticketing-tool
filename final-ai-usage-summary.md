# Final AI Usage Summary

> Last updated: 2026-07-23  
> **Status:** Complete — project submission. Prompt history in [ai-prompts/](ai-prompts/).

Honest summary of how AI tools were used in this project.

## Overview

| Field | Value |
|-------|-------|
| **Primary tool** | Cursor (Agent mode + Ask mode) |
| **Approx. % of code AI-generated** | ~60–70% draft; heavily reviewed and edited for RBAC, auth, and business logic |
| **Approx. % AI-assisted docs** | ~90% — planning through delivery docs AI-drafted; human approved decisions and scope |

## Where AI Helped Most

1. **Scaffolding and boilerplate** — Next.js App Router structure, Mongoose models, API route patterns, Jest config, smoke test scripts
2. **RBAC implementation** — Translating permission matrix into `withPermission`, `permissionHelpers`, seed scripts, and smoke tests from [ai-prompts/rbac-implementation.md](ai-prompts/rbac-implementation.md)
3. **Test generation** — State machine unit tests, integration test cases for tickets/users APIs, `test-all.mjs` orchestrator
4. **Documentation sync** — Keeping `api-contract.md`, `acceptance-criteria.md`, `ui-flow.md`, and phase docs aligned after code changes
5. **Interactive code review** — Ask mode Q&A on search, pagination, audit fields, role-change scenarios, double API fetch; findings logged in `code-review-notes.md`
6. **Feature implementation** — Admin users UI (`/dashboard/users`, `GET /api/roles`), permission sync on `403` in `AuthContext`

## Where I Relied on Manual Work

1. **Architecture and scope decisions** — MVP vs deferred (projects, attachments, title edit); documented in `decisions-notes.md` and approved before implementation
2. **Security model** — Dual JWT design, refresh token hashing, pepper usage, HttpOnly cookies — reviewed against production patterns
3. **Manual QA** — Role-change mid-session, search/pagination demos, Save/Cancel UX, toast behavior — verified in browser per [test-strategy.md](test-strategy.md)
4. **Defer vs fix tradeoffs** — Six low-severity items parked post-review (create error handling, ticket seed, comment pagination, etc.)
5. **Test interpretation** — Confirming `403` on restricted actions is expected pass in RBAC smoke tests; validating 89-test full run

## What I Verified Myself

- [x] All API behavior against [api-contract.md](api-contract.md)
- [x] Database schema against [data-model.md](data-model.md)
- [x] Smoke + Jest tests pass — `npm run test:all` (89 total) — [test-results.md](test-results.md)
- [x] No secrets committed (`.env.local` gitignored; `.env.example` has placeholders only)
- [x] Security-sensitive logic reviewed manually — auth, RBAC, password hashing, refresh rotation
- [x] Manual QA scenarios from code review — [test-strategy.md#manual-qa-scenarios-code-review](test-strategy.md#manual-qa-scenarios-code-review)

## Prompt Log

Detailed prompts are in [ai-prompts/](ai-prompts/):

| Phase | File | Coverage |
|-------|------|----------|
| Planning | [ai-prompts/planning.md](ai-prompts/planning.md) | Requirements, milestones |
| Design | [ai-prompts/design.md](ai-prompts/design.md) | Architecture, auth, RBAC |
| Implementation | [ai-prompts/implementation.md](ai-prompts/implementation.md) | API routes, services, UI |
| RBAC | [ai-prompts/rbac-implementation.md](ai-prompts/rbac-implementation.md) | Permission matrix, seed, tests |
| Testing | [ai-prompts/testing.md](ai-prompts/testing.md) | Jest, smoke scripts |
| Debugging | [ai-prompts/debugging.md](ai-prompts/debugging.md) | Issue investigation |
| Code review | [ai-prompts/code-review.md](ai-prompts/code-review.md) | Self-review Q&A session |
| Documentation | [ai-prompts/documentation.md](ai-prompts/documentation.md) | Doc sync across phases |

Workflow reference: [tool-workflow.md](tool-workflow.md), [tool-specific/cursor-workflow/README.md](tool-specific/cursor-workflow/README.md)

## Responsible Use Statement

AI (Cursor) was used as a development accelerator — not as a substitute for understanding or verification.

- **I reviewed all generated code** before accepting, especially auth, RBAC enforcement, and state machine logic.
- **I made explicit scope decisions** and documented deferrals rather than letting AI expand MVP unchecked.
- **I ran the full test suite** (`npm run test:all`) and performed manual QA for UI flows not covered by automation.
- **I did not paste secrets** into prompts; environment variables stay in `.env.local`.
- **Assessment deliverables** (reflection, this summary, code review notes) accurately represent what was built, tested, and intentionally deferred.

AI was most effective for repetitive patterns (CRUD routes, test scaffolding, doc updates) and least effective for nuanced UX decisions (Save vs auto-save, permission sync behavior) — those required human judgment and browser verification.
