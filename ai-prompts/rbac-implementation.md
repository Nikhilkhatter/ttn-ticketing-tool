# AI Prompts — RBAC Implementation

> Last updated: 2026-07-23

Original prompt used to implement the RBAC module (Permission → Role → User).

---

## 2026-07-23 — Production-ready RBAC module

**Goal:** Extend the existing dual-JWT authentication system with a complete, production-ready RBAC module without replacing the auth flow.

**Prompt:**

We need to design scalable Role-Based Access Control (RBAC) systems.

Task: extend the existing authentication system by implementing a complete, production-ready RBAC (Role-Based Access Control) module.

**IMPORTANT:**
- This project already has JWT authentication, refresh token flow, bcrypt password hashing, MongoDB, and Mongoose.
- Do NOT redesign or replace the existing authentication flow.
- Integrate RBAC cleanly into the current architecture.
- Use JavaScript only (NO TypeScript).
- Follow Next.js 15 App Router conventions.
- Write modular, reusable, production-quality code.
- Avoid code duplication.
- Follow SOLID principles wherever applicable.
- Explain important architectural decisions with comments.
- Make the implementation easy to extend with future roles and permissions.

**Stack:** Next.js 15 (App Router), JavaScript, MongoDB, Mongoose, JWT Access Token, Refresh Token, HTTP Only Cookies, bcrypt.

**Objective — hierarchy:**

```
Permission
      ↓
Role
      ↓
User
```

**Rules:**
- A User has exactly ONE Role.
- A Role has MANY Permissions.
- Permissions determine API authorization.
- Users never directly own permissions.
- Users only reference a Role.
- Role contains Permission references.
- Permissions are always fetched from the database.
- Never store permissions inside JWT.
- Never duplicate permissions inside User documents.

**Database — three collections:**

1. **Permission:** `name` (unique), `description`, timestamps
2. **Role:** `name` (unique), `description`, `permissions` (ObjectId[]), timestamps
3. **User (modify):** replace string `role` with `role: ObjectId → Role`; add `isVerified`

**Constants:** `lib/constants/permissions.js`, `lib/constants/roles.js` — never hardcode permission strings.

**Default permissions:** `ticket.create`, `ticket.view`, `ticket.update.own`, `ticket.update.any`, `ticket.delete`, `user.manage`

**Default roles:**
- **ADMIN:** all permissions
- **AGENT:** create, view, update.own
- **USER:** create, view

**Seeding:** Idempotent `scripts/seed-rbac.mjs` — upsert permissions, roles, default users (`admin@test.com`, `agent@test.com`, `user@test.com`, password `password123`, `isVerified: true`).

**Authorization:** `lib/auth/withPermission.js`, `resolveAuthUser`, permission helpers (`hasPermission`, `canUpdateTicket`, etc.). Error format aligned with existing API contract: `{ "error": string }` (401/403).

**Login flow:** Populate role + permissions in response. JWT contains `userId` and `roleId` only — not permissions.

**Protected routes:** Ticket CRUD with RBAC; user management with `user.manage`; `PATCH` ticket uses `ticket.update.own` vs `ticket.update.any` ownership logic.

**Frontend:** `AuthContext`, `useAuth`, `can()` / `canAny()` / `canAll()`, `PermissionGate`.

**Test cases:** ADMIN / AGENT / USER matrix for create, view, update own/any, delete, manage users.

**Outcome:** Implemented per plan. Error responses use `{ error }` (not `{ success, message }`) per project convention. Legacy CSV role `MANAGER` maps to `AGENT` via `lib/constants/roleMigration.js`. Full test orchestrator added as `npm run test:all`.

**Files changed (summary):**

| Area | Paths |
|------|-------|
| Models | `lib/models/Permission.js`, `Role.js`, `User.js`, `register.js` |
| Constants | `lib/constants/permissions.js`, `roles.js`, `roleMigration.js` |
| Auth | `lib/auth/withPermission.js`, `resolveAuthUser.js`, `permissionHelpers.js`, `errors.js`, `handleAuthError.js`, `clientPermissions.js`; updated `tokens.js`, `session.js` |
| Services | `lib/services/ticketService.js`, `userService.js`, `stateMachine.js` |
| APIs | `app/api/auth/me`, `app/api/tickets/*`, `app/api/users/*` |
| Frontend | `contexts/AuthContext.jsx`, `components/AuthProvider.jsx`, `PermissionGate.jsx`, `hooks/useAuth.js` |
| Scripts | `scripts/seed-rbac.mjs`, `test-rbac.mjs`, `test-all.mjs`, `reset-users.mjs` |

**Verified:** `npm run test:auth` (13/13), `npm run test:rbac` (17/17), `npm run test:all` (30/30).

**Related plan:** `.cursor/plans/rbac_module_implementation_f2b338c8.plan.md`
