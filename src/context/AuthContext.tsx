import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authService, type AuthUser } from '../services/auth.service';
import { SESSION_EXPIRED_EVENT } from '../services/apiClient';

/** Set when the server ended the session, so the sign-in page can say why. */
export const SESSION_EXPIRED_FLAG = 'edupye_admin_session_expired';

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSuperAdmin: boolean;
  isTuitionAdmin: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  login: (username: string, password: string, selectedRole?: string) => Promise<void>;
  loginSuperAdmin: (username: string, password: string) => Promise<void>;
  loginTuitionAdmin: (username: string, password: string) => Promise<void>;
  loginAdmin: (username: string, password: string) => Promise<void>;
  loginStaff: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  /** Set when the session could not be checked because the server was unreachable or failed. */
  connectionError: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => authService.getCachedUser());
  const [token, setToken] = useState<string | null>(() => authService.getToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const isSuperAdmin = user?.role === 'Super Admin' || user?.role === 'SUPER_ADMIN';
  const isTuitionAdmin =
    user?.role === 'Tuition Operations Admin' ||
    user?.role === 'Tuition Admin' ||
    Boolean(user?.department?.toLowerCase().includes('tuition'));
  const isAdmin = (user?.role === 'Admin' || user?.role === 'ADMIN') && !isTuitionAdmin;
  const isStaff =
    user?.role === 'Staff' ||
    user?.role === 'STAFF' ||
    user?.role === 'USER' ||
    user?.role === 'Manager' ||
    user?.role === 'HR';

  const refreshUser = useCallback(async () => {
    if (!authService.getToken()) {
      setUser(null);
      setToken(null);
      setIsLoading(false);
      return;
    }

    try {
      const freshUser = await authService.getMe();
      setUser(freshUser);
      setToken(authService.getToken());
      setConnectionError(null);
    } catch (err: any) {
      if (err?.status === 401 || err?.status === 403) {
        // The server rejected the token: sign out.
        authService.clearSession();
        setUser(null);
        setToken(null);
        setConnectionError(null);
      } else {
        // Outage or server error: keep the stored session and say so, instead of signing the admin out.
        setConnectionError(err?.status ? `The EduPye server returned an error (${err.status}).` : 'Cannot reach the EduPye server.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // A 401 from any API call ends the session (expired token, password reset, account locked).
  useEffect(() => {
    const handleExpired = () => {
      sessionStorage.setItem(SESSION_EXPIRED_FLAG, '1');
      setUser(null);
      setToken(null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
  }, []);

  const login = async (username: string, password: string, selectedRole?: string) => {
    // No global isLoading here: it would unmount the sign-in page and lose its error message.
    const res = await authService.loginUnified(username, password, selectedRole);
    if (res.user && res.token) {
      setUser(res.user);
      setToken(res.token);
    }
  };

  const loginSuperAdmin = async (username: string, password: string) => {
    // No global isLoading here: it would unmount the sign-in page and lose its error message.
    const res = await authService.loginSuperAdmin(username, password);
    if (res.user && res.token) {
      setUser(res.user);
      setToken(res.token);
    }
  };

  const loginTuitionAdmin = async (username: string, password: string) => {
    // No global isLoading here: it would unmount the sign-in page and lose its error message.
    const res = await authService.loginTuitionAdmin(username, password);
    if (res.user && res.token) {
      setUser(res.user);
      setToken(res.token);
    }
  };

  const loginAdmin = async (username: string, password: string) => {
    // No global isLoading here: it would unmount the sign-in page and lose its error message.
    const res = await authService.loginAdmin(username, password);
    if (res.user && res.token) {
      setUser(res.user);
      setToken(res.token);
    }
  };

  const loginStaff = async (username: string, password: string) => {
    // No global isLoading here: it would unmount the sign-in page and lose its error message.
    const res = await authService.loginStaff(username, password);
    if (res.user && res.token) {
      setUser(res.user);
      setToken(res.token);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setToken(null);
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        isSuperAdmin,
        isTuitionAdmin,
        isAdmin,
        isStaff,
        login,
        loginSuperAdmin,
        loginTuitionAdmin,
        loginAdmin,
        loginStaff,
        logout,
        refreshUser,
        connectionError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
