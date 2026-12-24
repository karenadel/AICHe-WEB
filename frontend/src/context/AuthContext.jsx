import { createContext, useContext, useEffect, useMemo, useState } from 'react';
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
  mapBackendUser,
} from '../services/authService';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  UNAUTHORIZED_EVENT,
} from '../services/apiClient';
import { fetchCurrentUser, loginRequest, signupRequest } from '../services/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUserState] = useState(null);
  const [authReady, setAuthReady] = useState(() => !getAccessToken());

  // Hydrate the session from GET /api/auth/me when a token is present.
  useEffect(() => {
    let cancelled = false;
    const token = getAccessToken();
    if (!token) {
      setAuthReady(true);
      return undefined;
    }
    fetchCurrentUser()
      .then((user) => {
        if (cancelled) return;
        setCurrentUserState(mapBackendUser(user));
      })
      .catch(() => {
        if (cancelled) return;
        clearAccessToken();
        setCurrentUserState(null);
      })
      .finally(() => {
        if (!cancelled) setAuthReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Any API 401 clears the in-memory session as well.
  useEffect(() => {
    const handleUnauthorized = () => {
      clearAccessToken();
      setCurrentUserState(null);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const setCurrentUser = (user) => {
    setCurrentUserState(user);
  };

  const login = async (identifier, password) => {
    try {
      const token = await loginRequest(String(identifier || '').trim(), password);
      if (!token?.access_token) {
        return { ok: false, error: 'Login failed: no access token returned.' };
      }
      setAccessToken(token.access_token);
      const user = mapBackendUser(await fetchCurrentUser());
      setCurrentUserState(user);
      setAuthReady(true);
      return { ok: true, user };
    } catch (error) {
      clearAccessToken();
      setCurrentUserState(null);
      return {
        ok: false,
        error:
          error?.status === 401
            ? 'Invalid username/email or password.'
            : error?.message || 'Could not sign in. Please try again.',
      };
    }
  };

  const signup = async ({ full_name, username, email, password }) => {
    try {
      await signupRequest({ full_name, username, email, password });
      const result = await login(username, password);
      if (!result.ok) return result;
      return result;
    } catch (error) {
      return {
        ok: false,
        error: error?.message || 'Could not create the account. Please try again.',
      };
    }
  };

  const logout = () => {
    clearAccessToken();
    setCurrentUserState(null);
  };

  const navRole = currentUser?.navRole || 'guest';

  const value = useMemo(
    () => ({
      currentUser,
      authReady,
      setCurrentUser,
      login,
      signup,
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
    [currentUser, authReady, navRole],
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
