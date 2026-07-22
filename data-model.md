# Data Model

> Last updated: <!-- YYYY-MM-DD -->

## Entity Relationship Overview

```
<!-- e.g.
Ticket
  - id (PK)
  - title
  - description
  - status
  - priority
  - createdAt
  - updatedAt
-->
```

## Entities

### Ticket

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string (UUID) | Yes | Primary key |
| `title` | string | Yes | Short summary |
| `description` | text | No | Full details |
| `status` | enum | Yes | `open`, `in_progress`, `closed` |
| `priority` | enum | Yes | `low`, `medium`, `high` |
| `createdAt` | timestamp | Yes | Auto-set on create |
| `updatedAt` | timestamp | Yes | Auto-set on update |

### <!-- Add more entities as needed -->

## Enums

### TicketStatus

| Value | Description |
|-------|-------------|
| `open` | Newly created, not yet worked |
| `in_progress` | Being worked on |
| `closed` | Resolved or cancelled |

### TicketPriority

| Value | Description |
|-------|-------------|
| `low` | Can wait |
| `medium` | Normal priority (default) |
| `high` | Urgent |

## Relationships

<!-- e.g. Ticket belongs to User (assignee) — if in scope -->

## Indexes

<!-- Fields indexed for query performance -->

## Related Files

- Schema/migrations: [database/schema-or-migrations/](database/schema-or-migrations/)
- Seed data: [database/seed-data/](database/seed-data/)
- API mapping: [api-contract.md](api-contract.md)
