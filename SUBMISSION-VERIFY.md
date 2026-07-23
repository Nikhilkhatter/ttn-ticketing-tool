# Submission Verification Guide

> Last updated: 2026-07-23  
> Step-by-step guide for reviewers (and self-check before submit) to verify the full submission automatically.

Maps to assessment requirements: working frontend/backend, database persistence, setup/seed, README, tests, prompt history, requirements, design, reflection, and PR description.

---

## Prerequisites

| Requirement | Check command | Notes |
|-------------|---------------|-------|
| Node.js 18+ | `node -v` | Required |
| npm | `npm -v` | Required |
| Docker CLI | `docker -v` | **Required for `npm run test:all`** — see [Docker on Mac / Linux / Windows](#docker-on-mac--linux--windows) |
| `.env.local` | copy from `.env.example` | Required before tests |

### Docker on Mac / Linux / Windows

`npm run test:all` uses the **`docker` CLI** to start MongoDB in a container (`ticketing-mongo` on port `27017`). It does **not** require Docker Desktop specifically.

| OS | What works |
|----|------------|
| **macOS** | Docker Desktop (standard) |
| **Linux** | Docker Engine (`docker-ce`) — Desktop not required |
| **Windows** | Docker Desktop |

The same commands run on all platforms:

```bash
docker start ticketing-mongo
# or, if missing:
docker run -d --name ticketing-mongo -p 27017:27017 mongo
```

**Without Docker:** Use [Alternative: MongoDB without Docker](#alternative-mongodb-without-docker) below. `test:all` always calls Docker; individual test scripts can skip auto-start.

---

## Quick verify (one command)

From project root, after `npm install` and `.env.local` are configured:

```bash
npm run test:all
```

**Pass:** Exit code `0` and message `All tests completed successfully` — **89 tests** (45 smoke + 44 Jest).

Then confirm production build:

```bash
npm run build
```

**Pass:** Build completes with no errors.

---

## Step-by-step automated verification

### Step 1 — Install dependencies

```bash
git clone <repo-url>
cd ticketing-app
npm install
```

**Pass:** `node_modules/` exists; no install errors.

---

### Step 2 — Environment setup

**macOS / Linux:**

```bash
cp .env.example .env.local
```

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env.local
```

Edit `.env.local` — minimum required:

```env
MONGODB_URI=mongodb://localhost:27017/ticketing-app
ENV_SECRET_KEY=<random-string>
ACCESS_TOKEN_SECRET=<random-string>
REFRESH_TOKEN_SECRET=<random-string>
```

Generate secrets (optional):

```bash
openssl rand -base64 32
```

**Pass:** `.env.local` exists; secrets are **not** committed.

---

### Step 3 — Database seed (persistence + seed data)

If not using `test:all` (which seeds automatically):

```bash
npm run db:seed
```

**Pass:**

- Collections: `permissions`, `roles`, `users` (105 CSV users + RBAC test accounts)
- Test logins: `admin@test.com`, `agent@test.com`, `user@test.com` / `password123`
- Seed files: `database/seed-data/users.csv`, `scripts/seed-users.mjs`, `scripts/seed-rbac.mjs`

**Note:** No ticket CSV seed — create tickets via UI/API for search/pagination demos.

**Submission artifacts:** `database/setup-notes.md`, `lib/models/`, `database/schema-or-migrations/README.md`

---

### Step 4 — Production build

```bash
npm run build
```

**Pass:** Next.js build succeeds (frontend + API routes compile).

---

### Step 5 — Full automated test suite (recommended)

```bash
npm run test:all
```

**What runs automatically:**

1. Starts/creates Docker container `ticketing-mongo` (port 27017)
2. Resets users (`scripts/reset-users.mjs`)
3. Seeds DB (`npm run db:seed`)
4. Starts Next.js dev server on port **3099**
5. Smoke: auth (13) + RBAC (22) + comments (10) = **45**
6. Jest: unit (14) + integration (30) = **44**
7. Stops test dev server

| Variable | Default | Description |
|----------|---------|-------------|
| `TEST_ALL_PORT` | `3099` | Port for test dev server |
| `SKIP_SEED` | `false` | Set `true` to skip reset + seed |
| `DOCKER_MONGO_CONTAINER` | `ticketing-mongo` | Container name |
| `HEALTH_TIMEOUT_MS` | `90000` | Max wait for server |

**Pass:** `=== All tests completed successfully ===`

Record: [test-results.md](test-results.md)

---

### Step 6 — Individual test suites (optional breakdown)

Requires dev server for integration tests unless `test:all` was used.

```bash
# macOS / Linux
export TEST_BASE_URL=http://localhost:3000

# Windows PowerShell
$env:TEST_BASE_URL="http://localhost:3000"
```

| Suite | Command | Expected |
|-------|---------|----------|
| Auth | `npm run test:auth` | 13 passed |
| RBAC | `npm run test:rbac` | 22 passed |
| Comments | `npm run test:comments` | 10 passed |
| Jest (all) | `npm test` | 44 passed |
| Jest unit only | `npm run test:unit` | 14 passed (no server) |

---

### Alternative: MongoDB without Docker

Use when MongoDB is already running locally (`mongod`) or via [MongoDB Atlas](https://www.mongodb.com/atlas).

1. Set `MONGODB_URI` in `.env.local` (Atlas connection string if cloud).
2. Seed: `npm run db:seed`
3. Start app: `npm run dev`
4. Run tests with Docker auto-start disabled:

**macOS / Linux:**

```bash
export AUTO_START_DOCKER=false
export TEST_BASE_URL=http://localhost:3000
npm run test:auth
npm run test:rbac
npm run test:comments
npm test
```

**Windows (PowerShell):**

```powershell
$env:AUTO_START_DOCKER="false"
$env:TEST_BASE_URL="http://localhost:3000"
npm run test:auth
npm run test:rbac
npm run test:comments
npm test
```

**Note:** `npm run test:all` does **not** support skipping Docker — use this path instead for 89 tests without Docker.

---

### Step 7 — Manual UI smoke (5 minutes)

```bash
npm run dev
```

Open http://localhost:3000

| # | Action | Login | Expected |
|---|--------|-------|----------|
| 1 | Login | `user@test.com` / `password123` | Ticket list loads |
| 2 | Create ticket | any user | Detail page; status OPEN |
| 3 | Save changes | `agent@test.com` on own ticket | Success toast |
| 4 | Admin users | `admin@test.com` | **Users** nav → `/dashboard/users` |
| 5 | Logout | any | Redirect to `/login` |

Full manual checklist: [test-strategy.md](test-strategy.md#manual-ui-checklist-phase-4)

---

### Step 8 — Documentation file check

**macOS / Linux:**

```bash
for f in README.md requirements-analysis.md design-notes.md decisions-notes.md \
  api-contract.md data-model.md test-strategy.md test-results.md \
  pr-description.md reflection.md final-ai-usage-summary.md candidate-info.md \
  code-review-notes.md debugging-notes.md review-fixes.md \
  database/setup-notes.md database/seed-data/users.csv; do
  test -f "$f" && echo "OK  $f" || echo "MISSING  $f"
done
```

**Windows (PowerShell):**

```powershell
@(
  "README.md", "requirements-analysis.md", "design-notes.md", "decisions-notes.md",
  "api-contract.md", "data-model.md", "test-strategy.md", "test-results.md",
  "pr-description.md", "reflection.md", "final-ai-usage-summary.md", "candidate-info.md",
  "code-review-notes.md", "debugging-notes.md", "review-fixes.md",
  "database/setup-notes.md", "database/seed-data/users.csv"
) | ForEach-Object { if (Test-Path $_) { "OK  $_" } else { "MISSING  $_" } }
```

**Prompt history** — verify `ai-prompts/` contains entries:

```bash
ls ai-prompts/
# planning.md  design.md  implementation.md  testing.md  debugging.md
# code-review.md  documentation.md  rbac-implementation.md
```

---

## Submission completeness matrix

| Requirement | Verify with | Covered |
|-------------|-------------|---------|
| Working backend | `npm run test:all` | API, auth, RBAC, tickets, comments, state machine |
| Working frontend | `npm run build` + Step 7 | Login, list, detail, admin users |
| Database persistence | Tests create/read tickets in MongoDB | Yes |
| DB setup / schema | `database/setup-notes.md`, `lib/models/` | Mongoose models |
| Seed data | `npm run db:seed`, `users.csv` | 105 users (no ticket seed) |
| README setup | Steps 1–4 in this guide | [README.md](README.md) |
| Basic tests | 89 tests in `test:all` | [test-results.md](test-results.md) |
| Prompt history | `ai-prompts/*.md` | Yes |
| Requirement analysis | `requirements-analysis.md` | Yes |
| Design notes | `design-notes.md` | Yes |
| Reflection | `reflection.md` | Yes |
| PR description | `pr-description.md` | Yes |

---

## Known gaps (documented, do not fail tests)

| Item | Notes |
|------|-------|
| No `tickets.csv` seed | Create tickets via UI for search/pagination demo |
| No E2E browser automation | Manual UI checklist in `test-strategy.md` |
| User management UI | Added beyond original brief — see `decisions-notes.md` |
| `test:all` requires Docker CLI | Use alternative path if Mongo runs without Docker |

---

## Related

- [README.md](README.md) — setup and run instructions
- [test-strategy.md](test-strategy.md) — full test plan
- [acceptance-criteria.md](acceptance-criteria.md) — definition of done
- [database/setup-notes.md](database/setup-notes.md) — MongoDB configuration
