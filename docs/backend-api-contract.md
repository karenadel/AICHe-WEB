# AIChE Frontend → Backend Integration Contract

**Audience:** Backend team  
**Status:** Requested / proposed additions and clarifications  
**Base URL:** `https://aiche-8ajx.vercel.app`  
**Frontend repo:** `/frontend` (React/Vite, independent of backend repo)

This document lists the backend endpoints and contract clarifications still missing after the frontend integration. Existing documented endpoints remain unchanged unless marked **extend**. Every item includes the response fields the frontend needs.

---

## 0. Cross-cutting conventions

1. **IDs are integers** (`user_id`, `committee_id`, `session_id`, `event_id`, `course_id`, `workshop_id`, etc.). The frontend already preserves numeric backend IDs alongside its local workspace IDs.
2. **Authentication:** OAuth2 password bearer (`POST /api/auth/login`, form-urlencoded). Protected routes require `Authorization: Bearer <access_token>`.
3. **Errors:** keep FastAPI `{ "detail": "Human readable message" }` for 4xx. Use:
   - `401` invalid/expired token
   - `403` authenticated but not allowed
   - `404` missing resource
   - `409` conflict/duplicate
   - `422` validation error
4. **Dates:** ISO-8601 UTC strings (`2026-12-24T20:14:37.980104Z`). Frontend formats for display.
5. **Pagination convention:** query `skip` (default `0`) and `limit` (default `50`, max `200`); list endpoints return either a bare array (existing style) or `{ "items": [...], "total": number }` — document which one per endpoint.
6. **Permission keys:** `/api/auth/me` returns `permissions` as `Record<string, boolean>`. Publish the complete key list and role defaults. Keys currently used by the frontend include:
   `view_courses`, `add_course`, `edit_course`, `delete_course`, `add_course_part`, `view_workshops`, `add_workshop`, `edit_workshop`, `delete_workshop`, `view_events`, `add_event`, `view_site_visits`, `add_site_visit`, `view_sessions`, `add_session`, `edit_session`, `delete_session`, `add_task`, `view_points`, `view_attendance`, `edit_attendance`, `view_member_progress`, `view_feedback`, `view_users`, `view_access_control`, `view_database`, `view_certificates`.
7. **CORS:** allow the deployed frontend origin(s) for all methods with `Authorization` and `Content-Type` headers.

### 0.1 Documented-shape requests for existing endpoints

These endpoints exist but OpenAPI declares an empty `{}` schema or lacks enums. Please publish explicit response/request schemas:

| Endpoint | Requested schema clarification |
|---|---|
| `GET /api/dashboard/stats` | Verified live keys: `{ "students": int, "members": int, "courses": int, "workshops": int, "events": int, "site_visits": int }`. Add this as a named `DashboardStatsOut` schema. |
| `GET /api/dashboard/recent-activity` | Verified live array: `[{ "id": string, "type": string, "message": string, "created_at": datetime }]`. Add as `ActivityOut[]`. |
| `POST /api/events/{event_id}/register` | Define response body/status (currently OpenAPI `200 {}`). |
| `POST /api/events/{event_id}/attendance` | `AttendanceCreate { user_id: int, status: string }`: publish allowed `status` values. Frontend currently sends `attended`, `excused`, `unexcused`. |
| `POST /api/sessions/{session_id}/scoring` | Publish response body and exact enum values for `attendance_status`, `task_status`, `engagement_status`. Frontend currently sends: attendance `on-time`, `late-15`, `late-over-15`, `absent-excused`, `absent-unexcused`; task `on-time`, `late`, `not-submitted`; engagement `active`, `not-engaged`. |
| `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Confirm success response body (frontend treats any 2xx as success). |
| `POST /api/courses/{id}/parts/{part_id}/complete` | Define response (points/certificate/progress data) or document empty success. |
| `POST /api/feedback/{id}/report`, `DELETE /api/feedback/{id}` | Define response body. |
| `POST /api/access-permissions/` | Define whether `committee_id` must already exist and what happens otherwise. |
| `GET /` | No frontend integration needed; health check only. |

---

## 1. P0 — Identity & directory (blocks almost every admin feature)

### 1.1 List committees
`GET /api/committees` — **public or any authenticated user**

Why: frontend uses committee names locally but backend endpoints require numeric `committee_id` (access permissions, sessions, database). No mapping endpoint exists today.

```json
[
  { "id": 1, "name": "Marketing", "slug": "marketing" },
  { "id": 2, "name": "OC", "slug": "oc" }
]
```

Required fields: `id` (int), `name` (string). Optional: `slug`, `description`, `is_active`.

### 1.2 List users / members
`GET /api/users` — authenticated; scoped by caller role

Query: `role`, `committee_id`, `search` (name/username/email), `skip`, `limit`

```json
{
  "items": [
    {
      "id": 17,
      "full_name": "Sara Ali",
      "username": "sara",
      "email": "sara@example.com",
      "role": "member",
      "committee_id": 1,
      "committee": "Marketing",
      "permissions": { "view_courses": true },
      "created_at": "2026-12-24T20:14:37.980104Z"
    }
  ],
  "total": 1
}
```

- Use existing `UserOut` shape so `/api/auth/me` and this endpoint stay consistent.
- `POST /api/sessions/{id}/scoring`, `POST /api/events/{id}/attendance`, report upload, and member management all need these integer IDs.
- Student/member callers may receive a reduced directory (or `self` only); document the rule.

### 1.3 Get single user
`GET /api/users/{user_id}` — authenticated

Returns `UserOut`. Used for profiles and refreshing committee/role changes.

### 1.4 Optional auth lifecycle clarifications
- `POST /api/auth/logout` — optional; if added, invalidate/blacklist the bearer token and return `204`.
- `POST /api/auth/refresh` — optional; if added, return `{ "access_token": string, "token_type": "bearer" }`. Frontend currently handles expiration by clearing the token on `401`.
- Document token lifetime (expiry) and whether `/api/auth/me` returns refreshed permissions after role changes.

---

## 2. P0 — File uploads (needed by reports, materials, course content)

`POST /api/uploads` — authenticated  
Content-Type: `multipart/form-data`

| Field | Type | Required | Notes |
|---|---|---|---|
| `file` | binary | yes | PDF, DOCX, PPTX, images, video |
| `purpose` | string | yes | `monthly_report`, `session_material`, `course_content`, `event_material` |

Response `201`:

```json
{ "file_url": "https://cdn.example.com/uploads/abc123.pdf", "file_name": "report.pdf", "size": 123456 }
```

Why: `POST /api/reports/members/{member_id}/monthly-report` requires `file_url`, but no endpoint produces one. Frontend currently falls back to local report drafts and manual URL input.

---

## 3. P1 — Sessions, tasks, scoring

### 3.1 Session update & delete
- `PUT /api/sessions/{session_id}` — committee admin/leadership; body same as `SessionCreate` plus optional fields below.
- `PATCH /api/sessions/{session_id}` — optional partial update.
- `DELETE /api/sessions/{session_id}` — `204`; require `delete_session` permission or leadership/owning committee.

Frontend currently stores edits to backend sessions in a local overlay because these endpoints are missing.

### 3.2 Extend `SessionCreate` / `SessionOut` / `SessionDetailOut`
Add documented optional fields:

```json
{
  "time_label": "10:00 AM",
  "material_url": "https://...",
  "material_file_name": "slides.pdf",
  "target_committee_ids": [1, 3],
  "owner_committee_id": 1,
  "visibility": "specific",
  "status": "scheduled"
}
```

- Define exact enums:
  - `visibility`: `public` | `specific` (or document if backend uses another value for committee-targeted sessions).
  - `status`: `scheduled` | `in_progress` | `completed` | `cancelled` (frontend maps these to Upcoming / In Progress / Completed / Cancelled).
- When `visibility = "specific"`, return `target_committee_ids` so the frontend can filter and display targets.
- `SessionDetailOut` should also return `created_by_name` and `committee_name` if available.

### 3.3 Tasks API (frontend task management is currently local-only)
Add:

| Method | Path | Auth | Body / Response |
|---|---|---|---|
| `GET` | `/api/tasks?committee_id=&session_id=&skip=&limit=` | Bearer | `{ items: TaskOut[], total }` |
| `POST` | `/api/tasks` | Bearer, add permission | `TaskCreate` → `201 TaskOut` |
| `GET` | `/api/tasks/{task_id}` | Bearer | `TaskOut` |
| `PUT` | `/api/tasks/{task_id}` | Bearer, owning committee/leadership | `TaskCreate` → `TaskOut` |
| `DELETE` | `/api/tasks/{task_id}` | Bearer | `204` |
| `POST` | `/api/tasks/{task_id}/scoring` | Bearer, QC/leadership | `{ user_id: int, status: string }` → `200` |
| `GET` | `/api/tasks/{task_id}/scoring` | Bearer | `[{ user_id, status, recorded_by, updated_at }]` |

`TaskOut`:

```json
{
  "id": 12,
  "committee_id": 1,
  "session_id": 4,
  "title": "Create campaign brief",
  "description": "...",
  "date": "2026-10-17T00:00:00Z",
  "deadline": "2026-10-24T00:00:00Z",
  "material_url": "https://...",
  "material_file_name": "brief.pdf",
  "visibility": "specific",
  "target_committee_ids": [1],
  "owner_committee_id": 1,
  "status": "open",
  "created_by": 9,
  "created_at": "2026-10-10T10:00:00Z",
  "updated_at": "2026-10-10T10:00:00Z"
}
```

- `status` enum: `open` | `completed` | `cancelled`.
- Task scoring `status` enum: `on-time` | `late` | `not-submitted` (or confirm backend enum).

### 3.4 Session scoring clarifications
- Existing `POST /api/sessions/{session_id}/scoring` should return updated scoring summary or the saved row, not untyped `{}`.
- Add `GET /api/sessions/{session_id}/scoring` returning full rows (`ScoringOut[]`) with `user_id`, `attendance_status`, `task_status`, `engagement_status`, `bonus_points`, `recorded_by`, `updated_at`.
- Include `full_name` / `username` on `ScoringOut` (or rely on `/api/users`) so the UI can display names instead of numeric IDs.
- Re-scoring should remain idempotent (no duplicate point entries).

---

## 4. P1 — Events

### 4.1 Update / delete event
- `PUT /api/events/{event_id}` — body same as `EventCreate` → `EventOut`
- `PATCH /api/events/{event_id}` — optional partial
- `DELETE /api/events/{event_id}` — `204`

### 4.2 Registrations & attendance lists
- `GET /api/events/registrations/me` — current user’s registered events: `EventOut[]` (or `[{ event_id, status, registered_at }]`).
- `GET /api/events/{event_id}/registrations` — admin/committee view: `[{ user_id, full_name, username, registered_at, status }]`.
- `DELETE /api/events/{event_id}/register` — current user cancel registration → `204` or `{ "cancelled": true }`.
- `GET /api/events/{event_id}/attendance` — admin view: `[{ user_id, full_name, username, status, recorded_by, updated_at }]`.

### 4.3 Event attendance enum
Document exact `status` values for `POST /api/events/{event_id}/attendance`. Requested values matching the frontend scoring rules: `attended`, `excused`, `unexcused`.

### 4.4 Event fields (optional but useful)
Consider adding `image_url`, `capacity`, `registration_count`, and `is_registered` (for the current user) to `EventOut`, and documenting allowed `type` values (`Event`, `Site Visit`, etc.).

---

## 5. P1 — Courses & workshops

### 5.1 Course enrollment / progress
| Method | Path | Body / Response |
|---|---|---|
| `GET` | `/api/courses/enrolled` | `CourseOut[]` for current user |
| `POST` | `/api/courses/{course_id}/enroll` | `201 { course_id, enrolled_at, status }` |
| `DELETE` | `/api/courses/{course_id}/enroll` | `204` |
| `GET` | `/api/courses/{course_id}/progress` | `{ course_id, enrolled: bool, completed_parts: int, total_parts: int, percent: int, parts: [{ part_id, completed, completed_at }], certificate_available: bool }` |

Frontend currently stores course enrollment locally (`aiche.enrollments.v1`) because no endpoint exists.

### 5.2 Course certificate settings
Extend `CourseCreate` / `CourseOut` with `certificate_enabled: boolean` (default `true` or documented default) and optional `status` (`draft` | `published`) if drafts are required.

### 5.3 Workshop session update
- `PUT /api/workshops/{workshop_id}/sessions/{session_id}` — body same as `WorkshopSessionCreate` → `WorkshopSessionOut`
- `PATCH` optional.

Frontend currently stores workshop session edits in local overlay (`aiche.local.workshopSessionEdits.v1`).

### 5.4 Workshop enrollment / certificate metadata
Mirror courses:
- `GET /api/workshops/enrolled`
- `POST /api/workshops/{workshop_id}/enroll`
- `DELETE /api/workshops/{workshop_id}/enroll`
- `GET /api/workshops/{workshop_id}/progress`
- Extend `WorkshopOut` with `certificate_enabled`.

---

## 6. P1 — Points, reports, dashboard roles

### 6.1 Points access & scope
- Allow a user to read their own `GET /api/points/{user_id}/total` and `/history` (currently a student token returns `403`).
- Allow QC / committee admins / leadership to read members in their scope.
- Add optional scoped breakdown:
  - `GET /api/points/{user_id}/breakdown?committee_id=` → `{ user_id, total_points, scopes: [{ committee_id, committee_name, membership_id, status, joined_at, ended_at, total_points }] }`
  - or document that totals are chapter-wide only.
- Document which roles can access each points endpoint.

### 6.2 Monthly reports
- Existing `GET/POST /api/reports/members/{member_id}` remain.
- Add `DELETE /api/reports/members/{member_id}/monthly-report/{report_id}` (optional).
- Allow member to read own reports (students currently receive `403`; member behavior unverified).
- Return `member_name` / `uploaded_by_name` in `MonthlyReportOut` (optional, useful for lists).
- Provide `/api/uploads` (Section 2) so `file_url` can be generated from a file picker.

### 6.3 Role dashboards for student/member home pages
Frontend student/member home pages still use static services. Requested endpoints:

`GET /api/dashboard/student`:
```json
{
  "enrolled_courses": [{ "course_id": 1, "title": "...", "progress_percent": 70, "status": "in_progress" }],
  "upcoming_events": [{ "id": 3, "title": "...", "date": "2026-12-24T10:00:00Z", "location": "..." }],
  "upcoming_workshops": [{ "id": 2, "title": "...", "next_session": "2026-12-24T10:00:00Z" }],
  "certificates_count": 2,
  "points_total": 12
}
```

`GET /api/dashboard/member`:
```json
{
  "sessions": [{ "id": 4, "title": "...", "date": "2026-12-24T10:00:00Z", "status": "scheduled" }],
  "tasks": [{ "id": 12, "title": "...", "deadline": "2026-12-24T00:00:00Z", "status": "open" }],
  "events": [{ "id": 3, "title": "...", "date": "2026-12-24T10:00:00Z" }],
  "points_total": 12
}
```
These shapes are proposals; adjust field names only if documented in OpenAPI and return the same information.

---

## 7. P1 — Certificates

### 7.1 Extend `CertificateOut`
Frontend can only show type/source ID/date/PDF today. Requested additions:

```json
{
  "id": 7,
  "user_id": 17,
  "recipient_name": "Sara Ali",
  "recipient_username": "sara",
  "type": "course",
  "source_id": 5,
  "source_title": "Process Design",
  "title": "Process Design Certificate",
  "pdf_url": "https://...",
  "issued_at": "2026-12-24T20:14:37Z"
}
```

### 7.2 Access rules
- `GET /api/certificates/` — current user’s certificates (already exists).
- `GET /api/certificates/{certificate_id}` — owner or admin; document `403` behavior for other users.
- `POST /api/certificates/generate` — document response/errors when activity is incomplete (`400`/`409` with detail).
- `POST /api/certificates/manual` — document which roles may call it (committee heads/admins).
- Add `GET /api/certificates/{certificate_id}/download` only if `pdf_url` is not directly accessible; otherwise keep `pdf_url`.

---

## 8. P1 — Feedback clarifications

Existing endpoints are now mapped in the frontend. Please clarify/extend:
- `FeedbackOut` additions: `author_name`, `author_username`, `target_title`.
- Document allowed `target_type` values. Frontend currently offers `course`, `workshop`, `event`, `site_visit`, `session`.
- Document exact permissions:
  - who may flag (`POST /api/feedback/{id}/report`) — docs say “OC or any admin”;
  - who may delete (`DELETE /api/feedback/{id}`) — docs say President/VP; secretary behavior unverified;
  - whether a user may flag their own feedback.
- Document that `DELETE /api/feedback/{id}` also deletes the author account and any cascade effects.
- Optional: `GET /api/feedback/my` for the current user’s submitted feedback.

---

## 9. P1 — Access permissions enhancements

Existing `GET/POST /api/access-permissions/` are now mapped.

- Extend `AccessPermissionOut` with `committee_name` (and `granted_by_name` if available) so lists are readable.
- Add:
  - `PUT /api/access-permissions/{permission_id}` — update `section_name`, `committee_id`, `can_edit`.
  - `DELETE /api/access-permissions/{permission_id}` — `204`.
  - `GET /api/access-permissions/me` — effective grants for the current committee (optional if `/api/auth/me.permissions` is complete and authoritative).
- Document the canonical `section_name` values. Frontend currently uses local names such as committee/database names; backend likely expects keys like `courses`, `workshops`, etc. Publish the exact enum/list.

---

## 10. P2 — Full Database Workspace API

Current backend supports only flat JSON rows per committee:
`GET/POST/PUT/DELETE /api/committees/{committee_id}/database...` (now mapped behind a separate backend panel in the database workspace).

The existing local workspace also supports tables, columns, sharing, audit logs, system views, reported accounts, and membership history. To migrate it without losing functionality, add:

### 10.1 Tables
- `GET /api/committees/{committee_id}/tables` → `TableOut[]` (or `{ items, total }`)
- `POST /api/committees/{committee_id}/tables` → `201 TableOut`
- `GET /api/tables/{table_id}` → `TableOut`
- `PUT /api/tables/{table_id}` → `TableOut`
- `DELETE /api/tables/{table_id}` → `204`

`TableOut`:
```json
{
  "id": 10,
  "committee_id": 2,
  "name": "Vendors",
  "description": "Supplier contacts",
  "created_by": 9,
  "created_at": "...",
  "updated_at": "...",
  "columns": [{ "id": 21, "name": "Place", "type": "text", "required": false, "order_index": 0 }],
  "row_count": 4
}
```

### 10.2 Columns
- `GET /api/tables/{table_id}/columns` → `ColumnOut[]`
- `POST /api/tables/{table_id}/columns` → `201 ColumnOut`
- `PUT /api/tables/{table_id}/columns/{column_id}` → `ColumnOut`
- `DELETE /api/tables/{table_id}/columns/{column_id}` → `204`

`ColumnOut`: `{ id, table_id, name, type, options: string[]|null, required: boolean, order_index: int }`. Document supported `type` values (e.g. `text`, `number`, `date`, `select`, `checkbox`, `url`).

### 10.3 Rows
- `GET /api/tables/{table_id}/rows?skip=&limit=` → `{ items: RowOut[], total }`
- `POST /api/tables/{table_id}/rows` body `{ "cells": { "<column_id>": value } }` → `201 RowOut`
- `PUT /api/tables/{table_id}/rows/{row_id}` body `{ "cells": {...} }` → `RowOut`
- `DELETE /api/tables/{table_id}/rows/{row_id}` → `204`

`RowOut`: `{ id, table_id, cells: { "<column_id>": value }, created_by, updated_by, created_at, updated_at }`.

### 10.4 Sharing & permissions
- `GET /api/tables/{table_id}/shares` → `[{ committee_id, committee_name, can_edit, granted_by, updated_at }]`
- `PUT /api/tables/{table_id}/shares` body `{ "grants": [{ "committee_id": 3, "can_edit": true }] }` → updated list

Access rules: owning committee or explicit grant can edit; readers can view when shared/public per existing workspace behavior.

### 10.5 Audit history
- `GET /api/committees/{committee_id}/audit?table_id=&row_id=&skip=&limit=` → `{ items: AuditEntryOut[], total }`
- `AuditEntryOut`: `{ id, table_id, row_id, actor_id, actor_name, action: "create"|"update"|"delete"|"share", at, before: object|null, after: object|null }`

### 10.6 Memberships
Frontend tracks committee membership periods per member locally (`memberships`, `membershipActivity`).

- `GET /api/users/{user_id}/memberships` → `MembershipOut[]`
- `POST /api/users/{user_id}/memberships` → `201 MembershipOut`
- `PUT /api/memberships/{membership_id}` → `MembershipOut`
- `DELETE /api/memberships/{membership_id}` → `204`
- `GET /api/committees/{committee_id}/memberships` (optional list view)

`MembershipOut`:
```json
{
  "id": 30,
  "user_id": 17,
  "committee_id": 2,
  "committee_name": "Web Development",
  "position": "Member",
  "joined_at": "2025-01-01",
  "status": "active",
  "ended_at": null
}
```
`status` enum: `active` | `ended`.

### 10.7 Reported accounts / system views (P2)
- `GET /api/reported-accounts?status=pending|resolved` — leadership only
- `POST /api/users/{user_id}/report` body `{ reason }` → report record
- `POST /api/reported-accounts/{report_id}/resolve` body `{ action: "dismiss"|"delete_user", note? }` → updated record

Document interaction with `DELETE /api/feedback/{id}` (which deletes the author account per current docs).

### 10.8 Backward compatibility for flat rows
Keep existing `/api/committees/{id}/database` endpoints. If a table has a single default sheet, consider mapping `row_data` to the default table’s `cells`, or expose `table_id` in `CommitteeDatabaseOut` so clients can migrate later.

---

## 11. Priority checklist for backend team

| Priority | Deliverable | Unlocks |
|---|---|---|
| P0 | `GET /api/committees`, `GET /api/users`, `GET /api/users/{id}` | Access UI by committee, scoring by member, reports by member, admin lists |
| P0 | `POST /api/uploads` | Real monthly report upload, session/course materials |
| P0 | Document enums/schemas for existing untyped endpoints | Safe event attendance, scoring, dashboard clients |
| P1 | Session update/delete + extended fields | Remove “Local edit” overlays for sessions |
| P1 | Tasks API + scoring | Replace local task management |
| P1 | Event update/delete, registrations/attendance lists | Complete event lifecycle |
| P1 | Course/workshop enrollment + progress + certificate flags | Replace local enrollment and certificate settings |
| P1 | Workshop session update | Remove local session-edit overlay |
| P1 | Self points access + scoped breakdown | Points page without 403 for members |
| P1 | Student/member dashboard endpoints | Replace static student/member home data |
| P1 | Feedback/access/certificate response extensions | Richer lists and moderation without extra lookups |
| P2 | Tables/columns/rows/shares/audit/memberships/reported accounts | Full database workspace migration |

## 12. Frontend compatibility commitment

- Until these endpoints ship, the frontend keeps working with documented existing endpoints and local-only data in separate storage keys.
- No existing localStorage keys are cleared or overwritten by backend integration.
- When new endpoints are delivered, the frontend will update the matching service adapters and UI states; contract field names should remain additive/backward compatible.
- Any deviation from proposed field names/enums should be documented in `/openapi.json` with explicit schemas before frontend integration.
