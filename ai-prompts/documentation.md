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

**Verified manually:** pending user review

### 2026-07-23 — Future attachments spec

**Docs updated:** `decisions-notes.md`, `requirements-analysis.md`, `data-model.md`, `api-contract.md`, `design-notes.md`, `acceptance-criteria.md`, `implementation-plan.md`, `ui-flow.md`, `test-strategy.md`, `tool-specific/cursor-workflow/README.md`, `tool-workflow.md`

**Prompt:** Add attachments future spec to all relevant docs.

**Outcome:** Post-MVP attachments on tickets and comments documented (max 3 MB; `.txt`, `.md`, `.pdf`, `.csv`, `.xlsx`, `.xls`).

**Verified manually:** pending user review

### 2026-07-23 — RBAC + test:all documentation sync

**Docs updated:** `data-model.md`, `api-contract.md`, `design-notes.md`, `decisions-notes.md`, `acceptance-criteria.md`, `test-strategy.md`, `test-results.md`, `implementation-plan.md`, `database/setup-notes.md`, `before_phase_2_check.md`, `README.md`, `.env.example`, `docs/DOCUMENTATION_MAP.md`, `ai-prompts/rbac-implementation.md`, `ai-prompts/implementation.md`, `ai-prompts/testing.md`

**Prompt:** Update all relevant .md files and add RBAC implementation prompt to ai-prompts folder.

**Outcome:** Docs reflect RBAC module, ticket/user APIs, smoke tests, and `npm run test:all`. Full prompt archived in `ai-prompts/rbac-implementation.md`.

**Verified manually:** yes
