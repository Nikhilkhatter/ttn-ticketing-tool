# Acceptance Criteria

> Last updated: <!-- YYYY-MM-DD -->

Testable conditions that define "done" for this project. Mark items `[x]` when implemented **and** tested.

Derived from [business-requirement_given.md](business-requirement_given.md). See also [requirements-analysis.md](requirements-analysis.md).

## Ticket Management
- [ ] User can create a ticket with title and description
- [ ] User can view a list of tickets
- [ ] User can view a single ticket by ID
- [ ] User can update ticket status
- [ ] User can set ticket priority
- [ ] <!-- Add more criteria as scope is defined -->

## Data & Persistence

- [ ] Tickets persist across app restarts
- [ ] Database schema matches [data-model.md](data-model.md)
- [ ] Seed data loads successfully — see [database/seed-data/](database/seed-data/)

## API

- [ ] All endpoints in [api-contract.md](api-contract.md) are implemented
- [ ] API returns appropriate error responses for invalid input
- [ ] <!-- -->

## UI

- [ ] All screens in [ui-flow.md](ui-flow.md) are implemented
- [ ] User can complete primary flows without errors
- [ ] <!-- -->

## Quality

- [ ] Tests pass — see [test-results.md](test-results.md)
- [ ] No critical issues in [code-review-notes.md](code-review-notes.md) remain open
- [ ] README setup instructions work on a clean environment

## Notes

<!-- Link criteria to test cases or PRs when helpful -->
