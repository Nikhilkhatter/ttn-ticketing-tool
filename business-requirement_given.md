# Business Requirements (Given)

> Source: AI Practical Assessment — Support Ticket Management System  
> Last updated: 2026-07-23

## Project

**Support Ticket Management System**

## Business Context

A small application for managing support tickets. Internal users create, update, comment on, search, and progress tickets through a defined lifecycle.

---

## Core (Mandatory)

### Entities

#### User *(seeded only — no user-management UI required)*

| Field | Description |
|-------|-------------|
| `id` | Unique identifier |
| `name` | User display name |
| `email` | User email |
| `role` | User role |

#### Ticket

| Field | Description |
|-------|-------------|
| `id` | Unique identifier |
| `title` | Ticket title |
| `description` | Ticket description |
| `priority` | Ticket priority |
| `status` | Ticket status |
| `assignedTo` | Assignee (user reference) |
| `createdBy` | Creator (user reference) |
| `createdAt` | Creation timestamp |
| `updatedAt` | Last update timestamp |

#### Comment

| Field | Description |
|-------|-------------|
| `id` | Unique identifier |
| `ticketId` | Parent ticket reference |
| `message` | Comment text |
| `createdBy` | Author (user reference) |
| `createdAt` | Creation timestamp |

### Features

- Create a ticket
- List tickets
- View ticket details
- Update ticket fields (title, description, priority, assignee)
- Change ticket status through the enforced state machine
- Add comments to a ticket
- Keyword search and filter by status
- Persist all data; data survives restart
- Validate required fields; reject invalid input at the backend
- Show meaningful error states in the UI

### Status State Machine *(signature judgment piece — kept in Core)*

| From | To |
|------|-----|
| Open | In Progress |
| In Progress | Resolved |
| Resolved | Closed |
| Open | Cancelled |
| In Progress | Cancelled |

Invalid transitions must be rejected by the backend and handled clearly in the frontend. This is deliberately the hardest part of Core because it is where engineering judgment shows.

**Mandatory test tier:** integration tests that prove the state-machine rules — valid transitions succeed, invalid transitions are rejected.

---

## Stretch (Optional — evidence toward C1.1)

- Third entity or richer data model
- Full user CRUD and role management
- Authentication, protected routes, API authorization checks
- Filter by priority and assignee; sorting; pagination
- Additional test tiers: unit tests and edge-case/failure tests
- API documentation (Swagger / OpenAPI)
- Docker setup, CI workflow
- Reusable prompt templates, rules, or specs (persistent project context)

---

## Core Acceptance Criteria

- [ ] A user can create a ticket via the UI
- [ ] A user can view all tickets from the database
- [ ] A user can open a ticket detail view
- [ ] A user can update ticket fields and reassign
- [ ] A user can add comments
- [ ] Status changes only through valid transitions; invalid ones are rejected
- [ ] Keyword search and status filter work
- [ ] Data remains available after restart
- [ ] Backend validation prevents invalid records
- [ ] No secrets committed to the repo
- [ ] State-machine integration tests pass

---

## Required Repository Structure

Submit a Git repository following this structure as closely as possible:

```
ai-practical-assessment/
  README.md
  candidate-info.md
  tool-workflow.md
  requirements-analysis.md
  acceptance-criteria.md
  implementation-plan.md
  design-notes.md
  api-contract.md   data-model.md   ui-flow.md
  test-strategy.md
  src/   tests/
  database/
    schema-or-migrations   seed-data   setup-notes.md
  test-results.md   debugging-notes.md
  code-review-notes.md   review-fixes.md
  pr-description.md   reflection.md   final-ai-usage-summary.md
  ai-prompts/
    planning.md  design.md  implementation.md
    testing.md  debugging.md  code-review.md  documentation.md
  tool-specific/
    kiro-specs/ | cursor-workflow/ | other-tool-workflow/
```

Fill only the `tool-specific/` folder relevant to your selected tool.

## Related Documents

- [decisions-notes.md](decisions-notes.md) — agreed decisions and clarifications
- [requirements-analysis.md](requirements-analysis.md) — structured analysis
- [acceptance-criteria.md](acceptance-criteria.md) — testable done conditions
