# Documentation Sync Map

Single source of truth for which markdown files to update when the codebase changes.

## Quick Reference

| When you change… | Update these files |
|------------------|-------------------|
| `src/**` API routes or controllers | `api-contract.md`, `design-notes.md` |
| `lib/models/**` | `data-model.md`, `database/setup-notes.md`, `before_phase_2_check.md` |
| `src/**` UI pages or components | `ui-flow.md`, `design-notes.md` |
| New feature or scope change | `requirements-analysis.md`, `acceptance-criteria.md`, `implementation-plan.md` |
| `tests/**` or test approach | `test-strategy.md`, `test-results.md` (after running tests) |
| Bug fix | `debugging-notes.md` |
| Self-review or fixes | `code-review-notes.md`, `review-fixes.md` |
| Ready to open PR | `pr-description.md` |
| Milestone or project end | `reflection.md`, `final-ai-usage-summary.md` |
| Any AI-assisted work | `ai-prompts/<phase>.md` |
| Tool usage patterns | `tool-workflow.md`, `tool-specific/cursor-workflow/` |
| Setup or run instructions | `README.md` |
| Candidate / submission info | `candidate-info.md` |
| Assessment brief (read-only reference) | `business-requirement_given.md` |
| Decisions and clarifications | `decisions-notes.md` |

## Required Repository Files

```
ttn-ticketing-app/
  README.md
  business-requirement_given.md
  decisions-notes.md
  candidate-info.md
  tool-workflow.md
  requirements-analysis.md
  acceptance-criteria.md
  implementation-plan.md
  design-notes.md
  api-contract.md
  data-model.md
  ui-flow.md
  test-strategy.md
  src/
  tests/
  database/
    schema-or-migrations/
    seed-data/
    setup-notes.md
  test-results.md
  debugging-notes.md
  code-review-notes.md
  review-fixes.md
  pr-description.md
  reflection.md
  final-ai-usage-summary.md
  ai-prompts/
    planning.md
    design.md
    implementation.md
    testing.md
    debugging.md
    code-review.md
    documentation.md
  tool-specific/
    cursor-workflow/
    kiro-specs/
    other-tool-workflow/
```

## Update Rules

1. **Update only affected docs** — do not rewrite unrelated sections.
2. **Set `Last updated: YYYY-MM-DD`** at the top of each changed file.
3. **Mark acceptance criteria** `[x]` when implemented and tested.
4. **Append to `ai-prompts/`** — never delete prior prompt entries.
5. **Keep docs aligned** — `api-contract.md`, `data-model.md`, and `ui-flow.md` must match each other and `src/`.

## Phase Guide

| Phase | Primary docs |
|-------|--------------|
| Kickoff | `README.md`, `candidate-info.md`, `tool-workflow.md`, `business-requirement_given.md`, `decisions-notes.md` |
| Planning | `requirements-analysis.md`, `acceptance-criteria.md`, `implementation-plan.md` (derive from brief + `decisions-notes.md`) |
| Design | `design-notes.md`, `api-contract.md`, `data-model.md`, `ui-flow.md` |
| Phase 1 build | `docs/phase1-foundation.md`, `lib/`, `app/`, `database/` + sync design docs |
| Pre-Phase 2 gate | `before_phase_2_check.md` — complete before ticket APIs |
| Test | `test-strategy.md`, `test-results.md` |
| Debug | `debugging-notes.md` |
| Review | `code-review-notes.md`, `review-fixes.md` |
| Ship | `pr-description.md`, `reflection.md`, `final-ai-usage-summary.md` |

## Cursor Integration

- Rule: `.cursor/rules/documentation-sync.mdc`
- Hook: `.cursor/hooks.json` (`stop` event reminds agent to sync docs)
