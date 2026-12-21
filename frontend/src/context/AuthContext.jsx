import { createContext, useContext, useMemo, useState } from 'react';
import {
  MOCK_ADMIN_USER,
  MOCK_NAVBAR_ROLE,
  MOCK_SESSIONS_USER,
  can,
  canAll,
  canAny,
  hasFullAccess,
  isCommitteeAdmin,
  isPresident,
  isSecretary,
  isVP,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Frontend-only mock session state; replace with backend auth API once integrated.
  const [currentUser, setCurrentUser] = useState(MOCK_ADMIN_USER);
  const [navRole, setNavRole] = useState(MOCK_NAVBAR_ROLE);
  const [sessionsUser, setSessionsUser] = useState(MOCK_SESSIONS_USER);

  const value = useMemo(
    () => ({
      currentUser,
      setCurrentUser,
      navRole,
      setNavRole,
      sessionsUser,
      setSessionsUser,
      can: (permissionKey) => can(currentUser, permissionKey),
      canAny: (...permissionKeys) => canAny(currentUser, ...permissionKeys),
      canAll: (...permissionKeys) => canAll(currentUser, ...permissionKeys),
      hasFullAccess: () => hasFullAccess(currentUser),
      isCommitteeAdmin: () => isCommitteeAdmin(currentUser),
      isPresident: () => isPresident(currentUser),
      isVP: () => isVP(currentUser),
      isSecretary: () => isSecretary(currentUser),
    }),
    [currentUser, navRole, sessionsUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
