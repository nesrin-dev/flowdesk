# FlowDesk — API Contracts

**Version:** 1.0  
**Status:** Proposed — MVP  
**API Style:** REST  
**Base Path:** `/api/v1`  
**Backend:** NestJS  
**Last Updated:** November 28, 2026

---

## 1. API Overview

FlowDesk exposes a versioned REST API consumed by the Angular frontend.

The backend is responsible for:

- Authentication.
- Authorization.
- Request validation.
- Business rules.
- Tenant isolation.
- Database operations.
- Consistent error responses.

The API must never trust the frontend to enforce security.

### 1.1 Base URL

Development:

`http://localhost:3000/api/v1`

Production:

`https://api.example.com/api/v1`

The production domain is a placeholder and must be configured before deployment.

### 1.2 API Conventions

- Use JSON for request and response bodies unless otherwise specified.
- Use standard HTTP methods.
- Use plural resource names.
- Use UUIDs for resource identifiers.
- Use ISO 8601 timestamps in UTC.
- Use pagination for collections.
- Validate all request payloads.
- Return consistent error structures.
- Use explicit authorization for organization and project resources.

---

## 2. Authentication

### 2.1 Authentication Strategy

JWT access tokens and refresh tokens.

Recommended initial transport:

- Access token returned in the login response and held in application memory.
- Refresh token delivered through an HttpOnly cookie.
- Refresh endpoint uses the refresh cookie.
- Production cookies use Secure and an appropriate SameSite policy.
- CSRF protection must be implemented for cookie-authenticated refresh operations where applicable.

The frontend must not persist sensitive refresh tokens in localStorage.

### 2.2 Authentication Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a user |
| POST | `/auth/login` | Authenticate |
| POST | `/auth/refresh` | Rotate tokens |
| POST | `/auth/logout` | Revoke current session |
| POST | `/auth/logout-all` | Revoke all sessions |
| POST | `/auth/forgot-password` | Request password reset |
| POST | `/auth/reset-password` | Reset password |
| GET | `/auth/me` | Get current user |
| PATCH | `/auth/me` | Update profile |
| PATCH | `/auth/change-password` | Change password |

### 2.3 Registration Request

`POST /auth/register`

```json
{
  "firstName": "Nesrin",
  "lastName": "Jebali",
  "email": "user@example.com",
  "password": "StrongPassword123!"
}
```

Expected behavior:

- Validate all fields.
- Normalize email.
- Reject duplicate email addresses.
- Hash the password.
- Create the user account.
- Return an appropriate response.

### 2.4 Login Request

`POST /auth/login`

```json
{
  "email": "user@example.com",
  "password": "StrongPassword123!"
}
```

Example response:

```json
{
  "accessToken": "ACCESS_TOKEN",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "user": {
    "id": "USER_UUID",
    "firstName": "Nesrin",
    "lastName": "Jebali",
    "email": "user@example.com"
  }
}
```

The refresh token is delivered through the configured HttpOnly cookie, not included in this JSON response.

### 2.5 Refresh Request

`POST /auth/refresh`

Uses the refresh cookie.

Example response:

```json
{
  "accessToken": "NEW_ACCESS_TOKEN",
  "tokenType": "Bearer",
  "expiresIn": 900
}
```

Token rotation must invalidate the previous refresh token.

### 2.6 Logout

`POST /auth/logout`

- Revoke the current refresh token.
- Clear the refresh cookie.
- Return HTTP 204 on success.

---

## 3. Current User

### 3.1 Get Current User

`GET /auth/me`

Example response:

```json
{
  "id": "USER_UUID",
  "firstName": "Nesrin",
  "lastName": "Jebali",
  "email": "user@example.com",
  "avatarUrl": null,
  "emailVerifiedAt": null
}
```

### 3.2 Update Profile

`PATCH /auth/me`

```json
{
  "firstName": "Nesrin",
  "lastName": "Jebali",
  "avatarUrl": null
}
```

Users can update only their own profile.

---

## 4. Organizations

All organization endpoints require authentication and organization-level authorization.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/organizations` | Create organization |
| GET | `/organizations` | List user's organizations |
| GET | `/organizations/:organizationId` | Get organization |
| PATCH | `/organizations/:organizationId` | Update organization |
| DELETE | `/organizations/:organizationId` | Delete organization |
| POST | `/organizations/:organizationId/transfer-ownership` | Transfer ownership |

### 4.1 Create Organization

`POST /organizations`

```json
{
  "name": "FlowDesk Development",
  "description": "Product development workspace"
}
```

The authenticated user becomes the initial Owner.

### 4.2 Organization Response

```json
{
  "id": "ORG_UUID",
  "name": "FlowDesk Development",
  "slug": "flowdesk-development",
  "description": "Product development workspace",
  "role": "OWNER",
  "createdAt": "2026-11-28T10:00:00.000Z"
}
```

The `role` field represents the current user's membership role.

### 4.3 List Organizations

`GET /organizations`

Returns only organizations in which the authenticated user has a valid membership.

---

## 5. Memberships

| Method | Endpoint | Description |
|---|---|---|
| GET | `/organizations/:organizationId/members` | List members |
| PATCH | `/organizations/:organizationId/members/:userId` | Update member role |
| DELETE | `/organizations/:organizationId/members/:userId` | Remove member |
| POST | `/organizations/:organizationId/members/leave` | Leave organization |

### 5.1 Member Response

```json
{
  "id": "MEMBERSHIP_UUID",
  "user": {
    "id": "USER_UUID",
    "firstName": "Nesrin",
    "lastName": "Jebali",
    "email": "user@example.com"
  },
  "role": "MEMBER",
  "joinedAt": "2026-11-28T10:00:00.000Z"
}
```

### 5.2 Update Role

`PATCH /organizations/:organizationId/members/:userId`

```json
{
  "role": "ADMIN"
}
```

Only authorized users can update roles.

Owner-only restrictions and the rule that an organization must retain at least one Owner must be enforced.

---

## 6. Invitations

| Method | Endpoint | Description |
|---|---|---|
| POST | `/organizations/:organizationId/invitations` | Create invitation |
| GET | `/organizations/:organizationId/invitations` | List invitations |
| DELETE | `/organizations/:organizationId/invitations/:invitationId` | Revoke invitation |
| GET | `/invitations/:token` | Validate invitation |
| POST | `/invitations/:token/accept` | Accept invitation |

### 6.1 Create Invitation

`POST /organizations/:organizationId/invitations`

```json
{
  "email": "member@example.com",
  "role": "MEMBER"
}
```

### 6.2 Accept Invitation

`POST /invitations/:token/accept`

Requires authentication.

Example response:

```json
{
  "message": "Invitation accepted successfully.",
  "organizationId": "ORG_UUID",
  "role": "MEMBER"
}
```

The authenticated account email must match the invitation email.

Invitation acceptance must be transactional.

---

## 7. Projects

| Method | Endpoint | Description |
|---|---|---|
| POST | `/organizations/:organizationId/projects` | Create project |
| GET | `/organizations/:organizationId/projects` | List projects |
| GET | `/organizations/:organizationId/projects/:projectId` | Get project |
| PATCH | `/organizations/:organizationId/projects/:projectId` | Update project |
| DELETE | `/organizations/:organizationId/projects/:projectId` | Delete project |
| POST | `/organizations/:organizationId/projects/:projectId/archive` | Archive project |
| POST | `/organizations/:organizationId/projects/:projectId/restore` | Restore project |

### 7.1 Create Project

```json
{
  "name": "Website Development",
  "description": "Corporate website project",
  "status": "PLANNING",
  "startDate": "2026-12-01T00:00:00.000Z",
  "dueDate": "2027-01-15T00:00:00.000Z"
}
```

The organization ID comes from the route, but the backend must verify membership and authorization.

### 7.2 Project Response

```json
{
  "id": "PROJECT_UUID",
  "organizationId": "ORG_UUID",
  "name": "Website Development",
  "description": "Corporate website project",
  "status": "PLANNING",
  "startDate": "2026-12-01T00:00:00.000Z",
  "dueDate": "2027-01-15T00:00:00.000Z",
  "createdAt": "2026-11-28T10:00:00.000Z"
}
```

---

## 8. Project Members

| Method | Endpoint | Description |
|---|---|---|
| GET | `/organizations/:organizationId/projects/:projectId/members` | List project members |
| POST | `/organizations/:organizationId/projects/:projectId/members` | Add project member |
| DELETE | `/organizations/:organizationId/projects/:projectId/members/:userId` | Remove project member |

### 8.1 Add Project Member

```json
{
  "userId": "USER_UUID"
}
```

The user must already belong to the specified organization.

Only authorized users can manage project membership.

---

## 9. Tasks

| Method | Endpoint | Description |
|---|---|---|
| POST | `/organizations/:organizationId/projects/:projectId/tasks` | Create task |
| GET | `/organizations/:organizationId/projects/:projectId/tasks` | List project tasks |
| GET | `/organizations/:organizationId/tasks/:taskId` | Get task |
| PATCH | `/organizations/:organizationId/tasks/:taskId` | Update task |
| DELETE | `/organizations/:organizationId/tasks/:taskId` | Delete task |
| PATCH | `/organizations/:organizationId/tasks/:taskId/status` | Change task status |
| PATCH | `/organizations/:organizationId/tasks/:taskId/assignee` | Assign task |

### 9.1 Create Task

```json
{
  "title": "Implement authentication",
  "description": "Build login and registration",
  "priority": "HIGH",
  "status": "TODO",
  "assigneeId": "USER_UUID",
  "dueDate": "2026-12-15T00:00:00.000Z"
}
```

### 9.2 Task Response

```json
{
  "id": "TASK_UUID",
  "projectId": "PROJECT_UUID",
  "title": "Implement authentication",
  "description": "Build login and registration",
  "status": "TODO",
  "priority": "HIGH",
  "assignee": {
    "id": "USER_UUID",
    "firstName": "Nesrin",
    "lastName": "Jebali"
  },
  "dueDate": "2026-12-15T00:00:00.000Z",
  "createdAt": "2026-11-28T10:00:00.000Z"
}
```

### 9.3 Change Task Status

`PATCH /organizations/:organizationId/tasks/:taskId/status`

```json
{
  "status": "IN_PROGRESS"
}
```

### 9.4 Task Assignment

`PATCH /organizations/:organizationId/tasks/:taskId/assignee`

```json
{
  "assigneeId": "USER_UUID"
}
```

To unassign:

```json
{
  "assigneeId": null
}
```

The backend must verify that the assignee is eligible for the project.

---

## 10. Task Comments

| Method | Endpoint | Description |
|---|---|---|
| GET | `/organizations/:organizationId/tasks/:taskId/comments` | List comments |
| POST | `/organizations/:organizationId/tasks/:taskId/comments` | Create comment |
| PATCH | `/organizations/:organizationId/comments/:commentId` | Update comment |
| DELETE | `/organizations/:organizationId/comments/:commentId` | Delete comment |

### 10.1 Create Comment

```json
{
  "content": "The authentication flow is ready for review."
}
```

The author is derived from the authenticated user, never from a client-supplied author ID.

---

## 11. Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | `/organizations/:organizationId/dashboard` | Workspace overview |
| GET | `/organizations/:organizationId/dashboard/activity` | Recent activity |

Example response:

```json
{
  "statistics": {
    "totalProjects": 8,
    "activeProjects": 5,
    "totalTasks": 42,
    "completedTasks": 20,
    "pendingTasks": 22,
    "overdueTasks": 3
  },
  "upcomingDeadlines": [],
  "recentProjects": []
}
```

Statistics must respect the authenticated user's authorization scope.

---

## 12. Notifications

| Method | Endpoint | Description |
|---|---|---|
| GET | `/notifications` | List current user's notifications |
| GET | `/notifications/unread-count` | Get unread count |
| PATCH | `/notifications/:notificationId/read` | Mark notification as read |
| PATCH | `/notifications/read-all` | Mark all as read |
| DELETE | `/notifications/:notificationId` | Delete notification |

Users may only manage their own notifications.

---

## 13. Pagination and Filtering

Collection endpoints should support consistent pagination.

Example:

`GET /organizations/:organizationId/projects?page=1&limit=10&status=ACTIVE`

Standard query parameters:

| Parameter | Description |
|---|---|
| page | Page number, starting at 1 |
| limit | Page size |
| search | Search term |
| sortBy | Supported sorting field |
| sortOrder | asc or desc |
| status | Resource status |
| priority | Task priority |
| assigneeId | Filter by assignee |

The backend must validate pagination limits and allowed filter values.

### Standard Paginated Response

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

---

## 14. Standard Error Response

Errors must follow a consistent structure.

Example:

```json
{
  "statusCode": 400,
  "code": "VALIDATION_ERROR",
  "message": "Request validation failed.",
  "details": [
    {
      "field": "email",
      "message": "A valid email address is required."
    }
  ],
  "timestamp": "2026-11-28T10:00:00.000Z",
  "path": "/api/v1/auth/register"
}
```

### Standard Error Codes

| HTTP Status | Code | Meaning |
|---|---|---|
| 400 | VALIDATION_ERROR | Invalid request |
| 401 | UNAUTHORIZED | Authentication required |
| 403 | FORBIDDEN | Permission denied |
| 404 | RESOURCE_NOT_FOUND | Resource not found |
| 409 | RESOURCE_CONFLICT | Duplicate or conflicting operation |
| 422 | BUSINESS_RULE_VIOLATION | Business constraint failed |
| 429 | RATE_LIMIT_EXCEEDED | Too many requests |
| 500 | INTERNAL_SERVER_ERROR | Unexpected failure |

Error responses must never reveal stack traces, passwords, tokens, or sensitive database information.

---

## 15. Authorization Requirements

| Resource | Owner | Admin | Member |
|---|---|---|---|
| Organization settings | Manage | Manage | Read permitted details |
| Organization members | Manage | Manage | View permitted details |
| Organization invitations | Manage | Manage | No |
| Projects | Manage | Manage | Access assigned projects |
| Project membership | Manage | Manage | No |
| Tasks | Manage | Manage | Operate within authorized projects |
| Comments | Manage | Manage | Create and manage own comments |
| Ownership transfer | Yes | No | No |
| Organization deletion | Yes | No | No |

Additional restrictions:

- Project access is independently validated.
- A Member cannot gain project access by guessing a project UUID.
- Task assignment must respect project membership.
- Organization roles are scoped to their organization.
- Ownership transfer must be a dedicated Owner-only operation.
- Every resource operation must verify tenant scope.

---

## 16. API Security

- Validate JWT access tokens.
- Enforce authorization on protected endpoints.
- Validate request DTOs.
- Apply rate limits to sensitive endpoints.
- Secure refresh token cookies.
- Protect cookie-authenticated endpoints against CSRF where applicable.
- Configure CORS for trusted origins.
- Avoid exposing internal errors.
- Validate file uploads before introducing attachment support.
- Log security events without logging secrets.
- Test cross-tenant access attempts.

---

## 17. API Contract Completion Criteria

The API specification is ready for implementation when:

- MVP endpoints are identified.
- HTTP methods and resource paths are defined.
- Request DTOs are specified.
- Response structures are specified.
- Authentication behavior is documented.
- Authorization rules are documented.
- Pagination conventions are defined.
- Error structures are consistent.
- Tenant isolation requirements are clear.
- Frontend and backend agree on shared contracts.

---

**End of Document**

*FlowDesk — Organize work. Empower teams. Deliver results.*