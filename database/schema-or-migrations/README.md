# Schema / Migrations

> Last updated: 2026-07-23

This project uses **Mongoose schemas**, not SQL migration files.

## Canonical schema source

| Model | File |
|-------|------|
| User | [`lib/models/User.js`](../../lib/models/User.js) |
| Ticket | [`lib/models/Ticket.js`](../../lib/models/Ticket.js) |
| Comment | [`lib/models/Comment.js`](../../lib/models/Comment.js) |

Entity definitions and field specs: [`data-model.md`](../../data-model.md)

Indexes are declared on the Mongoose schemas and created when the app connects to MongoDB.

## Pre-Phase 2 gate

Complete [`before_phase_2_check.md`](../../before_phase_2_check.md) before starting ticket APIs.
