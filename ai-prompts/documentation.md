# AI Prompts — Documentation

> Append new entries at the bottom.

## Entry Template

```markdown
### YYYY-MM-DD — <!-- short title -->

**Docs updated:**

**Prompt:**

**Outcome:**

**Verified manually:** yes / no
```

---

## Entries

### 2026-07-23 — Cursor workflow README

**Docs updated:** `tool-specific/cursor-workflow/README.md`

**Prompt:** Read and update Cursor Workflow README based on planning discussions.

**Outcome:** Full Cursor-specific workflow with session prompts, phase table, doc sync rules, tips/gotchas.

**Verified manually:** yes

### 2026-07-23 — Tool workflow (tool-agnostic)

**Docs updated:** `tool-workflow.md`

**Prompt:** Fill in tool-workflow.md from Cursor workflow for assessment submission.

**Outcome:** End-to-end narrative of Ask vs Agent usage per phase; links to cursor-workflow and ai-prompts.

**Verified manually:** yes — reviewed during Phase 6 doc validation

### 2026-07-23 — Future attachments spec

**Docs updated:** `decisions-notes.md`, `requirements-analysis.md`, `data-model.md`, `api-contract.md`, `design-notes.md`, `acceptance-criteria.md`, `implementation-plan.md`, `ui-flow.md`, `test-strategy.md`, `tool-specific/cursor-workflow/README.md`, `tool-workflow.md`

**Prompt:** Add attachments future spec to all relevant docs.

**Outcome:** Post-MVP attachments on tickets and comments documented (max 3 MB; `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls`).

**Verified manually:** yes — reviewed during Phase 6 doc validation

### 2026-07-23 — RBAC + test:all documentation sync

**Docs updated:** `data-model.md`, `api-contract.md`, `design-notes.md`, `decisions-notes.md`, `acceptance-criteria.md`, `test-strategy.md`, `test-results.md`, `implementation-plan.md`, `database/setup-notes.md`, `before_phase_2_check.md`, `README.md`, `.env.example`, `docs/DOCUMENTATION_MAP.md`, `ai-prompts/rbac-implementation.md`, `ai-prompts/implementation.md`, `ai-prompts/testing.md`

**Prompt:** Update all relevant .md files and add RBAC implementation prompt to ai-prompts folder.

**Outcome:** Docs reflect RBAC module, ticket/user APIs, smoke tests, and `npm run test:all`. Full prompt archived in `ai-prompts/rbac-implementation.md`.

**Verified manually:** yes

### 2026-07-23 — Full documentation sync (Phase 4 complete)

**Docs updated:** `implementation-plan.md`, `acceptance-criteria.md`, `ui-flow.md`, `README.md`, `test-strategy.md`, `test-results.md`, `design-notes.md`, `docs/phase_4_frontend.md`, `docs/DOCUMENTATION_MAP.md`, `database/setup-notes.md`, `requirements-analysis.md`, `api-contract.md`, `decisions-notes.md`, `before_phase_2_check.md`, `tool-workflow.md`, `tool-specific/cursor-workflow/README.md`, `docs/phase_3_comments_api.md`, `ai-prompts/*`, `pr-description.md`, `reflection.md`, `final-ai-usage-summary.md`, `code-review-notes.md`, `review-fixes.md`, `debugging-notes.md`

**Prompt:** Review all files and update all .md where required after Phase 4 UI + Save/toast UX.

**Outcome:** Docs reflect Phase 4 completion, 45 smoke tests (at time; later 22 RBAC), explicit Save/Cancel UX, RBAC assignee rules. Superseded by Phase 5–6 sync below.

**Verified manually:** yes

### 2026-07-23 — Full documentation validation (Phase 6)

**Docs updated:** All project `.md` files — test counts (89 total, RBAC 22), decisions (`DELETE` ticket, `/dashboard/users`, permission sync), `requirements-analysis.md` assumptions, `debugging-notes.md`, `before_phase_2_check.md`, `database/setup-notes.md`, phase docs, `tool-workflow.md`, `cursor-workflow/README.md`, `candidate-info.md` (Jul 22 start, 24h), `reflection.md`

**Prompt:** Validate all .md files and decisions for consistency after code review and delivery.

**Outcome:** Corrected outdated counts, fixed wrong assumption (equal permissions), aligned Phase 6 status, expanded debugging log.

**Verified manually:** yes — cross-file grep for stale references
