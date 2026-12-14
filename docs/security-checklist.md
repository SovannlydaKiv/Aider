# Week 9 Security Checklist — Aider Audit

Audit run on the integrated Vue 3 + NestJS + PostgreSQL application for **M3**.

| # | Security Area | Check | Status | Notes / Fix Applied |
|---|---|---|---|---|
| 1 | **Password storage** | Passwords hashed with bcrypt/argon2, never stored or returned in plain text | ✅ Fixed & Verified | Replaced M2 placeholder string with `bcryptjs` (`10` salt rounds) in `AuthService`, `UsersService`, and `prisma/seed.ts`. All Prisma `select` projections omit `passwordHash`. |
| 2 | **Authentication (JWT)** | Protected endpoints require a valid signed JWT (`401` on missing/invalid/expired token) | ✅ Fixed & Verified | Added `JwtAuthGuard` verifying `Authorization: Bearer <token>` using `process.env.JWT_SECRET` with `24h` expiration (`JWT_EXPIRES_IN`). |
| 3 | **Role-based access control (RBAC)** | Restricted endpoints enforce allowed roles (`403` otherwise) and public signup cannot self-assign `admin` | ✅ Fixed & Verified | Added `@Roles(...)` + `RolesGuard`. `RegisterDto` restricts `role` to `'client' | 'helper'`. `GET /api/users` and `POST /api/users` are restricted to `admin`. |
| 4 | **Ownership / IDOR protection** | Users cannot view, edit, or delete another user's private resources | ✅ Fixed & Verified | Ownership checks enforced in `UsersService`, `HelperProfilesService`, `JobsService`, `ApplicationsService`, and `ReviewsService`. Owner IDs (`clientId`, `helperId`, `userId`) are derived from `@CurrentUser()` rather than trusting request bodies. |
| 5 | **Server-side input validation** | Unknown fields stripped/rejected; invalid payloads return `400` | ✅ Verified | Global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` in `backend/src/main.ts` + DTO `class-validator` rules. |
| 6 | **SQL injection** | No raw string-concatenated SQL queries | ✅ Verified | All database access uses Prisma ORM parameterized queries. |
| 7 | **XSS (Cross-Site Scripting)** | No unsafe HTML injection (`v-html`, `innerHTML`) in frontend | ✅ Verified | Vue templates use `{{ ... }}` text interpolation everywhere; zero `v-html` usages. |
| 8 | **CORS configuration** | CORS restricted to known frontend origin instead of wildcard `*` | ✅ Fixed & Verified | Replaced `app.enableCors()` wildcard with explicit `origin` from `FRONTEND_ORIGIN` (`http://localhost:5173`), allowed methods, and headers (`Content-Type`, `Authorization`). |
| 9 | **Secrets management** | `.env` not committed; `.env.example` provides placeholders only | ✅ Verified | `backend/.env` is listed in `backend/.gitignore`. `JWT_SECRET` and `DATABASE_URL` are loaded from environment variables; placeholders live in `backend/.env.example`. |
| 10 | **Token storage trade-off** | Conscious token storage strategy & expiry | ✅ Documented | JWT stored in `localStorage` (`aider_token`) and sent via `Authorization: Bearer` header. Protects against CSRF; exposed to XSS (mitigated by Vue auto-escaping, zero `v-html`, and 24h expiry). Future hardening for production: HttpOnly `SameSite=Lax` cookie + CSRF token + refresh-token rotation. |
| 11 | **Frontend route guards & UI hiding** | Unauthorized users redirected; UI hides actions their role cannot perform | ✅ Fixed & Verified | `router.beforeEach` restores session and enforces `requiresAuth` + `requiresRoles`. `AppLayout`, `HomePage`, `JobFeedPage`, `HelperDetailPage`, and `ProfilePage` hide role-disallowed links/actions. |

## Open Items Noted for Production (M4/M5)
- **Rate limiting** (`@nestjs/throttler`) on `/api/auth/login` and `/api/auth/register` to slow brute-force attempts.
- **Security HTTP headers** (`helmet`) and **HTTPS** via Nginx reverse proxy in M5 deployment.
- **Token revocation / refresh tokens** (currently logout clears the client token; short-lived access tokens + HttpOnly refresh cookies are recommended for production).
