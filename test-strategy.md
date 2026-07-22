# Test Strategy

> Last updated: <!-- YYYY-MM-DD -->

## Goals

- Verify acceptance criteria in [acceptance-criteria.md](acceptance-criteria.md)
- Catch regressions in API and core logic
- Document how to run tests in [test-results.md](test-results.md)

## Test Levels

| Level | Scope | Tool | Location |
|-------|-------|------|----------|
| Unit | Functions, validators, utilities | <!-- e.g. Jest --> | `tests/unit/` |
| Integration | API + database | <!-- --> | `tests/integration/` |
| E2E | Full user flows (optional) | <!-- --> | `tests/e2e/` |

## What We Test

### API

- [ ] `GET /tickets` — returns list
- [ ] `POST /tickets` — creates with valid input
- [ ] `POST /tickets` — rejects missing title
- [ ] `GET /tickets/:id` — returns ticket / 404
- [ ] `PATCH /tickets/:id` — updates fields
- [ ] `DELETE /tickets/:id` — removes ticket

### Business Logic

- [ ] Status transitions (if rules exist)
- [ ] Default priority on create
- [ ] <!-- -->

### UI (if applicable)

- [ ] Create ticket flow
- [ ] List displays tickets
- [ ] <!-- -->

## What We Don't Test (and Why)

<!-- e.g. third-party libraries, trivial getters -->

## Test Data

- Use seed data from [database/seed-data/](database/seed-data/) or fixtures in `tests/`
- Reset DB between integration tests

## Running Tests

```bash
# All tests
# npm test

# With coverage
# npm run test:coverage

# Single file
# npm test -- path/to/test
```

## Coverage Targets

| Area | Target |
|------|--------|
| API routes | <!-- e.g. 80% --> |
| Core services | <!-- --> |
