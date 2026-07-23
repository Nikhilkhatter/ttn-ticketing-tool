# Phase 1: Foundation — Implementation Plan

> **Last updated:** 2026-07-23  
> **Status:** Complete — Phase 1 implemented

## Related documents

| Document | Purpose |
|----------|---------|
| [decisions-notes.md](../decisions-notes.md) | Approved decisions (dual-token auth, stack) |
| [data-model.md](../data-model.md) | MongoDB schema |
| [api-contract.md](../api-contract.md) | API request/response shapes |
| [database/setup-notes.md](../database/setup-notes.md) | Env vars and DB setup |

## Overview

| Item | Choice |
|------|--------|
| Framework | Next.js App Router, **JavaScript** (no TypeScript) |
| Database | MongoDB via **Docker** (`mongo` on port `27017`) |
| ODM | Mongoose |
| Auth | Dual JWT — 15 min access token + 30 day refresh token |
| Passwords | bcrypt + `ENV_SECRET_KEY` pepper |

**Current repo state:** Documentation only (`src/.gitkeep` is empty). Next.js will be scaffolded at the **repo root** alongside existing markdown files.

---

## Table of contents

1. [Authentication design](#authentication-design)
2. [Target folder structure](#target-folder-structure)
3. [Architecture diagram](#architecture-diagram)
4. [Client authentication flow](#client-authentication-flow)
5. [Implementation steps](#implementation-steps)
   - [Step 1 — Scaffold Next.js](#step-1--scaffold-nextjs-javascript)
   - [Step 2 — Docker MongoDB + env](#step-2--docker-mongodb--environment-files)
   - [Step 3 — DB connection](#step-3--mongodb-connection-libdbconnectjs)
   - [Step 4 — Mongoose models](#step-4--mongoose-models-user-ticket-comment)
   - [Step 5 — Auth helpers](#step-5--password--token-helpers)
   - [Step 6 — Auth API routes](#step-6--auth-api-routes)
   - [Step 7 — Health check](#step-7--health-check-route)
   - [Step 8 — CSV seed](#step-8--csv-seed-script-100-users)
6. [Step summary](#step-summary)
7. [Completion checklist](#phase-1-completion-checklist)
8. [Risks](#risks)
9. [Suggested Agent prompt](#suggested-agent-prompt-step-1)

---

## Authentication design

| Token | Type | Lifetime | Transport | Storage |
|-------|------|----------|-----------|---------|
| **Access token** | JWT | 15 minutes | `Authorization: Bearer` header | Client memory only — never in DB |
| **Refresh token** | JWT | 30 days | HttpOnly, Secure, SameSite cookie | bcrypt hash in `User.refreshTokens[]` — never exposed to JS |

**Rules:**

- Middleware validates the **access token only**; it never auto-refreshes.
- An expired access token returns **401**; the client calls `POST /api/auth/refresh`.
- Refresh is verified by JWT signature **and** a matching hash in MongoDB.
- The refresh endpoint **rotates** the token: remove old hash, store new hash, set new cookie.
- Register and login return `accessToken` in JSON; the refresh token is set via `Set-Cookie` only.

**Environment variables** (no `JWT_SECRET`):

```bash
MONGODB_URI=mongodb://localhost:27017/ticketing-app
ENV_SECRET_KEY=change-me-generate-with-openssl-rand-base64-32
ACCESS_TOKEN_SECRET=change-me-generate-with-openssl-rand-base64-32
REFRESH_TOKEN_SECRET=change-me-generate-with-openssl-rand-base64-32
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=30d
BCRYPT_ROUNDS=12
```

---

## Target folder structure

End state after Phase 1:

```
ticketing-app/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── register/route.js
│   │   │   ├── login/route.js
│   │   │   ├── refresh/route.js
│   │   │   └── logout/route.js
│   │   └── health/route.js
│   ├── layout.js
│   └── page.js
├── lib/
│   ├── db/connect.js
│   ├── auth/
│   │   ├── password.js
│   │   ├── tokens.js
│   │   ├── refreshToken.js
│   │   ├── cookies.js
│   │   └── middleware.js
│   └── models/
│       ├── User.js
│       ├── Ticket.js
│       └── Comment.js
├── scripts/seed-users.js
├── database/seed-data/users.csv
├── .env.example
├── .env.local          # gitignored
└── package.json
```

---

## Architecture diagram

```
┌─────────────┐     Bearer access token      ┌──────────────────────────────┐
│   Client    │ ───────────────────────────► │  Next.js API Routes          │
│             │                              │  • register / login          │
│             │     POST /api/auth/refresh   │  • refresh / logout          │
│             │ ◄──────────────────────────► │  • requireAuth (access only) │
└─────────────┘     HttpOnly cookie          └──────────────┬───────────────┘
                                                            │
                    ┌───────────────────────────────────────┼───────────────────────┐
                    │              lib/                     │                       │
                    │  password.js  tokens.js  refreshToken.js  cookies.js          │
                    │  middleware.js                        User model              │
                    └───────────────────────────────────────┼───────────────────────┘
                                                            │
                                                    ┌───────▼────────┐
                                                    │ MongoDB Docker │
                                                    └────────────────┘
```

---

## Client authentication flow

```
Client                    Protected API              Auth /refresh           Login page
  │                            │                         │                      │
  │── Request + Bearer token ─►│                         │                      │
  │                            │                         │                      │
  │◄── 200 OK ─────────────────│  (token valid)          │                      │
  │                            │                         │                      │
  │── Request + expired token ►│                         │                      │
  │◄── 401 Unauthorized ───────│                         │                      │
  │                            │                         │                      │
  │── POST /api/auth/refresh ──┼────────────────────────►│                      │
  │   (cookie auto-sent)       │                         │                      │
  │                            │                         │                      │
  │◄── 200 { accessToken } ────┼─────────────────────────│                      │
  │   Store token in memory    │                         │                      │
  │── Retry original request ─►│                         │                      │
  │◄── 200 OK ─────────────────│                         │                      │
  │                            │                         │                      │
  │   (if refresh fails)       │                         │                      │
  │◄── 401 ────────────────────┼─────────────────────────│                      │
  │── Redirect to /login ──────┼─────────────────────────┼─────────────────────►│
```

**Client helper (Phase 4 UI — reference only):**

```javascript
async function apiFetch(url, options = {}) {
  options.headers = {
    ...options.headers,
    Authorization: `Bearer ${accessTokenInMemory}`,
  };

  let response = await fetch(url, options);
  if (response.status !== 401) return response;

  const refreshRes = await fetch('/api/auth/refresh', {
    method: 'POST',
    credentials: 'include',
  });
  if (!refreshRes.ok) {
    window.location.href = '/login';
    return refreshRes;
  }

  const { accessToken } = await refreshRes.json();
  accessTokenInMemory = accessToken;
  options.headers.Authorization = `Bearer ${accessToken}`;
  return fetch(url, options);
}
```

---

## Implementation steps

> **Convention:** Complete and verify each step before starting the next. One step per Agent session.

---

### Step 1 — Scaffold Next.js (JavaScript)

**Goal:** Runnable Next.js app with no TypeScript.

**Actions:**

1. Run: `npx create-next-app@latest . --js --app --eslint --no-tailwind --no-src-dir`
2. If `package.json` already exists, stop and merge manually.
3. Remove obsolete `src/.gitkeep`.
4. Run `npm run dev` and open `http://localhost:3000`.

**Done when:** `npm run dev` serves the default home page without errors.

---

### Step 2 — Docker MongoDB + environment files

**Goal:** Local MongoDB running; env template committed; secrets in `.env.local` only.

**Docker:**

```bash
docker run -d --name ticketing-mongo -p 27017:27017 mongo
```

**Create `.env.example`** with the variables listed in [Authentication design](#authentication-design).

**Notes:**

- `JWT_SECRET` is **not** used — replaced by `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`.
- `ENV_SECRET_KEY` still peppers passwords and refresh-token hashes.
- Copy to `.env.local` and use real generated secrets (never commit `.env.local`).

**Done when:** MongoDB container is running; `.env.example` is committed; `.env.local` is gitignored with real values.

---

### Step 3 — MongoDB connection (`lib/db/connect.js`)

**Goal:** Mongoose singleton for Next.js hot reload.

**Dependency:** `mongoose`

**Logic:**

1. Reuse a cached connection from `global.mongooseCache` if present.
2. Throw if `MONGODB_URI` is missing.
3. Call `mongoose.connect(MONGODB_URI, { bufferCommands: false })` once.
4. Return the cached connection on subsequent calls.

**Done when:** `connectDB()` can be imported without error.

---

### Step 4 — Mongoose models (User, Ticket, Comment)

**Goal:** Schemas match [data-model.md](../data-model.md).

#### User schema (includes refresh tokens)

| Field | Type | Notes |
|-------|------|-------|
| `name` | String | Required |
| `email` | String | Required, unique, lowercase |
| `passwordHash` | String | Required, `select: false` |
| `role` | String | Enum: `AGENT`, `MANAGER`, `ADMIN`; default `AGENT` |
| `refreshTokens` | Array | `{ tokenHash, createdAt, expiresAt }` |
| `createdAt` | Date | Auto-set |

- `toJSON` / API responses must strip `passwordHash` and `refreshTokens`.

#### Ticket and Comment

Unchanged from [data-model.md](../data-model.md).

#### Indexes

| Collection | Index |
|------------|-------|
| `users` | `{ email: 1 }` unique |
| `tickets` | `{ updatedAt: -1 }`, `{ status: 1, updatedAt: -1 }` |
| `comments` | `{ ticketId: 1, createdAt: 1 }` |

**Done when:** Models export correctly; enums match the data model.

---

### Step 5 — Password + token helpers

**Dependencies:** `bcryptjs`, `jsonwebtoken`

#### `lib/auth/password.js`

| Function | Behavior |
|----------|----------|
| `hashPassword(plain)` | `bcrypt.hash(plain + ENV_SECRET_KEY, BCRYPT_ROUNDS)` |
| `verifyPassword(plain, hash)` | `bcrypt.compare(plain + ENV_SECRET_KEY, hash)` |

#### `lib/auth/tokens.js`

| Function | Behavior |
|----------|----------|
| `generateAccessToken(user)` | JWT with `{ userId, email, role, type: 'access' }`, signed with `ACCESS_TOKEN_SECRET`, expires `15m` |
| `generateRefreshToken(user)` | JWT with `{ userId, type: 'refresh', jti }`, signed with `REFRESH_TOKEN_SECRET`, expires `30d` |
| `verifyAccessToken(token)` | Verify signature; reject if `type !== 'access'` |
| `verifyRefreshToken(token)` | Verify signature; reject if `type !== 'refresh'` |

#### `lib/auth/refreshToken.js`

| Function | Behavior |
|----------|----------|
| `hashRefreshToken(plain)` | bcrypt hash of `plain + ENV_SECRET_KEY` |
| `verifyRefreshTokenHash(plain, hash)` | bcrypt compare |
| `addRefreshTokenToUser(user, plain, expiresAt)` | Push hash to `user.refreshTokens`, save |
| `findMatchingRefreshToken(user, plain)` | Find non-expired entry matching hash |
| `removeRefreshTokenEntry(user, tokenHash)` | Filter out entry, save |

#### `lib/auth/cookies.js`

| Function | Behavior |
|----------|----------|
| `setRefreshCookie(response, token)` | HttpOnly, `sameSite: 'lax'`, `path: '/api/auth'`, `secure` in production |
| `clearRefreshCookie(response)` | Set cookie with `maxAge: 0` |

#### `lib/auth/middleware.js`

| Function | Behavior |
|----------|----------|
| `requireAuth(request)` | Read `Authorization: Bearer <token>`, call `verifyAccessToken`; throw 401 on failure — **no auto-refresh** |

**Done when:** All helpers import cleanly; access and refresh use separate secrets.

---

### Step 6 — Auth API routes

**Goal:** Four auth endpoints per [api-contract.md](../api-contract.md).

#### Shared helper: `issueAuthSession(user, response)`

1. Generate access token and plain refresh token.
2. Hash and store refresh token on user (`refreshTokens[]`).
3. Set HttpOnly refresh cookie on response.
4. Return `{ accessToken, user: { id, name, email, role } }` — plain refresh token **never** in JSON.

#### Endpoints

| Method | Path | Behavior |
|--------|------|----------|
| `POST` | `/api/auth/register` | Validate body, create user, `issueAuthSession` → `201` + Set-Cookie |
| `POST` | `/api/auth/login` | Find user, verify password, `issueAuthSession` → `200` + Set-Cookie |
| `POST` | `/api/auth/refresh` | Read cookie, verify JWT + DB hash, rotate token, return `{ accessToken }` |
| `POST` | `/api/auth/logout` | Remove matching hash from DB, clear cookie → `{ message: 'Logged out' }` |

**Refresh rotation flow:**

1. Read `refreshToken` from cookie; return 401 if missing.
2. Verify JWT signature and find matching hash in `user.refreshTokens`.
3. Remove old hash (rotate).
4. Issue new access token and new refresh token.
5. Store new hash, set new cookie, return `{ accessToken }`.

**Done when:** All four routes work via curl or API client; refresh rotates; logout clears cookie and DB entry.

---

### Step 7 — Health check route

**Goal:** Simple DB connectivity probe.

| Method | Path | Behavior |
|--------|------|----------|
| `GET` | `/api/health` | Call `connectDB()`; return `200` if `readyState === 1`, else `503` |

**Done when:** `GET /api/health` returns `200` with Docker MongoDB running.

---

### Step 8 — CSV seed script (100+ users)

**Goal:** Populate database for multi-user demo.

**File:** `scripts/seed-users.js`  
**Data:** `database/seed-data/users.csv` (100+ rows: name, email, password, role)

**Rules:**

- Use the same `hashPassword()` helper as register — do not duplicate hashing logic.
- Seed does **not** create refresh tokens (users get those on first login).
- Add npm script: `npm run db:seed`

**Done when:** `npm run db:seed` inserts 100+ users; login returns `accessToken` + refresh cookie; refresh flow works.

---

## Step summary

| Step | Task | How to verify |
|------|------|---------------|
| 1 | Next.js scaffold (JavaScript) | `npm run dev` |
| 2 | Docker MongoDB + dual-token env | Container running; `.env.example` committed |
| 3 | `lib/db/connect.js` | Module imports without error |
| 4 | Models + `refreshTokens[]` | Schemas match data model |
| 5 | Auth helpers (password, tokens, refresh, cookies, middleware) | All modules import |
| 6 | register, login, refresh, logout routes | curl + cookies |
| 7 | Health route | `GET /api/health` → 200 |
| 8 | Seed 100+ users | Login + refresh flow works |

---

## Phase 1 completion checklist

- [x] Next.js App Router (JavaScript)
- [x] MongoDB via Docker
- [x] `.env.example` with `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` (no `JWT_SECRET`)
- [x] User model with `refreshTokens[]` (hashed)
- [x] `POST /api/auth/register`, `/login`, `/refresh`, `/logout`
- [x] Access token in JSON; refresh token only in HttpOnly cookie
- [x] Middleware: access token only; expired → 401
- [x] `npm run db:seed` loads 100+ users
- [x] `npm run test:auth` — 13 auth smoke tests pass
- [x] Project docs synced

**Out of Phase 1:** Ticket/comment APIs, UI, Jest integration tests.

---

## Phase 1 verification

After implementation, run:

```bash
npm run db:seed
npm run test:auth
```

`test:auth` auto-starts Next.js and Docker MongoDB (when `AUTO_START_DOCKER=true`, default). Expected: `13 passed, 0 failed`. See [test-results.md](../test-results.md).

---

## Risks

| Risk | Mitigation |
|------|------------|
| Refresh token stolen via XSS | HttpOnly cookie; refresh never in JavaScript |
| DB leak exposes tokens | Store bcrypt hash only, never plain refresh token |
| Rotation race condition | Remove old hash before adding new one |
| Secure cookie on localhost | `secure: false` in development |
| `create-next-app` vs existing files | Review generated files before committing |

---

## Suggested Agent prompt (Step 1)

```
Implement Phase 1 Step 1 only: scaffold Next.js App Router JavaScript
in repo root. No auth or DB yet. Verify npm run dev works.
```

Implement **one step per session**.
