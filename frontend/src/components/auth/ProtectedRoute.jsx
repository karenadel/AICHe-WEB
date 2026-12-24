import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { currentUser, authReady } = useAuth();

  if (!authReady) {
    return (
      <main role="status" aria-live="polite" className="api-status api-status--loading">
        Restoring your session…
      </main>
    );
  }

  if (!currentUser) {
    return <Navigate to="/auth" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to={currentUser.homeRoute || '/guest'} replace />;
  }

  return children;
}
