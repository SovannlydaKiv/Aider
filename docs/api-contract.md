# Appendix B – API Contract

Base URL: `http://localhost:4000/api`

All responses use `Content-Type: application/json`. Protected endpoints expect:
```
Authorization: Bearer <accessToken>
```

---

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK – resource returned |
| 201 | Created – resource created |
| 204 | No Content – deleted successfully |
| 400 | Bad Request – validation error |
| 401 | Unauthorized – missing, invalid, or expired JWT |
| 403 | Forbidden – insufficient role or not the resource owner |
| 404 | Not Found – resource not found |
| 409 | Conflict – duplicate email, application, or review |

## Error Envelope

```json
{
  "statusCode": 400,
  "message": ["name should not be empty"],
  "error": "Bad Request"
}
```

---

## Endpoint Summary

| Method | Path | Who can call | Request body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | public | `{ name, email, password, role: "client"\|"helper", district? }` | 201 `{ accessToken, user }` | 400, 409 |
| POST | `/api/auth/login` | public | `{ email, password }` | 200 `{ accessToken, user }` | 400, 401 |
| GET | `/api/auth/me` | anyone logged in | - | 200 `User` | 401 |
| POST | `/api/auth/logout` | anyone logged in | - | 200 `{ message }` | 401 |
| GET | `/api/users` | admin | - | 200 `User[]` | 401, 403 |
| POST | `/api/users` | admin | `{ name, email, password, role }` | 201 `User` | 400, 401, 403, 409 |
| GET | `/api/users/:id` | self, admin | - | 200 `User` | 401, 403, 404 |
| PATCH | `/api/users/:id` | self, admin | `{ name?, email?, password?, role? }` | 200 `User` | 400, 401, 403, 404 |
| DELETE | `/api/users/:id` | self, admin | - | 204 | 401, 403, 404 |
| GET | `/api/helper-profiles` | public | - (query: `availability`, `experienceLevel`) | 200 `HelperProfile[]` | - |
| GET | `/api/helper-profiles/:id` | public | - | 200 `HelperProfile` | 404 |
| POST | `/api/helper-profiles` | helper, admin | `{ experienceLevel, degrees?, availability, district, bio? }` | 201 `HelperProfile` | 400, 401, 403 |
| PATCH | `/api/helper-profiles/:id` | owner helper, admin | partial profile fields | 200 `HelperProfile` | 400, 401, 403, 404 |
| DELETE | `/api/helper-profiles/:id` | owner helper, admin | - | 204 | 401, 403, 404 |
| GET | `/api/jobs` | anyone logged in | - (query: `urgency`, `timeType`, `district`, `mine`) | 200 `JobPosting[]` | 401 |
| GET | `/api/jobs/:id` | anyone logged in | - | 200 `JobPosting` | 401, 404 |
| POST | `/api/jobs` | client, admin | `{ title, description, timeType, urgency?, district }` | 201 `JobPosting` | 400, 401, 403 |
| PATCH | `/api/jobs/:id` | owner client, admin | partial job fields + `status?` | 200 `JobPosting` | 400, 401, 403, 404 |
| DELETE | `/api/jobs/:id` | owner client, admin | - | 204 | 401, 403, 404 |
| GET | `/api/applications` | anyone logged in (scoped by role) | - (query: `jobId`) | 200 `Application[]` | 401 |
| GET | `/api/applications/:id` | applicant, job owner, admin | - | 200 `Application` | 401, 403, 404 |
| POST | `/api/applications` | helper, admin | `{ jobId }` | 201 `Application` | 400, 401, 403, 404, 409 |
| PATCH | `/api/applications/:id` | job owner client, admin | `{ status: "pending"\|"accepted"\|"declined" }` | 200 `Application` | 400, 401, 403, 404 |
| DELETE | `/api/applications/:id` | applicant, job owner, admin | - | 204 | 401, 403, 404 |
| GET | `/api/reviews` | public | - (query: `helperId`, `clientId`) | 200 `Review[]` | - |
| GET | `/api/reviews/:id` | public | - | 200 `Review` | 404 |
| POST | `/api/reviews` | client, admin | `{ jobId, helperId, ratingScore, comment? }` | 201 `Review` | 400, 401, 403, 404, 409 |
| PATCH | `/api/reviews/:id` | review author, admin | `{ ratingScore?, comment? }` | 200 `Review` | 400, 401, 403, 404 |
| DELETE | `/api/reviews/:id` | review author, admin | - | 204 | 401, 403, 404 |
