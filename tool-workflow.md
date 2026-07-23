# Tool Workflow

> Last updated: 2026-07-23

How I used **Cursor** end-to-end for the TTN Support Ticket Management System assessment.

## Tool Selection

| Item | Choice |
|------|--------|
| **Primary tool** | Cursor (IDE + AI Agent) |
| **Why Cursor** | Full-stack Next.js project benefits from in-editor Agent for scaffolding, API routes, docs, and tests in one repo; rules and hooks keep assessment markdown in sync with code |
| **Modes used** | **Ask** for requirements analysis and design decisions; **Agent** for scaffolding, documentation, and implementation |

Cursor-specific setup, prompts, and phase guide: [tool-specific/cursor-workflow/README.md](tool-specific/cursor-workflow/README.md)

---

## Workflow Phases

### 1. Planning ✅

**Goal:** Understand the brief, make decisions, produce reviewable planning docs before coding.

**How Cursor was used:**

| Step | Mode | Outcome |
|------|------|---------|
| Explain required repo structure | Ask | Understood assessment doc requirements |
| Requirements analysis overview | Ask | Broke down entities, state machine, Core vs Stretch |
| Tech stack decisions (Next.js, MongoDB, auth) | Ask → discuss | Agreed full-stack approach |
| Clarifications (assignee, immutability, list API, audit) | Ask | Captured in conversation |
| Project scoping discussion | Ask | Deferred to future upgrade |
| Auth pepper + dual-token JWT + comment limits + AWS SSM future | Ask → Agent | Documented in `decisions-notes.md` |
| Scaffold repo + all planning docs | Agent | 18+ markdown files, Cursor rules, hooks |
| `business-requirement_given.md` + `decisions-notes.md` | Agent | Source brief + decision log |

**Deliverables:** `business-requirement_given.md`, `decisions-notes.md`, `requirements-analysis.md`, `acceptance-criteria.md`, `implementation-plan.md`

**AI prompts logged:** [ai-prompts/planning.md](ai-prompts/planning.md)

---

### 2. Design ✅

**Goal:** Define architecture, API contract, data model, and UI flows aligned with decisions.

**How Cursor was used:**

| Step | Mode | Outcome |
|------|------|---------|
| API contract for paginated list + search/filter | Ask (discussed) → Agent (written) | `api-contract.md` |
| MongoDB schema (User, Ticket, Comment) | Agent | `data-model.md` |
| State machine + service layer design | Agent | `design-notes.md` |
| UI routes and user journeys | Agent | `ui-flow.md` |
| Password hashing (bcrypt + `ENV_SECRET_KEY`) | Ask → Agent | Documented in design + decisions |
| Test plan for state machine | Agent | `test-strategy.md` |

**Deliverables:** `design-notes.md`, `api-contract.md`, `data-model.md`, `ui-flow.md`, `test-strategy.md`, `database/setup-notes.md`

**AI prompts logged:** [ai-prompts/design.md](ai-prompts/design.md) *(to be appended during implementation)*

---

### 3. Implementation ✅ (Phases 1–4)

**Goal:** Build Next.js app per `implementation-plan.md` Phases 1–4.

**Completed:**

| Phase | Outcome |
|-------|---------|
| Foundation | Next.js, Docker MongoDB, dual-token auth, models, CSV seed — `docs/phase1-foundation.md` |
| RBAC | Permission → Role → User; ticket + user APIs — `npm run test:rbac` (17 passed) |
| Tickets API | List (pagination/search/filter), create, patch, state machine — `npm run test:rbac` |
| Comments | Add/delete, audit bump — `npm run test:comments` (10 passed) |
| UI | `/login`, `/register`, `/dashboard/tickets`, detail page, Save + toast — `docs/phase_4_frontend.md` |

**Approach used:** One phase per Agent session; `@decisions-notes.md` and `@api-contract.md` at session start; docs updated after each feature per `.cursor/rules/documentation-sync.mdc`.

**AI prompts logged:** [ai-prompts/implementation.md](ai-prompts/implementation.md)

---

### 4. Testing — Complete

**Goal:** Mandatory state-machine integration tests + API tests per `test-strategy.md`.

**Done:**
- `scripts/test-auth.mjs` — 13 auth smoke tests (`npm run test:auth`)
- `scripts/test-rbac.mjs` — 22 RBAC smoke tests (`npm run test:rbac`)
- `scripts/test-comments.mjs` — 10 comment smoke tests (`npm run test:comments`)
- `scripts/test-all.mjs` — full orchestrator (`npm run test:all` — **89 total**: 45 smoke + 44 Jest)
- Jest suites in `tests/unit/` and `tests/integration/`
- Results recorded in `test-results.md`

**AI prompts logged:** [ai-prompts/testing.md](ai-prompts/testing.md)

---

### 5. Debugging — Complete (no blocking bugs)

**Goal:** Fix bugs found during development and testing.

**Done:**
- One known dev behavior logged: double `GET /api/tickets/:id` on detail — see [debugging-notes.md](debugging-notes.md)

**AI prompts logged:** [ai-prompts/debugging.md](ai-prompts/debugging.md)

---

### 6. Code Review — Complete

**Goal:** Self-review before submission; fix issues.

**Done:**
- Self-review checklist completed — [code-review-notes.md](code-review-notes.md)
- 2 fixes applied (admin users UI, permission sync on `403`) — [review-fixes.md](review-fixes.md)
- 6 items deferred (post-MVP polish)
- Manual QA scenarios documented in [test-strategy.md](test-strategy.md)

**Remaining:** Open PR using [pr-description.md](pr-description.md) (optional screenshots).

**AI prompts logged:** [ai-prompts/code-review.md](ai-prompts/code-review.md)

---

### 7. Documentation — Ongoing

**Goal:** Keep assessment markdown aligned with code; demonstrate AI-assisted process.

**How Cursor is used:**

| Mechanism | Purpose |
|-----------|---------|
| `.cursor/rules/documentation-sync.mdc` | Always-on rule: update mapped docs after code changes |
| `.cursor/hooks.json` (stop hook) | Session-end reminder to sync docs |
| `docs/DOCUMENTATION_MAP.md` | Code change → which `.md` files to update |
| `ai-prompts/` | Append prompts by phase for evaluator review |

**Completed so far:** Full planning doc suite, Cursor workflow README, this file.

**AI prompts logged:** [ai-prompts/documentation.md](ai-prompts/documentation.md)

---

## Ask vs Agent Pattern

This project uses a deliberate two-mode workflow:

```
Ask     →  Explore requirements, tradeoffs, clarifications
         ↓
Review  →  Human confirms decisions (decisions-notes.md)
         ↓
Agent   →  Write docs, scaffold code, implement, test
         ↓
Agent   →  Sync markdown files + append ai-prompts/
```

**Ask mode examples used:**
- "Explain required repository structure"
- "Requirements analysis overview from business-requirement_given.md"
- "Can we have project-specific access?" → deferred to future
- "How to rotate pepper carefully?" → documented for future AWS SSM

**Agent mode examples used:**
- Scaffold entire repo structure
- Create `decisions-notes.md` and update all planning docs
- Update `cursor-workflow/README.md` and `tool-workflow.md`

---

## What Worked Well

1. **Ask before Agent for planning** — Reduced rework by agreeing on stack, API shape, and immutability rules before any code.
2. **`decisions-notes.md` as single source of truth** — Agent sessions stay aligned when this file is referenced.
3. **Documentation sync rule + stop hook** — Ensures assessment structure stays populated as code grows.
4. **`ai-prompts/` logging** — Creates auditable trail of AI assistance for evaluators.
5. **Phased `implementation-plan.md`** — Clear handoff from planning through Phase 6; all milestones complete.

---

## What I Changed Manually

| Item | Notes |
|------|-------|
| Planning decisions | Approved 2026-07-23 in `decisions-notes.md` |
| Tool selection | Chose Cursor over Kiro/other tools for this assessment |
| Scope boundaries | Explicitly deferred project scoping, pepper rotation, and file attachments after discussion |
| Ticket detail UX | Changed auto-save on dropdown to explicit Save/Cancel + toast feedback |
| Phase 6 delivery | `pr-description.md`, `reflection.md`, `final-ai-usage-summary.md` — complete |

---

## Persistent Project Context (Cursor Rules & Hooks)

| Asset | Location | Role |
|-------|----------|------|
| Documentation sync rule | `.cursor/rules/documentation-sync.mdc` | Guides Agent to update docs with code |
| Stop hook | `.cursor/hooks.json` | Prompts doc sync at session end |
| Doc map | `docs/DOCUMENTATION_MAP.md` | Maps code areas to markdown files |

These satisfy the assessment stretch item: *"Reusable prompt templates, rules, or specs (persistent project context)"*.

---

## Tool-Specific Details

Full Cursor reference (session prompts, phase table, tips, gotchas):

**[tool-specific/cursor-workflow/README.md](tool-specific/cursor-workflow/README.md)**

---

## Related Documents

| Document | Purpose |
|----------|---------|
| [decisions-notes.md](decisions-notes.md) | All agreed decisions |
| [implementation-plan.md](implementation-plan.md) | Build phases and status |
| [final-ai-usage-summary.md](final-ai-usage-summary.md) | Complete — project submission |
| [ai-prompts/](ai-prompts/) | Full prompt history by phase |
