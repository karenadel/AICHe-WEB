import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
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

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/guest" replace />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/guest" element={<GuestHomePage />} />
          <Route path="/student" element={<StudentHomePage />} />
          <Route path="/student/profile" element={<StudentProfilePage />} />
          <Route path="/member" element={<MemberHomePage />} />
          <Route path="/member/profile" element={<MemberProfilePage />} />
          <Route path="/sessions" element={<SessionsPage />} />

          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route
            path="/admin/courses-workshops"
            element={<CoursesWorkshopsManagementPage />}
          />
          <Route path="/admin/course-details" element={<CourseDetailsPage />} />
          <Route path="/admin/workshop-details" element={<WorkshopDetailsPage />} />
          <Route path="/admin/sessions" element={<SessionsPage />} />
          <Route path="/admin/member-progress" element={<MemberProgressPage />} />
          <Route path="/admin/attendance" element={<AttendancePage />} />
          <Route path="/admin/points" element={<PointsPage />} />

          <Route path="*" element={<Navigate to="/guest" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
