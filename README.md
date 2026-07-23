# Support Ticket Management System

> Last updated: 2026-07-23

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
| Testing | Auth smoke script (`npm run test:auth`) + Jest integration tests (Phase 5) |

## Prerequisites

- Node.js 18+
- MongoDB (local instance or [MongoDB Atlas](https://www.mongodb.com/atlas))
- npm or yarn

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
```

See [database/setup-notes.md](database/setup-notes.md) for database details.

## Running the App

```bash
npm run dev      # http://localhost:3000
npm run build
npm run start
```

## Running Tests

```bash
# Phase 1 auth smoke tests
# - Auto-starts Next.js dev server if not responding
# - Auto-starts Docker MongoDB if not connected (AUTO_START_DOCKER=true, default)
npm run test:auth

# Disable Docker auto-start (e.g. MongoDB Atlas or manual Docker)
# AUTO_START_DOCKER=false npm run test:auth

# Future: Jest integration tests (Phase 5)
npm test
npm test -- tests/integration
npm run test:coverage
```

**Auth smoke test prerequisites:** Users seeded (`npm run db:seed`). Docker MongoDB is auto-started by default; set `AUTO_START_DOCKER=false` to skip. See [test-results.md](test-results.md).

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
| [test-strategy.md](test-strategy.md) | Test plan |
| [docs/DOCUMENTATION_MAP.md](docs/DOCUMENTATION_MAP.md) | Doc sync guide |

## Key Features (MVP)

- Auth (register/login/refresh/logout) with 100+ seeded users
- Create tickets (immutable title/description after create)
- Paginated list with search and status filter
- Status state machine (backend enforced)
- Comments with audit trail
- Integration tests for state machine

## Repository Structure

See [docs/DOCUMENTATION_MAP.md](docs/DOCUMENTATION_MAP.md).
