import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function usePermissionGuard(permissionKey, redirectTo = '/admin/dashboard') {
  const { can } = useAuth();
  const navigate = useNavigate();
  const allowed = can(permissionKey);

  useEffect(() => {
    if (!allowed) {
      navigate(redirectTo, { replace: true });
    }
  }, [allowed, navigate, redirectTo]);

  return allowed;
}
