# Database Setup Notes

> Last updated: <!-- YYYY-MM-DD -->

## Database Choice

<!-- e.g. SQLite for local dev, PostgreSQL for production -->

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | Connection string | `sqlite:./data/app.db` |

## Initial Setup

```bash
# 1. Create database (if needed)
# 2. Run migrations
# npm run db:migrate

# 3. Load seed data
# npm run db:seed
```

## Migrations

Schema files live in [schema-or-migrations/](schema-or-migrations/).

```bash
# Run migrations
# npm run db:migrate

# Rollback (if supported)
# npm run db:rollback
```

## Seed Data

Sample data in [seed-data/](seed-data/).

```bash
# Load seeds
# npm run db:seed
```

## Reset Database (Development)

```bash
# Drop, migrate, seed — adjust command for your stack
# npm run db:reset
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Connection refused | <!-- Check DB is running, URL is correct --> |
| Migration failed | <!-- Check logs, schema conflicts --> |

## Related

- [data-model.md](../data-model.md)
- [api-contract.md](../api-contract.md)
