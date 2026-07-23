# Support Ticket Management System

> Last updated: 2026-07-23 (submission verify guide)

A full-stack support ticket application built for the TTN AI Practical Assessment.

## Overview

Internal users create, assign, comment on, search, and progress support tickets through an enforced status lifecycle. Built with **Next.js** and **MongoDB**.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Language | JavaScript |
| Framework | Next.js (App Router) |
| Frontend | React (Next.js pages) |
| API | Next.js API Routes |
| Database | MongoDB |
| Auth | Dual JWT: 15m access token (Bearer) + 30d refresh token (HttpOnly cookie); bcrypt + `ENV_SECRET_KEY` pepper |
| Testing | `npm run test:all` (89 tests: smoke 45 + Jest 44), `npm test`, `test:auth`, `test:rbac`, `test:comments` |

## Prerequisites

- Node.js 18+
- npm or yarn
- **Docker** — required for `npm run test:all` (Docker Desktop on Mac/Windows, or Docker Engine on Linux). See [SUBMISSION-VERIFY.md](SUBMISSION-VERIFY.md#docker-on-mac--linux--windows).
- MongoDB — provided automatically by `test:all` via Docker; for manual dev use local MongoDB or [MongoDB Atlas](https://www.mongodb.com/atlas)

**Reviewer quick start:** [SUBMISSION-VERIFY.md](SUBMISSION-VERIFY.md) — step-by-step automated verification (89 tests + doc checklist).

## Setup

```bash
git clone <repo-url>
cd ticketing-app
npm install

# Copy environment template and configure
cp .env.example .env.local
# Set MONGODB_URI, ENV_SECRET_KEY, ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET, etc.

# Seed users from CSV
npm run db:seed

# Start development server
npm run dev
# Open http://localhost:3000 — redirects to /login or /dashboard/tickets
```

**UI test accounts** (from `npm run db:seed:rbac`): `admin@test.com`, `agent@test.com`, `user@test.com` / `password123`

**CSV users:** `user001@example.com` (ADMIN), `user002@example.com` (AGENT), etc. — see [database/seed-data/users.csv](database/seed-data/users.csv)

See [database/setup-notes.md](database/setup-notes.md) for database details.

## Running the App

```bash
npm run dev      # http://localhost:3000
npm run build
npm run start
```

## Running Tests

```bash
# Full test run (recommended): Docker + seed + dev server + smoke + Jest
npm run test:all

# Jest (unit + integration; integration needs TEST_BASE_URL or test:all)
npm test
npm run test:unit
npm run test:integration

# Individual smoke suites (set TEST_BASE_URL if dev server not on 3000)
npm run test:auth
npm run test:rbac
npm run test:comments
```

**`test:all` prerequisites:** `.env.local` configured. Uses Docker CLI to start MongoDB (`ticketing-mongo`), resets users, seeds DB, runs tests on port `3099`. Works on **macOS, Linux, and Windows** — Linux needs Docker Engine, not necessarily Docker Desktop. Full guide: [SUBMISSION-VERIFY.md](SUBMISSION-VERIFY.md).

```bash
# Without Docker: Mongo already running — run suites individually (not test:all)
# macOS/Linux:  AUTO_START_DOCKER=false TEST_BASE_URL=http://localhost:3000 npm run test:auth
# Windows PS:   $env:AUTO_START_DOCKER="false"; $env:TEST_BASE_URL="http://localhost:3000"; npm run test:auth
```

**Auth smoke test prerequisites:** Users seeded (`npm run db:seed`). See [test-results.md](test-results.md).

## Project Documentation

| Document | Purpose |
|----------|---------|
| [business-requirement_given.md](business-requirement_given.md) | Original assessment brief |
| [decisions-notes.md](decisions-notes.md) | **Decisions & clarifications (review this)** |
| [requirements-analysis.md](requirements-analysis.md) | Structured requirements |
| [acceptance-criteria.md](acceptance-criteria.md) | Testable done conditions |
| [design-notes.md](design-notes.md) | Architecture and design |
| [api-contract.md](api-contract.md) | API endpoints and schemas |
| [data-model.md](data-model.md) | MongoDB entities and enums |
| [ui-flow.md](ui-flow.md) | Screens and user journeys |
| [implementation-plan.md](implementation-plan.md) | Build phases and milestones |
| [docs/phase1-foundation.md](docs/phase1-foundation.md) | Phase 1 step-by-step implementation plan |
| [docs/phase_4_frontend.md](docs/phase_4_frontend.md) | Phase 4 UI implementation summary |
| [SUBMISSION-VERIFY.md](SUBMISSION-VERIFY.md) | **Reviewer guide** — automated step-by-step verification |
| [test-strategy.md](test-strategy.md) | Test plan |
| [code-review-notes.md](code-review-notes.md) | Self-review findings |
| [debugging-notes.md](debugging-notes.md) | Bugs investigated and fixes |
| [review-fixes.md](review-fixes.md) | Review fixes and deferred items |
| [pr-description.md](pr-description.md) | PR description (submission) |
| [reflection.md](reflection.md) | Project reflection |
| [final-ai-usage-summary.md](final-ai-usage-summary.md) | AI usage summary |
| [docs/DOCUMENTATION_MAP.md](docs/DOCUMENTATION_MAP.md) | Doc sync guide |

## Key Features (MVP)

- Auth (register/login/refresh/logout) with dual JWT
- **RBAC:** Permission → Role → User (ADMIN, AGENT, USER)
- 100+ seeded users from CSV + RBAC test accounts
- Ticket CRUD API with permission enforcement
- User management API (`user.manage` for admins)
- Paginated list with search and status filter
- Status state machine (backend enforced)
- Comments API — `npm run test:comments` (10 tests)
- Frontend — `/login`, `/register`, `/dashboard/tickets`, `/dashboard/tickets/[id]`, `/dashboard/users` (admin)
- Ticket detail: explicit **Save changes** for status/priority/assignee; toast feedback
- Assignee picker via `GET /api/users/assignees`

## Repository Structure

See [docs/DOCUMENTATION_MAP.md](docs/DOCUMENTATION_MAP.md).
