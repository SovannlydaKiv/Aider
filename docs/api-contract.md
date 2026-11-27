# Appendix B – API Contract

Base URL: `http://localhost:4000/api`

All responses use `Content-Type: application/json`.

---

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK – resource returned |
| 201 | Created – resource created |
| 204 | No Content – deleted successfully |
| 400 | Bad Request – validation error |
| 404 | Not Found – resource not found |

## Error Envelope

```json
{
  "statusCode": 400,
  "message": ["name should not be empty"],
  "error": "Bad Request"
}
```

---

## Users

### `POST /api/users` – Register a new user
**Body**
```json
{ "name": "string", "email": "string", "password": "string", "role": "client|helper|admin" }
```
**201** – Returns created user (password omitted).  
**400** – Validation error.

### `GET /api/users` – List all users
**200** – Array of users.

### `GET /api/users/:id` – Get user by ID
**200** – User object.  
**404** – User not found.

### `PATCH /api/users/:id` – Update user
**Body** – Partial user fields.  
**200** – Updated user.  
**404** – User not found.

### `DELETE /api/users/:id` – Delete user
**204** – No content.  
**404** – User not found.

---

## Helper Profiles

### `POST /api/helper-profiles` – Create helper profile
**Body**
```json
{
  "userId": 1,
  "experienceLevel": "none|some|degree",
  "degrees": ["string"],
  "availability": "full_time|part_time|whenever_needed",
  "district": "string",
  "bio": "string"
}
```
**201** – Created profile.  
**400** – Validation error.

### `GET /api/helper-profiles` – List all helper profiles
**Query params**: `availability`, `experienceLevel` (optional filters)  
**200** – Array of profiles.

### `GET /api/helper-profiles/:id` – Get profile by ID
**200** – Profile object.  
**404** – Profile not found.

### `PATCH /api/helper-profiles/:id` – Update profile
**200** – Updated profile.  
**404** – Not found.

### `DELETE /api/helper-profiles/:id` – Delete profile
**204** – No content.  
**404** – Not found.

---

## Job Postings

### `POST /api/jobs` – Create job posting
**Body**
```json
{
  "clientId": 1,
  "title": "string",
  "description": "string",
  "timeType": "full_time|part_time|whenever_needed",
  "urgency": "low|normal|urgent",
  "district": "string"
}
```
**201** – Created job.  
**400** – Validation error.

### `GET /api/jobs` – List all job postings
**Query params**: `urgency`, `timeType`, `district` (optional filters)  
**200** – Array of jobs.

### `GET /api/jobs/:id` – Get job by ID
**200** – Job object with applications count.  
**404** – Job not found.

### `PATCH /api/jobs/:id` – Update job posting
**200** – Updated job.  
**404** – Not found.

### `DELETE /api/jobs/:id` – Delete job posting
**204** – No content.  
**404** – Not found.

---

## Applications

### `POST /api/applications` – Apply to a job
**Body**
```json
{ "jobId": 1, "helperId": 2 }
```
**201** – Created application.  
**400** – Validation error or already applied.

### `GET /api/applications` – List applications
**Query params**: `jobId`, `helperId` (optional filters)  
**200** – Array of applications.

### `GET /api/applications/:id` – Get application by ID
**200** – Application object.  
**404** – Not found.

### `PATCH /api/applications/:id` – Update application status
**Body**
```json
{ "status": "pending|accepted|declined" }
```
**200** – Updated application.  
**404** – Not found.

### `DELETE /api/applications/:id` – Delete application
**204** – No content.  
**404** – Not found.

---

## Reviews

### `POST /api/reviews` – Leave a review
**Body**
```json
{
  "clientId": 1,
  "helperId": 2,
  "jobId": 1,
  "ratingScore": 5,
  "comment": "string"
}
```
**201** – Created review.  
**400** – Validation error.

### `GET /api/reviews` – List all reviews
**Query params**: `helperId`, `clientId` (optional filters)  
**200** – Array of reviews.

### `GET /api/reviews/:id` – Get review by ID
**200** – Review object.  
**404** – Not found.

### `DELETE /api/reviews/:id` – Delete review
**204** – No content.  
**404** – Not found.
