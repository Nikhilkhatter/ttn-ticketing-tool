# Code Review Notes

> Last updated: 2026-07-23  
> **Status:** Phase 6 — self-review pending before PR submission.

Self-review findings before opening a PR. Add items as you review your own code.

## Review Checklist

- [ ] Code matches [api-contract.md](api-contract.md) and [data-model.md](data-model.md)
- [ ] UI matches [ui-flow.md](ui-flow.md)
- [ ] No hardcoded secrets or credentials
- [ ] Input validation on API boundaries
- [ ] Error handling is consistent
- [ ] Tests cover critical paths — see [test-strategy.md](test-strategy.md)
- [ ] README setup steps are accurate
- [ ] No dead code or commented-out blocks left behind

## Findings

| # | Area | Issue | Severity | Status |
|---|------|-------|----------|--------|
| 1 | <!-- file/module --> | <!-- description --> | <!-- Low/Med/High --> | <!-- Open/Fixed --> |

## Security Review

<!-- Auth, injection, XSS, data exposure — note N/A if out of scope -->

## Performance Notes

<!-- N+1 queries, unnecessary re-renders, etc. -->

## Style & Maintainability

<!-- Naming, structure, duplication -->

## Positive Observations

<!-- What was done well -->

## Related

- Fixes applied: [review-fixes.md](review-fixes.md)
