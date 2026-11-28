# FlowDesk — Technical Architecture

**Version:** 1.0  
**Status:** In Development  
**Architecture Style:** Modular Monolith + Clean Architecture Principles  
**Last Updated:** November 28, 2026

---

## 1. Architecture Overview

FlowDesk is a multi-tenant project management SaaS application.

The system consists of three main layers:

1. Angular frontend — user interface and client-side application logic.
2. NestJS backend — business logic, authentication, authorization, and API.
3. PostgreSQL database — persistent application data managed through Prisma ORM.

The frontend communicates with the backend through a versioned REST API.

The backend is responsible for enforcing business rules, validating requests, managing tenant isolation, and interacting with the database.

### 1.1 High-Level Architecture

```mermaid
flowchart TD
    U[User] --> FE[Angular Frontend]
    FE --> API[REST API /api/v1]
    API --> AUTH[Authentication & Authorization]
    AUTH --> MODULES[NestJS Business Modules]
    MODULES --> PRISMA[Prisma ORM]
    PRISMA --> DB[(PostgreSQL)]

    MODULES --> COMMON[Shared Backend Infrastructure]
```

### 1.2 Architectural Principles

- Separation of concerns.
- Feature-based frontend organization.
- Modular backend architecture.
- Dependency inversion where appropriate.
- Explicit authorization.
- Multi-tenant data isolation.
- Reusable components and services.
- Testable business logic.
- Consistent API contracts.
- Avoid premature microservices.

---

## 2. Technology Stack

### 2.1 Frontend

| Technology | Responsibility |
|---|---|
| Angular | Frontend framework |
| TypeScript | Application language |
| Angular Router | Navigation |
| Angular Signals | Local and shared reactive state |
| RxJS | Asynchronous operations and streams |
| Reactive Forms | Form handling and validation |
| Tailwind CSS | Styling |
| Angular HTTP Client | Backend communication |
| Angular CDK | UI utilities, including drag and drop |

### 2.2 Backend

| Technology | Responsibility |
|---|---|
| Node.js | Runtime |
| NestJS | Backend framework |
| TypeScript | Application language |
| REST API | Client/server communication |
| Prisma | Database access |
| PostgreSQL | Relational database |
| JWT | Authentication |
| class-validator | DTO validation |
| class-transformer | Request transformation |

### 2.3 Development Tools

- Git and GitHub.
- Visual Studio Code.
- Docker.
- Docker Compose.
- Postman or equivalent API client.
- GitHub Actions.
- Automated testing tools.

---

## 3. Frontend Architecture

### 3.1 Architecture Style

The Angular application follows a feature-based architecture with Clean Architecture principles.

The application is divided into:

- Core.
- Shared.
- Features.

The goal is to separate global application infrastructure, reusable UI elements, and business-specific functionality.

### 3.2 Frontend Folder Structure

```text
frontend/
│
├── public/
│
├── src/
│   ├── app/
│   │   │
│   │   ├── core/
│   │   │   ├── auth/
│   │   │   ├── guards/
│   │   │   ├── interceptors/
│   │   │   ├── services/
│   │   │   └── layout/
│   │   │
│   │   ├── shared/
│   │   │   ├── components/
│   │   │   ├── directives/
│   │   │   ├── pipes/
│   │   │   ├── models/
│   │   │   └── utils/
│   │   │
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── organizations/
│   │   │   ├── members/
│   │   │   ├── projects/
│   │   │   ├── tasks/
│   │   │   ├── comments/
│   │   │   ├── notifications/
│   │   │   └── settings/
│   │   │
│   │   ├── app.config.ts
│   │   ├── app.routes.ts
│   │   └── app.ts
│   │
│   ├── assets/
│   ├── styles.css
│   └── index.html
│
├── angular.json
├── package.json
└── tsconfig.json
```

### 3.3 Core Layer

The Core layer contains application-wide infrastructure.

Responsibilities:

- Authentication state.
- HTTP interceptors.
- Route guards.
- Global services.
- Application layouts.

Rules:

- Core services should be instantiated once where appropriate.
- Core must not contain project-specific business logic.
- Features can consume core services.
- Core should not depend on individual feature implementations.

### 3.4 Shared Layer

The Shared layer contains reusable presentation and utility elements.

Examples:

- Buttons.
- Inputs.
- Modals.
- Dropdowns.
- Badges.
- Loading indicators.
- Reusable cards.
- Pipes.
- Directives.

Rules:

- Shared components must remain reusable.
- Shared code must not depend on individual business features.
- Avoid placing business-specific API services in Shared.

### 3.5 Features Layer

Each feature represents a business domain.

Feature modules:

- Auth.
- Dashboard.
- Organizations.
- Members.
- Projects.
- Tasks.
- Comments.
- Notifications.
- Settings.

Each feature should organize its code around its own responsibilities.

Example:

```text
features/
└── projects/
    ├── data-access/
    │   ├── projects-api.service.ts
    │   └── projects.repository.ts
    │
    ├── models/
    │   └── project.model.ts
    │
    ├── pages/
    │   ├── projects-list/
    │   ├── project-details/
    │   └── project-create/
    │
    ├── components/
    │   ├── project-card/
    │   └── project-form/
    │
    ├── services/
    │   └── projects.facade.ts
    │
    └── projects.routes.ts
```

This structure may be adjusted for smaller features to avoid unnecessary files.

### 3.6 Frontend Dependency Rules

The intended dependency direction is:

```text
Presentation
     |
     v
Feature Services / Facades
     |
     v
Data Access
     |
     v
HTTP API
```

Additional rules:

- Components should focus on presentation and user interaction.
- Facades coordinate feature state and operations.
- API services handle HTTP communication.
- Models define application data contracts.
- Shared components must not depend on feature-specific code.
- Feature code should not directly manipulate another feature's internal state.

### 3.7 State Management

FlowDesk uses Angular Signals and RxJS.

**Signals:**
- UI state.
- Selected workspace.
- Active filters.
- Local feature state.
- Derived values.

**RxJS:**
- HTTP requests.
- Asynchronous streams.
- Request composition.
- Event-driven operations.

Avoid introducing a large global state management library unless actual application complexity requires it.

### 3.8 Routing

Angular Router manages navigation.

Planned route groups:

```text
/
├── /login
├── /register
├── /forgot-password
│
└── /app
    ├── /dashboard
    ├── /organizations
    ├── /projects
    ├── /projects/:projectId
    ├── /tasks
    ├── /members
    └── /settings
```

Protected routes require authentication.

Organization and project access must also be validated by the backend.

---

## 4. Backend Architecture

### 4.1 Architecture Style

The backend follows a modular monolith architecture using NestJS.

Each business domain is implemented as a separate module.

Modules encapsulate:

- Controllers.
- Services.
- DTOs.
- Entities or domain models.
- Persistence operations.
- Business rules.

The modular monolith provides clear separation without the operational complexity of microservices.

### 4.2 Backend Folder Structure

```text
backend/
│
├── src/
│   │
│   ├── common/
│   │   ├── decorators/
│   │   ├── filters/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── pipes/
│   │   └── validators/
│   │
│   ├── config/
│   │
│   ├── database/
│   │   ├── prisma/
│   │   └── database.module.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── organizations/
│   │   ├── memberships/
│   │   ├── invitations/
│   │   ├── projects/
│   │   ├── tasks/
│   │   ├── comments/
│   │   └── notifications/
│   │
│   ├── app.module.ts
│   └── main.ts
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── test/
│
├── .env.example
├── nest-cli.json
├── package.json
└── tsconfig.json
```

### 4.3 Backend Module Structure

Example: Projects module.

```text
projects/
│
├── dto/
│   ├── create-project.dto.ts
│   ├── update-project.dto.ts
│   └── assign-project-member.dto.ts
│
├── controllers/
│   └── projects.controller.ts
│
├── services/
│   └── projects.service.ts
│
├── repositories/
│   └── projects.repository.ts
│
├── entities/
│   └── project.entity.ts
│
└── projects.module.ts
```

Responsibilities:

**Controller**
- Receives HTTP requests.
- Validates request structure through DTOs and pipes.
- Delegates business operations to services.
- Returns appropriate HTTP responses.

**Service**
- Implements business rules.
- Coordinates domain operations.
- Verifies authorization context through trusted backend mechanisms.
- Coordinates repositories.

**Repository**
- Encapsulates database access.
- Uses Prisma.
- Handles persistence queries.

**DTO**
- Defines and validates incoming request data.

**Entity / Domain Model**
- Represents the business concepts and their relevant rules.

### 4.4 Backend Dependency Rules

```text
Controller
    |
    v
Service
    |
    v
Repository
    |
    v
Prisma
    |
    v
PostgreSQL
```

Rules:

- Controllers must not contain business logic.
- Services must not depend on HTTP request objects unnecessarily.
- Repositories must not implement authorization policies.
- Database access must be centralized through the persistence layer.
- Modules should communicate through explicit exported services or well-defined contracts.
- Avoid circular module dependencies.

---

## 5. Backend Business Modules

| Module | Responsibility |
|---|---|
| AuthModule | Authentication, tokens and password management |
| UsersModule | User profiles and account information |
| OrganizationsModule | Organization lifecycle and settings |
| MembershipsModule | Organization membership and roles |
| InvitationsModule | Invitation creation and acceptance |
| ProjectsModule | Project lifecycle and membership |
| TasksModule | Task lifecycle and assignment |
| CommentsModule | Task comments |
| NotificationsModule | User notifications |

Each module owns its domain logic and coordinates its own persistence operations.

---

## 6. Authentication Architecture

### 6.1 Authentication Strategy

FlowDesk uses JWT-based authentication with access and refresh tokens.

Initial design:

- Short-lived access token.
- Longer-lived refresh token.
- Secure token rotation.
- Refresh token revocation.
- Password hashing.

### 6.2 Authentication Flow

```mermaid
sequenceDiagram
    actor User
    participant FE as Angular
    participant API as NestJS
    participant DB as PostgreSQL

    User->>FE: Submit credentials
    FE->>API: POST /auth/login
    API->>DB: Verify user
    DB-->>API: User record
    API-->>FE: Access token + refresh cookie
    FE-->>User: Authenticated application

    FE->>API: Protected request
    API->>API: Validate access token
    API-->>FE: Authorized response
```

### 6.3 Token Security

- Passwords must be hashed using a suitable password hashing algorithm.
- Refresh tokens must be stored securely, preferably as hashes in the database.
- Refresh tokens must be rotated on successful refresh.
- Refresh tokens must be revocable.
- Cookies must use HttpOnly and Secure in production.
- SameSite policy and CSRF protection must be considered when using cookies.
- Access tokens must have limited lifetimes.
- Logout must invalidate the relevant refresh token session.

The precise token transport strategy must be finalized during authentication implementation.

---

## 7. Multi-Tenant Architecture

### 7.1 Tenant Model

An organization represents a tenant.

A user can belong to multiple organizations through Membership records.

```text
User
  |
  | 1:N
  v
Membership
  |
  | N:1
  v
Organization
  |
  +---- Projects
  |
  +---- Invitations
  |
  +---- Members
```

### 7.2 Tenant Isolation Rules

- Every organization-owned record must have an organization relationship or an unambiguous tenant ownership path.
- Every organization-scoped query must be restricted to an authorized organization.
- Project access must be validated separately from organization membership.
- Task access must be validated through its project and organization relationships.
- User-supplied tenant identifiers must never be trusted without verification.
- Background jobs must retain tenant context.
- Cross-tenant resource access must be tested.

### 7.3 Authorization Flow

```mermaid
flowchart TD
    A[Incoming API Request] --> B{Authenticated?}
    B -->|No| X[401 Unauthorized]
    B -->|Yes| C[Identify User]
    C --> D[Resolve Organization Context]
    D --> E{Organization Membership Valid?}
    E -->|No| Y[403 Forbidden]
    E -->|Yes| F[Check Role and Resource Permissions]
    F --> G{Authorized?}
    G -->|No| Y
    G -->|Yes| H[Execute Business Operation]
```

Authorization must happen on the backend, not only through Angular route guards.

---

## 8. Frontend and Backend Communication

### 8.1 API Base URL

Development API:

`http://localhost:3000/api/v1`

Production API URL must be configured through environment-specific configuration.

### 8.2 HTTP Communication

Angular uses HttpClient for REST communication.

Responsibilities:

- Send requests.
- Handle responses.
- Manage authentication.
- Handle errors.
- Coordinate loading states.
- Transform API responses into feature state where necessary.

### 8.3 API Versioning

Initial API prefix:

`/api/v1`

Breaking changes should be managed through explicit API versioning decisions.

---

## 9. Error Handling

### Frontend

The frontend must:

- Display understandable errors.
- Provide validation feedback.
- Handle expired authentication.
- Handle network failures.
- Display loading and empty states.
- Avoid exposing sensitive backend error details.

### Backend

The backend must:

- Use consistent HTTP status codes.
- Validate incoming data.
- Handle expected business errors explicitly.
- Log unexpected errors.
- Avoid exposing stack traces in production.

Initial status code conventions:

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 204 | Successful request without response body |
| 400 | Invalid request |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 409 | Resource conflict |
| 422 | Business validation failure, where appropriate |
| 500 | Unexpected server error |

---

## 10. Environment Configuration

The application must support separate development, testing, and production environments.

### Backend Environment Variables

Example:

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/flowdesk
JWT_ACCESS_SECRET=replace-with-a-secure-secret
JWT_REFRESH_SECRET=replace-with-a-secure-secret
FRONTEND_URL=http://localhost:4200
```

Never commit real credentials or secrets.

A safe `.env.example` file must contain placeholders only.

### Frontend Environment

Angular environment-specific configuration must contain public configuration only, such as the API base URL.

Never place private credentials in frontend code.

---

## 11. Testing Architecture

### Frontend Testing

- Component unit tests.
- Service unit tests.
- Form validation tests.
- Route guard tests.
- API integration tests.
- End-to-end user journey tests.

### Backend Testing

- Service unit tests.
- Controller tests.
- Repository integration tests.
- Authentication tests.
- Authorization tests.
- Tenant isolation tests.
- API end-to-end tests.

### Critical Security Tests

- User cannot access another organization's resources.
- Member cannot perform Owner-only operations.
- Non-project members cannot access restricted project data.
- Invalid invitations cannot be accepted.
- Expired or revoked refresh tokens cannot be reused.

---

## 12. Deployment Architecture

Initial deployment model:

```mermaid
flowchart TD
    U[Users] --> FE[Angular Application]
    FE --> API[NestJS API]
    API --> DB[(PostgreSQL)]
```

The frontend, backend, and database can be deployed independently while remaining part of one product.

Docker should be used to make local development and deployment environments more consistent.

GitHub Actions will eventually automate:

- Code quality checks.
- Frontend tests.
- Backend tests.
- Production builds.
- Deployment workflows.

---

## 13. Architectural Decisions

| Decision | Selected Approach | Reason |
|---|---|---|
| Frontend framework | Angular | Structured application development |
| Frontend architecture | Feature-based + Clean Architecture principles | Separation of concerns |
| Backend framework | NestJS | Modular and maintainable Node.js backend |
| Backend architecture | Modular monolith | Avoid premature distributed complexity |
| Database | PostgreSQL | Relational consistency |
| ORM | Prisma | Type-safe database access |
| API | REST | Clear frontend/backend contracts |
| Authentication | JWT access + refresh tokens | Stateless access authentication with revocable sessions |
| State management | Signals + RxJS | Native Angular reactivity |
| Multi-tenancy | Shared database with tenant-scoped records | Practical SaaS foundation |

---

## 14. Architecture Evolution

The architecture should evolve as actual requirements grow.

Potential future improvements:

- Background job processing.
- Email delivery service.
- Caching.
- Object storage for attachments.
- Real-time updates.
- Advanced observability.
- Audit logging.
- Database read optimization.
- Separate services only when justified by independent scaling or operational needs.

Do not introduce these technologies simply for the sake of complexity.

---

## 15. Final Architecture Principles

FlowDesk must maintain:

1. Clear separation between frontend, backend, and database responsibilities.
2. Explicit module boundaries.
3. Consistent business rules.
4. Backend-enforced tenant isolation.
5. Secure authentication and authorization.
6. Reusable and maintainable code.
7. Testable application logic.
8. Documented API contracts.
9. Incremental development.
10. No unnecessary architectural complexity.

---

**End of Document**

*FlowDesk — Organize work. Empower teams. Deliver results.*