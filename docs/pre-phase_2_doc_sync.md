# Pre-Phase 2 Checks and Doc Sync

> Last updated: 2026-07-23  
> Status: **Complete**

## Context

Phase 1 Mongoose schemas are implemented in [`lib/models/User.js`](../lib/models/User.js), [`lib/models/Ticket.js`](../lib/models/Ticket.js), and [`lib/models/Comment.js`](../lib/models/Comment.js) and align with [`data-model.md`](../data-model.md). The gap was **documentation and folder pointers** — several docs still claimed schemas live under [`database/schema-or-migrations/`](../database/schema-or-migrations/), which only contained a generic SQL/Prisma placeholder.

**Out of scope** (no optional items):
- Text search index on tickets
- Ticket/comment seed scripts or sample data
- Service-layer immutability enforcement (Phase 2 work)
- Broader `src/**` → `app/**` / `lib/**` doc-map rewrite beyond schema-related rows

## What was done

### Step 1: `before_phase_2_check.md`

Created repo-root gate checklist at [`before_phase_2_check.md`](../before_phase_2_check.md).

### Step 2: Schema documentation pointers

| File | Change |
|------|--------|
| [`data-model.md`](../data-model.md) | Related Files → `lib/models/` |
| [`database/setup-notes.md`](../database/setup-notes.md) | Collections section → `lib/models/`; removed non-existent `db:seed:tickets` step |
| [`docs/DOCUMENTATION_MAP.md`](DOCUMENTATION_MAP.md) | Models row → `lib/models/**`; added Pre-Phase 2 gate row |
| [`implementation-plan.md`](../implementation-plan.md) | Pre-Phase 2 section + Phase 2 prerequisite link |

### Step 3: `database/schema-or-migrations/`

Replaced [`.gitkeep`](../database/schema-or-migrations/.gitkeep) with [`README.md`](../database/schema-or-migrations/README.md) pointing to `lib/models/`.

### Step 4: Verification

- `npm run db:seed` — 105 users
- `npm run test:auth` — 13 passed, 0 failed

## Flow

```mermaid
flowchart TD
  phase1Done[Phase1_Foundation_Done]
  createCheck[Create_before_phase_2_check.md]
  fixDocs[Fix_doc_pointers]
  fixFolder[Add_schema_or_migrations_README]
  verify[Run_test_auth_and_review]
  phase2[Start_Phase2_Ticket_API]

  phase1Done --> createCheck
  createCheck --> fixDocs
  fixDocs --> fixFolder
  fixFolder --> verify
  verify --> phase2
```

## Files modified

| Action | Path |
|--------|------|
| Create | `before_phase_2_check.md` |
| Create | `database/schema-or-migrations/README.md` |
| Create | `docs/pre-phase_2_doc_sync.md` |
| Delete | `database/schema-or-migrations/.gitkeep` |
| Update | `data-model.md`, `database/setup-notes.md`, `docs/DOCUMENTATION_MAP.md`, `implementation-plan.md` |

No application code changes — docs and folder clarity only.
