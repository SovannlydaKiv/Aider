# Aider Backend

NestJS REST API backed by PostgreSQL (via Docker) and Prisma ORM.

## Quick Start

### 1. Start PostgreSQL

```bash
docker compose up -d
```

### 2. Install dependencies

```bash
npm install
```

### 3. Run database migrations

```bash
npx prisma migrate dev --name init
```

### 4. Seed the database

```bash
npm run db:seed
```

### 5. Start the API server

```bash
npm run start:dev
```

API is available at **http://localhost:4000/api**

---

## Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma       # Prisma schema (all 5 models)
│   └── seed.ts             # Seed script with realistic Cambodian data
├── src/
│   ├── main.ts             # Bootstrap with global ValidationPipe
│   ├── app.module.ts       # Root module
│   ├── prisma/             # Global PrismaService
│   ├── users/              # Users CRUD (controller, service, DTOs)
│   ├── helper-profiles/    # HelperProfiles CRUD
│   ├── jobs/               # JobPostings CRUD
│   ├── applications/       # Applications CRUD
│   └── reviews/            # Reviews CRUD
├── docker-compose.yml      # PostgreSQL 16
└── .env                    # DATABASE_URL + PORT
```

## Entities

| Entity | Endpoints | Notes |
|---|---|---|
| User | GET/POST/PATCH/DELETE `/api/users` | Role: client, helper, admin |
| HelperProfile | GET/POST/PATCH/DELETE `/api/helper-profiles` | Filter by availability, experienceLevel |
| JobPosting | GET/POST/PATCH/DELETE `/api/jobs` | Filter by urgency, timeType, district |
| Application | GET/POST/PATCH/DELETE `/api/applications` | Filter by jobId, helperId |
| Review | GET/POST/PATCH/DELETE `/api/reviews` | Filter by helperId, clientId |

## Status Codes

| Code | Used for |
|---|---|
| **200** | Successful GET / PATCH |
| **201** | Successful POST (resource created) |
| **204** | Successful DELETE (no body) |
| **400** | Validation failure (class-validator) |
| **404** | Resource not found |

## Error Response Format

```json
{
  "statusCode": 400,
  "message": ["title should not be empty", "urgency must be one of: low, normal, urgent"],
  "error": "Bad Request"
}
```
