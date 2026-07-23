# Before Phase 2 Checklist

> Last updated: 2026-07-23
>
> Gate: complete all items before starting Phase 2 (Ticket API + state machine).

## Findings

Phase 1 implemented Mongoose schemas in [`lib/models/`](lib/models/) (`User.js`, `Ticket.js`, `Comment.js`), but several docs still pointed to [`database/schema-or-migrations/`](database/schema-or-migrations/) as the schema source. That folder only held a generic SQL/Prisma placeholder — not the actual models. This checklist ensures code and documentation agree before Phase 2 work begins.

## 1. Schema implementation

- [x] User, Ticket, Comment Mongoose models exist in `lib/models/`
- [x] Fields, enums, and indexes match [`data-model.md`](data-model.md)

## 2. Documentation accuracy

- [x] `data-model.md` Related Files points to `lib/models/`
- [x] `database/setup-notes.md` Collections section points to `lib/models/`
- [x] `docs/DOCUMENTATION_MAP.md` models row points to `lib/models/`
- [x] `database/schema-or-migrations/` no longer implies schemas live there

## 3. Phase 1 foundation verified

- [x] `npm run db:seed` — 105 users in MongoDB
- [x] `npm run test:auth` — 13 passed, 0 failed

## Sign-off

- [x] All checks above pass → proceed to Phase 2

## Related

- Plan: [docs/pre-phase_2_doc_sync.md](docs/pre-phase_2_doc_sync.md)
- Implementation plan: [implementation-plan.md](implementation-plan.md)
