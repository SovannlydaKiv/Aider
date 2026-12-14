# Milestone Checklists

## M3 Integrated app (week 9)

- [x] Frontend calls the real API; the mock is gone (`frontend/db.json`, `frontend/public/db.json`, and the `json-server` script removed; all stores & pages call `http://localhost:4000/api` via `frontend/src/services/api.ts`)
- [x] Registration, login, logout; passwords hashed (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` with `bcryptjs` 10-round hashing and JWT signing)
- [x] Guards on the API for authentication, roles and ownership (`JwtAuthGuard`, `RolesGuard`, `@Roles(...)`, and ownership checks across `Users`, `HelperProfiles`, `Jobs`, `Applications`, and `Reviews`)
- [x] Route guards in Vue; the UI hides what a role cannot do (`router.beforeEach` restores JWT session and enforces `requiresAuth`/`requiresRoles`; sidebar, home actions, job actions, and admin dashboard adapt per role)
- [x] Security checklist from week 9 run on your app; findings fixed or listed (see [`docs/security-checklist.md`](docs/security-checklist.md))
- [ ] 3-minute demo in the practice session

### Explain: Where is the token stored in the browser, and what attack does that choice protect against or expose?

The JWT access token is stored in **`localStorage`** under the key `aider_token` and attached manually to API requests using the `Authorization: Bearer <token>` header (in `frontend/src/services/api.ts`).

- **Protects against CSRF (Cross-Site Request Forgery):** Because the browser never attaches `localStorage` values automatically to cross-origin requests (unlike cookies), a malicious third-party website cannot forge authenticated requests on the user's behalf.
- **Exposes to XSS (Cross-Site Scripting):** Because `localStorage` is readable by any JavaScript running on the page, an XSS vulnerability would allow an attacker to steal the token. We reduce this risk by relying on Vue's automatic template escaping, never using `v-html`, enforcing server-side DTO validation, restricting CORS to the frontend origin, and keeping tokens short-lived (`24h`). (Alternatively, storing the token in an `HttpOnly`, `SameSite=Lax` cookie would protect against XSS token theft, but would require CSRF protection.)

---

## M0 Proposal (week 3)

- [x] PROPOSAL.md follows the template in Appendix A
- [x] Problem stated in two sentences; target users and at least 2 roles named
- [x] 6–10 user stories, with acceptance criteria for the 3 most important
- [x] MVP scope split into must-have and nice-to-have
- [x] Entity list with main attributes and relations; at least 3 entities
- [x] Chosen stretch feature named

### Explain: Which story did you cut from the MVP, and why?
I moved Story 2 (showing distance/urgency) and Story 6 (saving jobs to a personal list) into nice-to-have. 

**Why:** The main goal of the MVP is to get the core hiring flow working: a family posts what they need, a helper applies, and the family approves them, therefore i thought that things like calculating distance or bookmarking jobs are convenient, but not essential for someone to find help right now.

---

## M1 Frontend prototype (week 5)

- [x] Wireframes (photo or tool) of the main screens in docs/
- [x] Vue 3 + TypeScript app created with Vite; strict mode on; ESLint passes
- [x] At least 4 routes, including a detail page with a route parameter
- [x] At least one form with client-side validation
- [x] A Pinia store and a service layer calling a mock API (json-server or local JSON)
- [x] Loading, empty and error states visible

### Explain: What state lives in the store and what stays inside a component? Why?

**In the Pinia store:**
- **Helpers and Jobs data and loading/error status:** Both the list page and detail page need to access this data, so by keeping it in the store means I don't have to refetch from the API every time someone clicks back and forth between pages.
- **User role (`session.role`):** The router guard checks this before letting users into pages like `/jobs` or `/jobs/new`. Since router guards run outside components, this has to be in the store.

**Inside the component:**
- **Form inputs and validation errors (in `JobFormPage` and `ReviewPage`):** What the user types is temporary. Once they submit the form or leave the page, that data isn't needed anywhere else and can just reset.
- **Search and filter toggles (in `HelperListPage`):** The search text and filter chips only affect what's shown on that single screen, so no other component needs to know about them.

---

## M2 Backend API (week 7)

- [x] API contract (Appendix B) and ERD in `docs/` → see [`docs/api-contract.md`](docs/api-contract.md) and [`docs/erd.md`](docs/erd.md)
- [x] NestJS API with one module per resource (controller, service, DTOs) → `backend/src/{users,helper-profiles,jobs,applications,reviews}/`
- [x] Prisma schema, migrations and a seed script; PostgreSQL runs in Docker → `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, `backend/docker-compose.yml`
- [x] CRUD endpoints for at least 3 entities (Users, Jobs, HelperProfiles, Applications, Reviews), with server-side validation via `class-validator`
- [x] Correct status codes (200, 201, 204, 400, 404) and consistent error JSON via NestJS global `ValidationPipe` + `NotFoundException`

### Explain: Why did you choose this relation (1-N or N-N) between two of your entities?

**JobPosting → Application is 1-N (not N-N).**

One job posting can receive **many** applications from different helpers, but each `Application` row is not a plain pivot/join table — it carries its own state: `status` (pending / accepted / declined) and `appliedAt`. Modelling it as an explicit entity with a 1-N relation from `JobPosting` lets us update each application's status independently, which is essential for the client's approve/decline workflow. If we had used a bare N-N (many-to-many) join, we would have no clean place to store that per-application status.

---
