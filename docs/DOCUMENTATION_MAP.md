# Documentation Sync Map

> Last updated: 2026-07-23 (Phase 6 complete)

Single source of truth for which markdown files to update when the codebase changes.

## Quick Reference

| When you change… | Update these files |
|------------------|-------------------|
| `app/api/**` routes | `api-contract.md`, `design-notes.md` |
| `lib/models/**` or RBAC constants | `data-model.md`, `database/setup-notes.md` |
| `lib/auth/**` (RBAC, tokens) | `design-notes.md`, `decisions-notes.md`, `api-contract.md` |
| `app/**` UI or `components/**` | `ui-flow.md`, `design-notes.md` |
| `scripts/test-*.mjs`, `tests/**` | `test-strategy.md`, `test-results.md`, `README.md` |
| New feature or scope change | `requirements-analysis.md`, `acceptance-criteria.md`, `implementation-plan.md` |
| Bug fix | `debugging-notes.md` |
| Self-review or fixes | `code-review-notes.md`, `review-fixes.md` |
| Ready to open PR / verify submission | `SUBMISSION-VERIFY.md`, `pr-description.md` |
| Milestone or project end | `reflection.md`, `final-ai-usage-summary.md` |
| Any AI-assisted work | `ai-prompts/<phase>.md` |
| Setup or run instructions | `README.md`, `database/setup-notes.md` |
| Decisions and clarifications | `decisions-notes.md` |

## Required Repository Files

```
ticketing-app/
  README.md
  implementation-plan.md
  acceptance-criteria.md
  test-strategy.md
  test-results.md
  data-model.md
  api-contract.md
  design-notes.md
  decisions-notes.md
  before_phase_2_check.md
  app/
  lib/
    models/
    auth/
    constants/
    services/
  scripts/
    test-all.mjs
    test-auth.mjs
    test-rbac.mjs
    test-comments.mjs
    seed-rbac.mjs
    reset-users.mjs
    seed-users.mjs
  database/
    seed-data/
    setup-notes.md
  ai-prompts/
    rbac-implementation.md
    implementation.md
    testing.md
```

## Phase Guide

| Phase | Primary docs |
|-------|--------------|
| Phase 1 | `docs/phase1-foundation.md`, auth + seed |
| Pre-Phase 2 | `before_phase_2_check.md`, `docs/pre-phase_2_doc_sync.md` |
| Phase 1.5 RBAC | `ai-prompts/rbac-implementation.md`, `data-model.md`, `api-contract.md` |
| Phase 2 Tickets | `api-contract.md`, `test:rbac` |
| Phase 3 Comments | `docs/phase_3_comments_api.md`, `api-contract.md` |
| Phase 4 UI | `docs/phase_4_frontend.md`, `ui-flow.md` |
| Phase 5 Tests | `test-strategy.md`, `tests/unit/`, `tests/integration/` |
| Phase 6 Delivery | `pr-description.md`, `reflection.md`, `final-ai-usage-summary.md`, `candidate-info.md` |
| Code review / bugs | `code-review-notes.md`, `review-fixes.md`, `debugging-notes.md` |
| Test | `npm run test:all` — 89 total — record in `test-results.md` |

## Update Rules

1. **Update only affected docs** — do not rewrite unrelated sections.
2. **Set `Last updated: YYYY-MM-DD`** at the top of each changed file.
3. **Mark acceptance criteria** `[x]` when implemented and tested.
4. **Append to `ai-prompts/`** — never delete prior prompt entries.
5. **Keep docs aligned** — `api-contract.md`, `data-model.md`, and `lib/models/` must match.

## Cursor Integration

- Rule: `.cursor/rules/documentation-sync.mdc`
- Hook: `.cursor/hooks.json` (`stop` event reminds agent to sync docs)
