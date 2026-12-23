import { createContext, useContext, useMemo, useState } from 'react';
import {
  can,
  canAll,
  canAny,
  hasFullAccess,
  isCommitteeAdmin,
  isPresident,
  isQCUser,
  isSecretary,
  isVP,
} from '../services/authService';
import { authenticateUser } from '../services/mockUsers';

const SESSION_STORAGE_KEY = 'aiche.sessionUser.v1';

function readStoredSessionUser() {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Could not read sessionStorage user', err);
  }
  return null;
}

function writeStoredSessionUser(user) {
  try {
    if (user) {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    } else {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch (err) {
    console.warn('Could not write sessionStorage user', err);
  }
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUserState] = useState(() => readStoredSessionUser());

  const setCurrentUser = (user) => {
    writeStoredSessionUser(user);
    setCurrentUserState(user);
  };

  const login = (identifier, password) => {
    const matched = authenticateUser(identifier, password);
    if (!matched) {
      return { ok: false, error: 'Invalid email/username or password.' };
    }
    setCurrentUser(matched);
    return { ok: true, user: matched };
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const navRole = currentUser?.navRole || 'guest';

  const value = useMemo(
    () => ({
      currentUser,
      setCurrentUser,
      login,
      logout,
      navRole,
      can: (permissionKey) => can(currentUser, permissionKey),
      canAny: (...permissionKeys) => canAny(currentUser, ...permissionKeys),
      canAll: (...permissionKeys) => canAll(currentUser, ...permissionKeys),
      hasFullAccess: () => hasFullAccess(currentUser),
      isQC: () => isQCUser(currentUser),
      isCommitteeAdmin: () => isCommitteeAdmin(currentUser),
      isPresident: () => isPresident(currentUser),
      isVP: () => isVP(currentUser),
      isSecretary: () => isSecretary(currentUser),
    }),
    [currentUser, navRole],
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
