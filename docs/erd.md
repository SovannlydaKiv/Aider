# Entity Relationship Diagram (ERD)

## Entities & Relations

```mermaid
erDiagram
    User {
        int     id          PK
        string  name
        string  email
        string  passwordHash
        string  role
        datetime createdAt
    }

    HelperProfile {
        int     id              PK
        int     userId          FK
        string  experienceLevel
        string  degrees
        string  availability
        string  district
        string  bio
    }

    JobPosting {
        int     id          PK
        int     clientId    FK
        string  title
        string  description
        string  timeType
        string  urgency
        string  district
        string  status
        datetime createdAt
    }

    Application {
        int     id          PK
        int     jobId       FK
        int     helperId    FK
        string  status
        datetime appliedAt
    }

    Review {
        int     id          PK
        int     clientId    FK
        int     helperId    FK
        int     jobId       FK
        int     ratingScore
        string  comment
        datetime createdAt
    }

    User ||--o| HelperProfile  : "has one"
    User ||--o{ JobPosting     : "posts (as client)"
    User ||--o{ Application    : "applies (as helper)"
    User ||--o{ Review         : "writes (as client)"
    User ||--o{ Review         : "receives (as helper)"
    JobPosting ||--o{ Application : "has many"
    JobPosting ||--o| Review      : "has one"
```

## Relation Explanation

### User → HelperProfile (1-N mapped as 1-1 here)
A `User` with the role `helper` **has at most one** `HelperProfile`. This is a **1-to-1** relationship because a helper only needs one profile to present themselves to clients.

### JobPosting → Application (1-N)
One `JobPosting` can receive **many** `Applications` from different helpers. This is a **1-to-N** relationship:
- **1** side: `JobPosting`
- **N** side: `Application`

We chose 1-N (not N-N) because an `Application` is not a plain join table — it carries its own data (`status`, `appliedAt`). Modelling it as an explicit entity lets us store and update the status of each individual application independently, which is essential for the approve/decline workflow.
