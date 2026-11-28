# FlowDesk — Database Design

**Version:** 1.0  
**Status:** Proposed — MVP  
**Database:** PostgreSQL  
**ORM:** Prisma  
**Architecture:** Multi-tenant relational database  
**Last Updated:** November 28, 2026

---

## 1. Database Overview

FlowDesk uses PostgreSQL as its primary relational database.

The database supports multiple organizations, with each organization operating as an independent tenant.

Users can belong to multiple organizations through membership records. Their permissions are evaluated separately within each organization.

### 1.1 Database Principles

- Use UUID primary keys.
- Use explicit foreign key relationships.
- Enforce uniqueness at the database level.
- Use transactions for operations involving multiple records.
- Index frequently queried columns.
- Enforce tenant isolation in every organization-scoped operation.
- Store timestamps in UTC.
- Store password and token hashes, never plaintext credentials.
- Prefer relational integrity over duplicated data.

### 1.2 Entity Overview

| Entity | Responsibility |
|---|---|
| User | User accounts |
| Organization | Tenant workspaces |
| Membership | User-to-organization relationships |
| Invitation | Organization invitations |
| Project | Organization projects |
| ProjectMember | Project-level access |
| Task | Project tasks |
| TaskComment | Task discussions |
| RefreshToken | Authentication sessions |
| Notification | User notifications |

---

## 2. Entity Relationships

### 2.1 High-Level ER Diagram

```mermaid
erDiagram
    USER ||--o{ MEMBERSHIP : has
    ORGANIZATION ||--o{ MEMBERSHIP : contains
    ORGANIZATION ||--o{ INVITATION : creates
    USER ||--o{ INVITATION : invites
    ORGANIZATION ||--o{ PROJECT : owns
    PROJECT ||--o{ PROJECT_MEMBER : contains
    USER ||--o{ PROJECT_MEMBER : joins
    PROJECT ||--o{ TASK : contains
    USER ||--o{ TASK : creates
    USER ||--o{ TASK : assigned
    TASK ||--o{ TASK_COMMENT : has
    USER ||--o{ TASK_COMMENT : writes
    USER ||--o{ REFRESH_TOKEN : owns
    USER ||--o{ NOTIFICATION : receives
```

### 2.2 Relationship Rules

- One user can belong to multiple organizations.
- One organization can have multiple memberships.
- One organization can own multiple projects.
- One project can have multiple project members.
- One project can contain multiple tasks.
- A task can have zero or one assignee.
- A task can have multiple comments.
- A user can have multiple active or revoked refresh token records.
- A user can receive multiple notifications.

---

## 3. Entity Specifications

### 3.1 User

Stores account and profile information.

| Field | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| firstName | VARCHAR(100) | Required |
| lastName | VARCHAR(100) | Required |
| email | VARCHAR(255) | Required, unique |
| passwordHash | TEXT | Required |
| avatarUrl | TEXT | Optional |
| isActive | BOOLEAN | Default true |
| emailVerifiedAt | TIMESTAMP | Optional |
| createdAt | TIMESTAMP | Required |
| updatedAt | TIMESTAMP | Required |

Rules:

- Email must be unique.
- Email should be normalized before storage.
- Passwords must be securely hashed.
- User deletion must respect dependent records and retention requirements.

### 3.2 Organization

Represents a tenant workspace.

| Field | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| name | VARCHAR(150) | Required |
| slug | VARCHAR(180) | Required, unique |
| description | TEXT | Optional |
| ownerId | UUID | Foreign key to User |
| createdAt | TIMESTAMP | Required |
| updatedAt | TIMESTAMP | Required |

Rules:

- Every organization has an owner.
- Organization slugs must be unique.
- The creator becomes the initial Owner through a Membership record.
- The owner must also have a valid organization membership.
- Ownership transfers must be transactional.

### 3.3 Membership

Connects users to organizations.

| Field | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| organizationId | UUID | Foreign key |
| userId | UUID | Foreign key |
| role | ENUM | OWNER, ADMIN, MEMBER |
| joinedAt | TIMESTAMP | Required |
| createdAt | TIMESTAMP | Required |
| updatedAt | TIMESTAMP | Required |

Constraints:

- Unique combination of organizationId and userId.
- A user cannot have duplicate memberships in the same organization.
- An organization must retain at least one Owner.
- A user's role is scoped to one organization.

### 3.4 Invitation

Stores pending and completed organization invitations.

| Field | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| organizationId | UUID | Foreign key |
| email | VARCHAR(255) | Required |
| role | ENUM | ADMIN or MEMBER |
| tokenHash | TEXT | Required |
| invitedById | UUID | Foreign key to User |
| acceptedAt | TIMESTAMP | Optional |
| expiresAt | TIMESTAMP | Required |
| revokedAt | TIMESTAMP | Optional |
| createdAt | TIMESTAMP | Required |

Rules:

- Invitations must expire.
- Invitation tokens must be securely generated and stored as hashes.
- An invitation cannot be accepted more than once.
- Revoked or expired invitations cannot be accepted.
- Acceptance must verify the invitation email against the authenticated account.
- An invitation must not create duplicate organization memberships.

### 3.5 Project

Represents a project owned by an organization.

| Field | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| organizationId | UUID | Foreign key |
| name | VARCHAR(180) | Required |
| description | TEXT | Optional |
| status | ENUM | PLANNING, ACTIVE, ON_HOLD, COMPLETED, ARCHIVED |
| startDate | TIMESTAMP | Optional |
| dueDate | TIMESTAMP | Optional |
| createdById | UUID | Foreign key to User |
| createdAt | TIMESTAMP | Required |
| updatedAt | TIMESTAMP | Required |
| archivedAt | TIMESTAMP | Optional |

Rules:

- A project belongs to exactly one organization.
- Only authorized organization members can create projects.
- Project access is controlled through project membership and applicable administrative permissions.
- Archived projects are excluded from default active project lists.

### 3.6 ProjectMember

Defines access to an individual project.

| Field | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| projectId | UUID | Foreign key |
| userId | UUID | Foreign key |
| addedAt | TIMESTAMP | Required |

Constraints:

- Unique combination of projectId and userId.
- A project member must also be a member of the project's organization.
- Only authorized users can manage project membership.

Organization administrators may have organization-wide administrative access according to the authorization policy, without requiring individual project membership.

### 3.7 Task

Represents a work item inside a project.

| Field | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| projectId | UUID | Foreign key |
| title | VARCHAR(200) | Required |
| description | TEXT | Optional |
| status | ENUM | TODO, IN_PROGRESS, IN_REVIEW, DONE |
| priority | ENUM | LOW, MEDIUM, HIGH, URGENT |
| assigneeId | UUID | Optional foreign key to User |
| createdById | UUID | Foreign key to User |
| dueDate | TIMESTAMP | Optional |
| position | DECIMAL | Required for board ordering |
| createdAt | TIMESTAMP | Required |
| updatedAt | TIMESTAMP | Required |

Rules:

- Every task belongs to one project.
- A task may have one assignee.
- The assignee must belong to the organization and be authorized as a member of the project.
- Task status changes must be validated.
- Kanban ordering must be persisted.
- Task deletion must follow the defined comment and retention policy.

### 3.8 TaskComment

Stores discussions associated with tasks.

| Field | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| taskId | UUID | Foreign key |
| authorId | UUID | Foreign key to User |
| content | TEXT | Required |
| createdAt | TIMESTAMP | Required |
| updatedAt | TIMESTAMP | Required |
| deletedAt | TIMESTAMP | Optional |

Rules:

- Comments belong to one task.
- Only authorized users can access task comments.
- Users can edit or delete their own comments.
- Additional moderation permissions may be introduced later.

### 3.9 RefreshToken

Manages authenticated sessions.

| Field | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| userId | UUID | Foreign key |
| tokenHash | TEXT | Required |
| expiresAt | TIMESTAMP | Required |
| revokedAt | TIMESTAMP | Optional |
| createdAt | TIMESTAMP | Required |

Rules:

- Never store raw refresh tokens.
- Tokens must be revocable.
- Token rotation must invalidate the previous token.
- Expired and revoked tokens must be rejected.
- Session cleanup can be handled through a scheduled maintenance job.

### 3.10 Notification

Stores user notifications.

| Field | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| userId | UUID | Foreign key |
| organizationId | UUID | Optional foreign key |
| type | ENUM | Notification category |
| title | VARCHAR(200) | Required |
| message | TEXT | Required |
| payload | JSONB | Optional |
| readAt | TIMESTAMP | Optional |
| createdAt | TIMESTAMP | Required |

Rules:

- Notifications belong to a recipient.
- A notification must not expose data from an inaccessible organization or project.
- Read status is tracked independently for each recipient.

---

## 4. Important Database Constraints

### 4.1 Unique Constraints

- User email.
- Organization slug.
- Organization membership pair.
- Project membership pair.

### 4.2 Foreign Key Constraints

All relationships must enforce referential integrity.

Deletion behavior must be selected deliberately:

- Cascade where dependent records have no independent meaning.
- Restrict where deleting a parent could destroy important records.
- Set null where an optional relationship can safely be removed.

For example, deleting a project must not silently erase records required by a retention or audit policy.

### 4.3 Business Constraints

- Every organization must have an Owner.
- A project member must belong to its organization.
- A task assignee must be eligible for the project.
- Invitation acceptance must be atomic.
- An organization cannot be left without an Owner.

Some cross-record business rules require transactional backend validation in addition to database constraints.

---

## 5. Indexing Strategy

Initial indexes:

| Table | Index | Purpose |
|---|---|---|
| User | email | Authentication lookup |
| Organization | slug | Organization lookup |
| Membership | organizationId, userId | Tenant membership checks |
| Membership | userId | List user's organizations |
| Invitation | organizationId, email | Invitation lookup |
| Invitation | expiresAt | Expiration management |
| Project | organizationId, status | Workspace project listing |
| ProjectMember | projectId, userId | Project authorization |
| Task | projectId, status | Kanban board queries |
| Task | assigneeId, status | Assigned task queries |
| Task | dueDate | Deadline queries |
| TaskComment | taskId, createdAt | Task discussion history |
| RefreshToken | userId | Session management |
| Notification | userId, readAt | Notification listing |

Additional indexes should be introduced based on actual query patterns and query plans.

---

## 6. Multi-Tenant Data Isolation

FlowDesk initially uses a shared PostgreSQL database and shared schema.

All tenants share the same database tables, but their organization-owned data remains logically separated.

### Required Rules

1. Organization context must be resolved from authenticated and authorized server-side context.
2. Every organization-scoped query must include the relevant tenant scope.
3. Resource ownership must be verified before reads and writes.
4. Project membership must be checked where project access is restricted.
5. Tenant identifiers supplied by clients must never be treated as proof of authorization.
6. Background jobs must preserve tenant context.
7. Cross-tenant access must be tested.

### Defense in Depth

The application layer must enforce tenant isolation.

PostgreSQL Row-Level Security may be introduced later as an additional defense, but it must not replace application authorization.

---

## 7. Transactions

The following operations should use database transactions:

- Creating an organization and its initial Owner membership.
- Accepting an invitation and creating membership.
- Transferring organization ownership.
- Assigning a task to a project member.
- Refresh token rotation and revocation.
- Deleting or archiving resources with dependent operations.

Transactions must prevent partially completed business operations.

---

## 8. Data Lifecycle and Retention

- Archived projects remain available to authorized users.
- Deleted comments may use soft deletion.
- Refresh tokens are revoked on logout and account security events.
- Expired invitations must no longer be usable.
- Account deletion must follow a defined retention and anonymization policy.
- Organization deletion must require explicit ownership verification.

The final retention policy will be defined before production launch.

---

## 9. Prisma Implementation Guidelines

Prisma will manage:

- Database schema definitions.
- Migrations.
- Generated database client.
- Relational queries.
- Transactions.

Guidelines:

- Keep the Prisma schema organized and documented.
- Use migrations for schema changes.
- Never edit production databases manually as a normal development workflow.
- Review generated migrations before applying them.
- Use transactions for multi-step operations.
- Keep database access behind repository or persistence abstractions.
- Avoid leaking raw Prisma types throughout the application.

### Initial Migration Strategy

1. Create the initial Prisma schema.
2. Validate the schema.
3. Generate the Prisma client.
4. Create the initial development migration.
5. Apply the migration to the local database.
6. Verify tables, constraints and indexes.
7. Add integration tests for important relationships.

---

## 10. Definition of Database Design Completion

The database design is ready for implementation when:

- All MVP entities are defined.
- Primary keys and foreign keys are specified.
- Relationships are documented.
- Unique constraints are identified.
- Tenant ownership is explicit.
- Authorization-related relationships are defined.
- Indexing requirements are documented.
- Transaction boundaries are identified.
- The Prisma schema passes validation.
- Initial migration tests pass.

---

**End of Document**

*FlowDesk — Organize work. Empower teams. Deliver results.*