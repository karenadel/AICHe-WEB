# AIChE Cairo Website — React Frontend

Frontend-only migration of the **AIChE Cairo** web application from Vanilla HTML, CSS, and JavaScript to **React + Vite**.

> **Note:** The original Vanilla HTML/CSS/JS files remain untouched in the repository root (`pages/`, `css/`, `js/`, `components/`, `assets/`) for reference and side-by-side comparison. The migrated React application lives in `frontend/`.

---

## Technologies Used

- **React 19** (`react`, `react-dom`)
- **Vite 6** (`vite`, `@vitejs/plugin-react`)
- **React Router DOM 7** (`react-router-dom`)
- **CSS3** (original design tokens, layouts, animations, and responsive breakpoints preserved verbatim and scoped per page to prevent cross-page style collisions)

---

## Project Structure

```text
AICHe-WEB/
├── assets/                          # Original static assets (preserved)
├── components/                      # Original Vanilla HTML fragments (preserved)
├── css/                             # Original Vanilla stylesheets (preserved)
├── js/                              # Original Vanilla scripts (preserved)
├── pages/                           # Original Vanilla HTML pages (preserved)
└── frontend/                        # Migrated React + Vite application
    ├── public/
    │   └── assets/images/           # logo.png, bg-authen.jpeg
    ├── src/
    │   ├── assets/images/           # Asset copies
    │   ├── components/
    │   │   ├── navbar/Navbar.jsx    # Role-aware navbar, sliding pill, brand swap animation
    │   │   ├── footer/Footer.jsx    # Shared footer
    │   │   └── sidebar/MemberSidebar.jsx # Member management sidebar
    │   ├── context/
    │   │   └── AuthContext.jsx      # Frontend-only mock session & permission context
    │   ├── hooks/
    │   │   ├── useDocumentTitle.js  # Per-page document.title updates
    │   │   ├── useModalEscape.js    # Escape key handling for modals
    │   │   └── usePermissionGuard.js# Route-level UI permission redirect guard
    │   ├── pages/
    │   │   ├── authen/AuthPage.jsx
    │   │   ├── student/StudentHomePage.jsx
    │   │   └── admin/
    │   │       ├── AdminDashboardPage.jsx
    │   │       ├── CoursesWorkshopsManagementPage.jsx
    │   │       ├── CourseDetailsPage.jsx
    │   │       ├── WorkshopDetailsPage.jsx
    │   │       ├── SessionsPage.jsx
    │   │       ├── MemberProgressPage.jsx
    │   │       ├── AttendancePage.jsx
    │   │       └── PointsPage.jsx
    │   ├── services/
    │   │   ├── authService.js       # Mock users, role configs, permission helpers
    │   │   ├── dashboardService.js  # Mock dashboard stats & recent activity
    │   │   ├── coursesService.js    # Courses seed data + localStorage persistence
    │   │   ├── workshopsService.js  # Workshops seed data + localStorage persistence
    │   │   ├── sessionsService.js   # Sessions/tasks seed data & scoring calculators
    │   │   ├── memberProgressService.js # Member progress, attendance & points localStorage service
    │   │   └── studentHomeService.js# Mock student overview data
    │   ├── styles/
    │   │   ├── global/              # variables.css, reset.css, typography.css, utilities.css
    │   │   ├── components/          # navbar.css, buttons.css, cards.css, tables.css, admin-layout.css
    │   │   └── pages/               # Scoped page stylesheets preserving original CSS rules
    │   ├── App.jsx                  # React Router route definitions
    │   └── main.jsx                 # App entry & global stylesheet imports
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## Installation & Running Locally

```bash
cd frontend
npm install
npm run dev
```

To create a production build and preview it locally:

```bash
cd frontend
npm run build
npm run preview
```

---

## Available Routes

| Route | Page Component | Original HTML Equivalent |
| --- | --- | --- |
| `/` | Redirects to `/student` | — |
| `/student` | `StudentHomePage` | `pages/student/student-home.html` |
| `/auth` | `AuthPage` | `pages/authen/authen.html` |
| `/sessions` | `SessionsPage` | `pages/sessions/sessions.html` / `pages/admin/sessions.html` |
| `/admin` | Redirects to `/admin/dashboard` | — |
| `/admin/dashboard` | `AdminDashboardPage` | `pages/admin/dashboard.html` |
| `/admin/courses-workshops` | `CoursesWorkshopsManagementPage` | `pages/admin/courses-workshops-management.html` |
| `/admin/course-details?id=<id>` | `CourseDetailsPage` | `pages/admin/course-details.html` |
| `/admin/workshop-details?id=<id>` | `WorkshopDetailsPage` | `pages/admin/workshop-management-details.html` |
| `/admin/sessions` | `SessionsPage` | `pages/admin/sessions.html` |
| `/admin/member-progress` | `MemberProgressPage` | `pages/admin/member-progress.html` |
| `/admin/attendance` | `AttendancePage` | `pages/admin/attendance.html` |
| `/admin/points` | `PointsPage` | `pages/admin/points.html` |

---

## Reusable Components

- **`Navbar`** (`frontend/src/components/navbar/Navbar.jsx`): Renders role-specific navigation (`guest`, `student`, `member`, `admin`), interactive sliding `.nav-pill` indicator, and `.brand` swap toggle animation.
- **`Footer`** (`frontend/src/components/footer/Footer.jsx`): Shared footer preserving page-specific footer text and styling.
- **`MemberSidebar`** (`frontend/src/components/sidebar/MemberSidebar.jsx`): Management sidebar shared across `MemberProgressPage`, `AttendancePage`, and `PointsPage`.

---

## Existing Mock Data & `localStorage` Persistence

This is a **frontend-only** application; no backend server or database is included.

- **Auth & Permissions (`authService.js`, `AuthContext.jsx`)**:
  - `MOCK_ADMIN_USER` defaults to `{ role: 'president', committee: null, permissions: {} }` (full access), with `MOCK_COMMITTEE_ADMIN_USER` preserved for testing committee-scoped permissions.
  - `MOCK_NAVBAR_ROLE` defaults to `'admin'`.
  - `MOCK_SESSIONS_USER` defaults to `{ role: 'Committee Admin', committee: 'Marketing' }` (change to `'QC Admin'` / `'QC'` to test editable scoring in `SessionsPage`).
- **Courses (`coursesService.js`)**: Seeded with 2 mock courses and persisted in `localStorage` under `aiche.courses.v1`; `mockCoursesById` provides course parts and certificate status for `CourseDetailsPage`.
- **Workshops (`workshopsService.js`)**: Seeded with 3 mock workshops and persisted in `localStorage` under `aiche.workshops.v1`; `mockWorkshopsById` provides session lists for `WorkshopDetailsPage`.
- **Sessions & Scoring (`sessionsService.js`)**: In-memory demo sessions, tasks, and member scoring rows (`seedSessionItems`, `seedSessionMembers`).
- **Member Progress, Attendance & Points (`memberProgressService.js`)**: Seeded via `DEFAULT_PROGRESS_DATA` and persisted in `localStorage` under `aiche.memberProgress.v1`.
- **Student Home (`studentHomeService.js`)**: Static mock overview stats, enrolled course card, upcoming events, and workshops for `"Maria"`.
- **Admin Dashboard (`dashboardService.js`)**: Static `mockStats` and `mockActivity` arrays.

---

## Future Backend Integration Requirements

When connecting to the separate backend service, replace the service layer mocks as follows:

1. **Authentication & Authorization (`AuthContext.jsx`, `authService.js`)**:
   - Authenticate login/signup forms in `AuthPage` against the backend auth service and populate `currentUser`, `navRole`, and `sessionsUser` from the verified session/token.
   - Enforce all role and committee permissions on the backend for every `GET`, `POST`, `PUT`/`PATCH`, and `DELETE` endpoint (frontend permission checks are for UI/UX only).
2. **Admin Dashboard (`dashboardService.js`)**:
   - Replace `mockStats` and `mockActivity` with committee/role-scoped endpoints (e.g., dashboard stats and recent activity).
3. **Courses & Workshops (`coursesService.js`, `workshopsService.js`)**:
   - Replace `localStorage` (`aiche.courses.v1`, `aiche.workshops.v1`) and in-memory detail mocks with CRUD endpoints for courses, course parts, workshops, and workshop sessions.
4. **Sessions & Scoring (`sessionsService.js`)**:
   - Persist created/edited sessions and tasks, file uploads (materials), committee visibility rules, and QC-authorized member scoring updates on the backend.
5. **Member Progress, Attendance & Points (`memberProgressService.js`)**:
   - Replace `localStorage` (`aiche.memberProgress.v1`) with persistent endpoints for session attendance records, provisional point category rules, manual point awards, and member point history.
6. **Student Home (`studentHomeService.js`)**:
   - Fetch the signed-in student's real enrollment statistics, active courses, upcoming events, registered workshops, and certificates.
7. **Unimplemented Sitemap Routes**:
   - The original Vanilla codebase referenced `#` / future pages (`Events & Site Visits`, `Database`, `Users`, `Student Progress`, `Feedback Reports`, `Access Control`, `About`, `Team`, `Contact Us`, `Profile`) that had no HTML implementations yet; add their React pages and routes once designed/implemented.
