# Database Workspace Architecture

## Overview

The Database Workspace (`frontend/src/pages/database/DatabaseWorkspacePage.jsx`, `frontend/src/services/databaseService.js`, `frontend/src/services/databasePermissions.js`, `frontend/src/services/databaseTableData.js`) provides committee-owned custom tables, cross-committee table sharing (`Shared With Me`), and read-only system views projected from the chapter store (`aiche.chapterStore.v1`).

## Table Ownership & Storage Schema

Workspace state is persisted in browser `localStorage` under `aiche.databaseWorkspace.v2` (schema `version: 2`):

- **`tables[]`**:
  - `id`: Stable table ID.
  - `committeeId`: Canonical stable committee ID from `COMMITTEES` (`web-development`, `qc`, `oc`, `marketing`, `pr`, `technical`, `general`).
  - `committee`: Committee display name kept in sync with `committeeId`.
  - `name`, `description`, `type: 'custom'`, `createdAt`, `updatedAt`.
  - `columns[]`: `{ id, label, type, options }` supporting `Text`, `Number`, `Date`, `Checkbox`, `Single Select`, and `URL`.
  - `rows[]`: `{ id, values }` keyed by `column.id`.
  - `shares[]`: Independent per-table grant records:
    `{ id, recipientType: 'committee' | 'user', recipientId, recipientName, permissions: { view, add, edit, delete, export }, status: 'active' | 'revoked', grantedBy, grantedByName, grantedAt, updatedBy, updatedAt, revokedBy, revokedAt }`.
- **`activity[]`** (capped at 500 entries):
  `{ id, action, tableId, recordId, columnId?, actorId?, metadata?, timestamp }`.
  Tracks table creation/updates/deletion, column additions/updates/deletion/reordering, record creation/updates/deletion, sharing grants, permission updates, access revocation, CSV exports, and Reported Accounts deletion confirmations. Every mutation attaches `metadata.committeeId` so committee activity history survives table deletion without fabricating attribution for unlinked legacy entries.
- **`recent[]`**: Recent table references (`"<committee>:<tableId>"` or `"shared:<tableId>"`), filtered by current user permissions when loaded and displayed.
- **`reportedAccountConfirmations`** (optional object keyed by `reportId`): Stores authorized central leadership confirmation records (`{ reportId, accountId, username, confirmedBy, confirmedByName, confirmedByRole, confirmedAt, status }`) so confirmation metadata and audit history persist across sessions without auto-deleting reported accounts.

## Migration & Recovery Safety

- **Legacy `v1` import (`aiche.databases.v1`)**: When `aiche.databaseWorkspace.v2` does not exist yet, legacy `v1` tables are converted with `committeeId`, `committee`, and `shares: []`, while backing up the raw legacy payload under `aiche.databaseWorkspace.legacyBackup.v1` before persisting `v2`. If the legacy payload is malformed JSON or backup creation fails, `aiche.databases.v1` and `aiche.databaseWorkspace.v2` remain untouched (malformed legacy data is backed up under `aiche.databaseWorkspace.legacyRecovery.v1`).
- **Corrupted `v2` recovery**: When `aiche.databaseWorkspace.v2` contains malformed JSON or invalid schema data, `createDatabaseRepository.load()` preserves `aiche.databaseWorkspace.v2` untouched, writes a recovery copy to `aiche.databaseWorkspace.recovery.v1` (`backupChapterRaw`), and surfaces an error rather than resetting or overwriting stored data. If recovery backup creation fails, no destructive overwrite occurs.
- **Ownership & sharing schema migration (`v2`)**: Existing `v2` tables missing `committeeId` or `shares` are migrated idempotently on load after backing up the raw `v2` payload under `aiche.databaseWorkspace.v2.beforeOwnershipMigration.v1`. If the backup write fails, migration aborts without overwriting existing data.
- **Column type conversion (`Checkbox` → `Text`) & validation**: Converting a `Checkbox` column to `Text` converts boolean `true`/`false` values to readable `'Yes'`/`'No'` consistently in both grid display and record edit forms. Direct service validation rejects non-string primitives, arrays, and objects in `Text` columns.
- **Validation & optimistic concurrency**: Every load and save runs `validateWorkspace` and checks the `lastRaw` snapshot so concurrent edits in another view/tab fail with `"The workspace changed. Reload before saving."` instead of silently overwriting data. Storage quota or write failures leave existing storage and UI state untouched.

## Table Sharing & Shared With Me

- Sharing is scoped strictly to individual tables (`table.shares`).
- Eligible recipients are standard committees (excluding `General Committee` and the owning committee itself) and standard database users (`member`, `committee_admin`). Central leadership roles (`president`, `vp`, `secretary`) already hold cross-chapter workspace access and are excluded from user share targets. General Committee tables cannot be shared via ordinary table sharing.
- Duplicate active grants for the same `(recipientType, recipientId)` are rejected (`DUPLICATE_GRANT`).
- Revoking a grant transitions `status` to `'revoked'`, immediately terminating access while keeping grant history visible to owners/admins in the Share dialog.
- **Shared With Me** (`listSharedWithMe`) surfaces only tables accessible through active grants (or eligible active committee memberships from `getMemberships`), displaying table name, owner committee, description, granted permissions, relevant committee/user context, and `Active` status.
- Ending a member's committee membership in `chapterStore` immediately revokes committee-based shared access for that committee.

## Role Permission Matrix & Service-Layer Enforcement

All five data permissions are independent booleans with zero implicit inference:

- `view`: Read records in the table (`readTable`, UI grid visibility).
- `add`: Add new records (`addTableRow`).
- `edit`: Edit existing records (`updateTableRow`).
- `delete`: Delete existing records (`deleteTableRow`).
- `export`: Export table rows to CSV (`exportTableData`).

Structure editing (`manageStructure`), table metadata/deletion (`manageTable`), and sharing management (`manageSharing`) are reserved strictly for the owning committee's admin or central leadership. Sharing a table never grants structure/table/sharing management, never exposes other tables, and never grants access to original application modules (`/admin/courses-workshops`, `/admin/sessions`, `/admin/attendance`, `/admin/points`, `/admin/member-progress`).

| Role | Standard Committees | General Committee & Reported Accounts | Sharing Grants | Membership Updates (`updateMemberships`) | Point System (`edit_points`) |
| --- | --- | --- | --- | --- | --- |
| `president`, `vp`, `secretary` | Full custom table CRUD + system views | Full General Committee CRUD + Reported Accounts view & deletion confirmation | Receives all committees directly; General Committee tables unshareable | Authorized | Authorized (`hasFullAccess`) |
| `committee_admin` (`QC`) | Full CRUD on QC tables only | Denied (`FORBIDDEN`) | Can receive per-table grants on other committees | Denied (`FORBIDDEN`) | Authorized (`edit_points: true`) |
| `committee_admin` (non-QC) | Full CRUD on own committee only | Denied (`FORBIDDEN`) | Can receive per-table grants on other committees | Denied (`FORBIDDEN`) | Denied (`edit_points: false`) |
| `member` | Read-only (`view`) on active committees from memberships | Denied (`FORBIDDEN`) | Can receive explicit per-table `committee` or `user` grants | Denied (`FORBIDDEN`) | Denied |
| `student`, `guest`, unauthenticated | Denied (`FORBIDDEN`) | Denied (`FORBIDDEN`) | Denied | Denied (`FORBIDDEN`) | Denied |

All checks are centralized in `frontend/src/services/databasePermissions.js` and enforced inside `createDatabaseService` (`frontend/src/services/databaseService.js`) and `membershipService.js` (`updateMemberships`), rejecting unauthorized direct calls with `DatabasePermissionError` (`FORBIDDEN`). `loadWorkspace(user, chapterStore)` strictly filters returned `tables`, stripped unpermitted `rows` (`!perms.view`), `shares`, `activity`, `recent`, and `reportedAccountConfirmations` by caller authorization.

### Central Leadership & Protected Reported Accounts Section

- **`president`, `vp`, and `secretary`** share equivalent central leadership access in the Database Workspace, with access to the dedicated **Central Leadership Workspace** section containing **Reported Accounts** and **General Committee** custom tables.
- **Reported Accounts (`reported-accounts`)** is a protected system section projecting reported account records from `chapterStore.reportedAccounts` (when present, with zero fabricated mock records).
- Reported accounts are **never auto-deleted**, cannot be deleted/edited/shared through custom-table endpoints (`FORBIDDEN`), and require an explicit confirmation step (`confirmReportedAccountDeletion`) by `president`, `vp`, or `secretary`, recording actor ID, name, role, timestamp, and confirmation metadata in `reportedAccountConfirmations` and `activity`.
- **QC Point System Separation**: `QC` retains `edit_points` responsibility on `/admin/points`; custom Database permissions never grant `edit_points`, and QC does not receive automatic access to unrelated committees' custom tables.

## System Views & Membership Integration

The five read-only system views (`Members`, `Sessions`, `Tasks`, `Attendance`, `Points`) are projected directly from `chapterStore` (`aiche.chapterStore.v1`) without duplicating records:

- **`Members`**: Shows active memberships for the committee, including `Member ID` and `Active committees` to represent multi-committee memberships without duplicating member identity.
- **`Sessions` & `Tasks`**: Explicitly separate `Organizer` (`owner`) from `Audience` (`visibility` / `targetCommittees`).
- **`Attendance`**: Reflects `sessionScores` filtered through `resolveAwardContext` so cross-committee sessions (e.g., OC organizing for Web Development) attribute attendance only to the eligible destination membership.
- **`Points`**: Shows each membership period (`Member ID`, `Member`, `Membership`, `Committee points`, `Chapter-wide points`, `History entries`), preserving ended membership history and separating committee-specific totals from chapter-wide totals.

## Frontend Limitations & Backend Production Requirements

1. **Client-side storage & mock auth (Not production-grade security)**: `localStorage`, `sessionStorage`, and `MOCK_USERS` are frontend prototype mechanisms only. Any authorization checks enforced in JavaScript services can be bypassed via browser DevTools or direct storage edits and must NOT be treated as production security boundaries.
2. **Audit log limitations**: `data.activity` in `localStorage` is a local UI/prototype activity log, not a tamper-proof server audit log.
3. **Reported Accounts account deletion backend dependency**: Because no backend user-account service exists in this frontend-only repository, confirming a reported account deletion records the leadership confirmation and audit log locally and awaits backend integration to execute permanent account deletion, session revocation, and anonymized/retained historical audit records.
4. **Production backend requirements**:
   - Authenticate users server-side with HTTP-only sessions or signed tokens.
   - Independently enforce role, active membership, `General Committee`, `Reported Accounts`, `updateMemberships`, QC `edit_points`, and per-table `view`/`add`/`edit`/`delete`/`export`/admin grants on every API endpoint.
   - Persist tables, schemas, rows, share grants, reported accounts, confirmation approvals, and immutable server-side audit logs in the backend database with server-side validation and atomic transactions.
