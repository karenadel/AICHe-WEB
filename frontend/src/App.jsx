import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AuthPage from './pages/authen/AuthPage';
import GuestHomePage from './pages/guest/GuestHomePage';
import StudentHomePage from './pages/student/StudentHomePage';
import StudentProfilePage from './pages/student/StudentProfilePage';
import MemberHomePage from './pages/member/MemberHomePage';
import MemberProfilePage from './pages/member/MemberProfilePage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import CoursesWorkshopsManagementPage from './pages/admin/CoursesWorkshopsManagementPage';
import CourseDetailsPage from './pages/admin/CourseDetailsPage';
import WorkshopDetailsPage from './pages/admin/WorkshopDetailsPage';
import SessionsPage from './pages/admin/SessionsPage';
import MemberProgressPage from './pages/admin/MemberProgressPage';
import AttendancePage from './pages/admin/AttendancePage';
import PointsPage from './pages/admin/PointsPage';
import FeedbackPage from './pages/site/FeedbackPage';
import CertificatesPage from './pages/site/CertificatesPage';

import { CatalogPage, EventsPage, AboutPage, TeamPage, ContactPage } from './pages/site/PublicPages';
import { UsersPage, AccessPage } from './pages/site/ManagePages';
import DatabaseWorkspacePage from './pages/database/DatabaseWorkspacePage';

const ADMIN_ROLES = ['committee_admin', 'president', 'vp', 'secretary'];
const SESSIONS_ROLES = ['member', ...ADMIN_ROLES];
const ALL_AUTH_ROLES = ['student', 'member', ...ADMIN_ROLES];

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/guest" replace />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/guest" element={<GuestHomePage />} />

          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentHomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/member"
            element={
              <ProtectedRoute allowedRoles={['member']}>
                <MemberHomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/member/profile"
            element={
              <ProtectedRoute allowedRoles={SESSIONS_ROLES}>
                <MemberProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/member/profile/:memberId"
            element={
              <ProtectedRoute allowedRoles={SESSIONS_ROLES}>
                <MemberProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/sessions"
            element={
              <ProtectedRoute allowedRoles={SESSIONS_ROLES}>
                <SessionsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                <Navigate to="/admin/dashboard" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses-workshops"
            element={
              <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                <CoursesWorkshopsManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/course-details"
            element={
              <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                <CourseDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/workshop-details"
            element={
              <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                <WorkshopDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sessions"
            element={
              <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                <SessionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/member-progress"
            element={
              <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                <MemberProgressPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/attendance"
            element={
              <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                <AttendancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/points"
            element={
              <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                <PointsPage />
              </ProtectedRoute>
            }
          />

          <Route path="/workshops-courses" element={<CatalogPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route
            path="/admin/feedback"
            element={
              <ProtectedRoute allowedRoles={ADMIN_ROLES}>
                <FeedbackPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/certificates"
            element={
              <ProtectedRoute allowedRoles={ALL_AUTH_ROLES}>
                <CertificatesPage />
              </ProtectedRoute>
            }
          />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/team" element={<TeamPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/database" element={<ProtectedRoute allowedRoles={SESSIONS_ROLES}><DatabaseWorkspacePage /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute allowedRoles={ADMIN_ROLES}><UsersPage /></ProtectedRoute>} />
          <Route path="/admin/access" element={<ProtectedRoute allowedRoles={ADMIN_ROLES}><AccessPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/guest" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
