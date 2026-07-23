# Reflection

> Last updated: 2026-07-23  
> **Status:** Complete — project submission.

Written at project completion.

## What Went Well

- **Phased delivery** — Breaking work into foundation → RBAC → tickets → comments → UI → tests → review kept scope manageable and docs aligned with code at each step.
- **Service layer pattern** — Centralizing business logic in `ticketService`, `commentService`, and `StateMachineService` made RBAC, audit trails, and future project scoping easier to reason about.
- **RBAC design** — Permission → Role → User with DB-resolved permissions (not in JWT) proved valuable when we added mid-session permission sync after admin role changes.
- **Test investment** — Mandatory state-machine tests plus smoke orchestrator (`npm run test:all`) gave confidence to refactor and add features (admin users UI, permission sync) without regressions.
- **Explicit Save UX** — Draft + Save/Cancel on ticket detail and admin user rows avoided accidental API calls and made error handling clearer than auto-save on dropdown change.
- **Documentation discipline** — `DOCUMENTATION_MAP.md`, acceptance criteria, and AI prompt logs made the assessment deliverable traceable from requirements to implementation.

## What Was Challenging

- **Scope vs brief** — The given brief is minimal (seeded users, no UI required); we expanded to full auth, RBAC, and UI. Keeping MVP boundaries clear required ongoing decisions documented in `decisions-notes.md`.
- **Dual-token auth** — Refresh rotation, HttpOnly cookies, and hashed refresh tokens in MongoDB added complexity beyond a simple JWT login, but matched production patterns.
- **RBAC on frontend and backend** — Permission checks had to stay consistent between `permissionHelpers` (server) and `clientTicketHelpers` (client); role changes mid-session exposed stale UI until we added `403` session sync.
- **Search/pagination demos** — No ticket seed script means manually creating 21+ tickets to demo pagination; easy to miss during review.
- **React dev quirks** — Double `useEffect` invocation (Strict Mode) and `useCallback` dependency chains caused confusing duplicate API calls during debugging.

## What I Would Do Differently

- **Add ticket seed data earlier** — A `tickets.csv` seed would have made search, pagination, and list demos faster during review and testing.
- **Stabilize data-fetch hooks sooner** — Narrow `loadTicket` dependencies (`user?.id` instead of full `user`) or use AbortController cleanup to avoid dev-only double fetches and unnecessary re-fetches.
- **Error handling on all UI mutations** — Wrap `handleCreate` in try/catch from the start; same pattern as ticket save and role change.
- **Shared pagination component** — Pass `itemLabel` prop from day one so Users page doesn't say "tickets".
- **E2E tests (optional)** — Playwright for critical flows (login → create → save → comment) would complement API tests for UI regressions.

## What I Learned

- **State machines belong in a dedicated service** — Enforcing transitions in one place (`StateMachineService`) prevents drift between API routes and UI dropdown options.
- **Client RBAC is UX, server RBAC is security** — Frontend `PermissionGate` improves experience but must never be the only enforcement layer.
- **Session sync matters for admin actions** — When permissions can change without logout, the client must re-fetch session state on `403`, not just show an error.
- **Test orchestration pays off** — A single `test:all` script (Docker + seed + server + suites) removes "works on my machine" friction for reviewers.
- **Immutable fields need clear UI copy** — Users expect to edit title/description; helper text and comments-as-corrections pattern reduces confusion.

## AI Tool Impact

Cursor (Agent + Ask modes) accelerated scaffolding, boilerplate, test cases, and documentation sync across all phases. Architecture decisions, security review, manual QA scenarios, and acceptance of tradeoffs remained human-driven. See [final-ai-usage-summary.md](final-ai-usage-summary.md) for detail.

**High-value AI use:** API route scaffolding, Jest test structure, markdown doc updates, RBAC implementation from spec, interactive code review Q&A.

**Human-owned:** MVP scope decisions, RBAC permission matrix, auth security model, deferring vs fixing review findings, running and interpreting tests.

## Time Breakdown (approximate)

| Phase | Hours | Notes |
|-------|-------|-------|
| Planning & design | 2 | Requirements, decisions, API contract, data model |
| Foundation + auth | 3 | Next.js setup, dual JWT, CSV seed |
| RBAC | 2 | Models, seed, middleware, smoke tests |
| Tickets + comments API | 4 | State machine, services, routes |
| Frontend UI | 6 | List, detail, auth pages, toast, Save UX |
| Testing (Jest + `test:all`) | 3 | Unit/integration tests, orchestrator |
| Admin users UI + permission sync | 2 | `/dashboard/users`, `403` session sync |
| Code review + delivery docs | 2 | Self-review, QA scenarios, PR/reflection/AI summary |
| **Total** | **24** | ~2 calendar days (Jul 22–23) with Cursor (Agent + Ask) assistance |
