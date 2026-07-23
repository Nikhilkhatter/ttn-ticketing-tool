# AI Prompts — Planning

> Append new entries at the bottom. Do not delete prior entries.

## Entry Template

```markdown
### YYYY-MM-DD — <!-- short title -->

**Goal:** <!-- what you wanted to achieve -->

**Prompt:**
<!-- paste or paraphrase the prompt -->

**Outcome:** <!-- what the AI produced -->

**Verified manually:** yes / no — <!-- notes -->
```

---

## Entries

### 2026-07-23 — Repository scaffold

**Goal:** Create the required TTN repository structure with templated markdown files.

**Prompt:** Scaffold the full assessment repo structure with documentation templates.

**Outcome:** Initial folder and markdown scaffold created.

**Verified manually:** yes

### 2026-07-23 — Requirements analysis and decisions documentation

**Goal:** Capture all planning decisions, clarifications, and update associated design docs for review.

**Prompt:** Create decisions-notes.md and update requirements-analysis, design-notes, api-contract, data-model, ui-flow, acceptance-criteria, implementation-plan, test-strategy based on discussed decisions.

**Outcome:** Full planning documentation suite aligned with Next.js + MongoDB stack, immutable title/description, paginated search/filter API, audit trail, deferred project scoping.

**Verified manually:** yes — reviewed during Phase 6 doc validation

### 2026-07-23 — Future attachments spec

**Goal:** Document post-MVP file attachment support for tickets and comments.

**Prompt:** Add attachments future spec to all relevant docs (max 3 MB, doc types only).

**Outcome:** Updated decisions-notes, requirements-analysis, data-model, api-contract, design-notes, acceptance-criteria, implementation-plan, ui-flow, test-strategy, cursor-workflow.

**Verified manually:** yes — reviewed during Phase 6 doc validation

### 2026-07-23 — Auth pepper, comment length, future secret rotation

**Goal:** Document bcrypt + ENV_SECRET_KEY pepper, comment max 2000 chars, defer pepper rotation to AWS SSM future upgrade.

**Prompt:** Update relevant .md files for password hashing, comment validation, and future ENV_SECRET_KEY rotation.

**Outcome:** Updated decisions-notes, data-model, api-contract, design-notes, setup-notes, requirements-analysis, test-strategy, acceptance-criteria, ui-flow, README.

**Verified manually:** yes

### 2026-07-23 — Approve decisions; JavaScript over TypeScript

**Goal:** Approve planning for Phase 1; use JavaScript (no TypeScript); update candidate-info.

**Prompt:** Remove TypeScript from project, update candidate-info.md, approve decisions before Phase 1.

**Outcome:** decisions-notes approved; implementation-plan Phase 0 complete; JS stack documented across docs.

**Verified manually:** yes
