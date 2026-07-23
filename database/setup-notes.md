# Database Setup Notes

> Last updated: 2026-07-23 (Phase 6 complete)

MongoDB for the Support Ticket Management System. Schema: [data-model.md](../data-model.md)

## Database Choice

**MongoDB** — document store for users, tickets, and comments. Supports scale for 1000+ users and high ticket volume.

Options:
- **Local:** MongoDB Community Server or Docker
- **Cloud:** MongoDB Atlas (free tier for development)

## Environment Variables

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `MONGODB_URI` | Yes | Connection string | `mongodb://localhost:27017/ticketing-app` |
| `MONGODB_DB_NAME` | No | Database name | `ticketing-app` |
| `ENV_SECRET_KEY` | Yes | Pepper for bcrypt password hashing **and** refresh-token hash pepper | *(generate with `openssl rand -base64 32`)* |
| `ACCESS_TOKEN_SECRET` | Yes | Access JWT signing secret | *(generate securely, never commit)* |
| `REFRESH_TOKEN_SECRET` | Yes | Refresh JWT signing secret | *(generate securely, never commit)* |
| `ACCESS_TOKEN_EXPIRY` | No | Access token lifetime (default `15m`) | `15m` |
| `REFRESH_TOKEN_EXPIRY` | No | Refresh token lifetime (default `30d`) | `30d` |
| `BCRYPT_ROUNDS` | No | bcrypt cost factor (default `12`) | `12` |

Store in `.env.local` — see `.env.example` (to be created in Phase 1). **Never commit** secret values.

### Password hashing (seed + register + login)

```text
passwordHash = bcrypt(plainPassword + ENV_SECRET_KEY, BCRYPT_ROUNDS)
```

CSV seed reads plain passwords from `users.csv` and hashes with the same logic as register. If `ENV_SECRET_KEY` changes without migration, existing users cannot log in.

**Future:** `ENV_SECRET_KEY` loaded from AWS SSM Parameter Store; rotation via dual-pepper — see [decisions-notes.md](../decisions-notes.md).

## Initial Setup

```bash
# 1. Ensure MongoDB is running
# Local: mongod
# Docker: docker run -d -p 27017:27017 mongo

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env.local
# Edit MONGODB_URI

# 4. Seed RBAC + users from CSV
npm run db:seed:rbac
npm run db:seed
# Or combined:
npm run db:seed
```

## Collections

| Collection | Purpose |
|------------|---------|
| `permissions` | RBAC permission definitions |
| `roles` | RBAC roles with permission references |
| `users` | Auth + assignee references; `role` → Role ObjectId |
| `tickets` | Support tickets |
| `comments` | Ticket comments |

Schemas defined in [lib/models/](../../lib/models/) — `Permission.js`, `Role.js`, `User.js`, `Ticket.js`, `Comment.js`. See [data-model.md](../data-model.md).

**RBAC test users** (from `npm run db:seed:rbac`):

| Email | Password | Role |
|-------|----------|------|
| admin@test.com | password123 | ADMIN |
| agent@test.com | password123 | AGENT |
| user@test.com | password123 | USER |

## Seed Data

| File | Contents |
|------|----------|
| [seed-data/users.csv](seed-data/users.csv) | 105 users: `name`, `email`, `password`, `role` (`ADMIN`, `AGENT`, or `USER`) |
| [seed-data/tickets.csv](seed-data/tickets.csv) | Optional sample tickets |

**CSV format (users.csv):**

```csv
name,email,password,role
User 001,user001@example.com,password123,ADMIN
User 002,user002@example.com,password123,AGENT
User 003,user003@example.com,password123,USER
```

CSV roles: **1 ADMIN** (`User 001`), remaining users alternate **AGENT** (even ids) and **USER** (odd ids). Valid values: `ADMIN`, `AGENT`, `USER` only (no `MANAGER`). Role resolved in [`scripts/seed-users.mjs`](../../scripts/seed-users.mjs) via `resolveCsvRoleName()`.

Passwords are hashed on import using `bcrypt(plain + ENV_SECRET_KEY)`. Never commit real passwords or `ENV_SECRET_KEY` in production.

**Example `.env.example` (placeholders only):**

```bash
MONGODB_URI=mongodb://localhost:27017/ticketing-app
ENV_SECRET_KEY=change-me-generate-with-openssl-rand-base64-32
ACCESS_TOKEN_SECRET=change-me-generate-with-openssl-rand-base64-32
REFRESH_TOKEN_SECRET=change-me-generate-with-openssl-rand-base64-32
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=30d
BCRYPT_ROUNDS=12
```

## Indexes

Created on app startup or via migration script:

```javascript
users.createIndex({ email: 1 }, { unique: true })
tickets.createIndex({ updatedAt: -1 })
tickets.createIndex({ status: 1, updatedAt: -1 })
comments.createIndex({ ticketId: 1, createdAt: 1 })
```

## Reset Database (Development)

```bash
# Reset users only (used by test:all before re-seed)
node scripts/reset-users.mjs

# Full fresh test run (Docker + reset users + seed + tests)
npm run test:all
```

## Testing

**Recommended — full run from scratch:**

```bash
npm run test:all
```

Starts Docker MongoDB, resets users, seeds DB, starts dev server on port **3099**, runs smoke (45) + Jest (44) = **89 total**.

**Individual suites:**

```bash
npm run test:auth      # 13 tests — dual-JWT flow
npm run test:rbac      # 22 tests — permission matrix (+ roles API, user PATCH)
npm run test:comments  # 10 tests — comment add/delete + audit
npm test               # 44 tests — Jest unit + integration
```

Scripts: [`scripts/test-all.mjs`](../scripts/test-all.mjs), [`scripts/test-auth.mjs`](../scripts/test-auth.mjs), [`scripts/test-rbac.mjs`](../scripts/test-rbac.mjs), [`scripts/test-comments.mjs`](../scripts/test-comments.mjs)

| Variable | Default | Description |
|----------|---------|-------------|
| `TEST_ALL_PORT` | `3099` | Port for `test:all` dev server |
| `SKIP_SEED` | `false` | Skip reset + seed in `test:all` |
| `TEST_BASE_URL` | `http://localhost:3000` | Override for individual test scripts |

Results: [test-results.md](../test-results.md)

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Connection refused | Check MongoDB is running; verify `MONGODB_URI` |
| Auth failed (Atlas) | Check IP whitelist and credentials |
| Duplicate email on seed | Run `node scripts/reset-users.mjs` then `npm run db:seed` |
| Login 401 for seeded users after env change | `ENV_SECRET_KEY` changed — run `npm run test:all` or reset users + re-seed |
| Tests hang or fail | Port mismatch — use `npm run test:all` (port 3099) or set `TEST_BASE_URL` |
| Slow search | Add text index on title/description |

## Related

- [data-model.md](../data-model.md)
- [api-contract.md](../api-contract.md)
- [decisions-notes.md](../decisions-notes.md)
