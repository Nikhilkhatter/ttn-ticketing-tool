# Database Setup Notes

> Last updated: 2026-07-23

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

# 4. Seed users from CSV
npm run db:seed

# 5. (Optional) Seed sample tickets
npm run db:seed:tickets
```

## Collections

| Collection | Purpose |
|------------|---------|
| `users` | Auth + assignee references |
| `tickets` | Support tickets |
| `comments` | Ticket comments |

Schemas defined in [schema-or-migrations/](schema-or-migrations/) (Mongoose models).

## Seed Data

| File | Contents |
|------|----------|
| [seed-data/users.csv](seed-data/users.csv) | 100+ users: `name`, `email`, `password`, `role` |
| [seed-data/tickets.csv](seed-data/tickets.csv) | Optional sample tickets |

**CSV format (users.csv):**

```csv
name,email,password,role
Alice Agent,alice@example.com,password123,AGENT
Bob Manager,bob@example.com,password123,MANAGER
```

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
npm run db:reset    # drop collections, re-seed
```

## Testing

Integration tests use `mongodb-memory-server` for isolated in-memory DB. No manual MongoDB required for `npm test` (Phase 5).

**Phase 1 auth smoke tests** (users must be seeded via `npm run db:seed`):

```bash
npm run test:auth
```

Script: [`scripts/test-auth.mjs`](../scripts/test-auth.mjs)
- Auto-starts Next.js if not responding
- Auto-starts Docker MongoDB if disconnected (`AUTO_START_DOCKER=true` by default; set `false` for Atlas)
- 13 pass/fail checks — results in [test-results.md](../test-results.md)

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Connection refused | Check MongoDB is running; verify `MONGODB_URI` |
| Auth failed (Atlas) | Check IP whitelist and credentials |
| Duplicate email on seed | Run `db:reset` or use upsert in seed script |
| Slow search | Add text index on title/description |

## Related

- [data-model.md](../data-model.md)
- [api-contract.md](../api-contract.md)
- [decisions-notes.md](../decisions-notes.md)
