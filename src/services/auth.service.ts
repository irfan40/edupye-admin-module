import { API_BASE_URL } from './apiConfig';

export interface AuthUser {
  id: number | string;
  userId: string;
  username: string;
  displayName: string;
  email: string;
  role: 'Super Admin' | 'Admin' | 'Staff' | string;
  allowedModules?: number[];
  department?: string;
  status: 'Active' | 'Inactive' | 'Locked';
  avatarUrl?: string | null;
  createdAt?: string;
  lastLogin?: string;
}

export interface LoginResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: AuthUser;
}

const TOKEN_KEY = 'edupye_admin_token';
const USER_KEY = 'edupye_admin_user';

// Sessions stored under the old product keys are discarded; those users sign in again.
for (const legacyKey of ['curemaso_auth_token', 'curemaso_auth_user']) {
  localStorage.removeItem(legacyKey);
}

function isJwtExpiredOrMalformed(token: string | null | undefined): boolean {
  if (!token || typeof token !== 'string') return true;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return true;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    if (!payload || typeof payload !== 'object') return true;
    if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

export const authService = {
  getToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || isJwtExpiredOrMalformed(token)) {
      if (token) {
        this.clearSession();
      }
      return null;
    }
    return token;
  },

  setSession(token: string, user: AuthUser): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  getCachedUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },

  getAuthHeaders(): Record<string, string> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },

  async loginUnified(username: string, password: string, selectedRole?: string): Promise<LoginResponse> {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, selectedRole }),
    });

    const data: LoginResponse = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Authentication failed');
    }

    if (data.token && data.user) {
      this.setSession(data.token, data.user);
    }
    return data;
  },

  async loginSuperAdmin(username: string, password: string): Promise<LoginResponse> {
    const res = await fetch(`${API_BASE_URL}/api/auth/super-admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data: LoginResponse = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Super Admin login failed');
    }

    if (data.token && data.user) {
      this.setSession(data.token, data.user);
    }
    return data;
  },

  async loginTuitionAdmin(username: string, password: string): Promise<LoginResponse> {
    const res = await fetch(`${API_BASE_URL}/api/auth/tuition-admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data: LoginResponse = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Tuition Operations Admin login failed');
    }

    if (data.token && data.user) {
      this.setSession(data.token, data.user);
    }
    return data;
  },

  async loginAdmin(username: string, password: string): Promise<LoginResponse> {
    const res = await fetch(`${API_BASE_URL}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data: LoginResponse = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Administrator login failed');
    }

    if (data.token && data.user) {
      this.setSession(data.token, data.user);
    }
    return data;
  },

  async loginStaff(username: string, password: string): Promise<LoginResponse> {
    const res = await fetch(`${API_BASE_URL}/api/auth/staff/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data: LoginResponse = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Staff login failed');
    }

    if (data.token && data.user) {
      this.setSession(data.token, data.user);
    }
    return data;
  },

  async getMe(): Promise<AuthUser> {
    const token = this.getToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    let res: Response;
    try {
      res = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: this.getAuthHeaders(),
      });
    } catch {
      // Network failure: the session may still be valid, so it is kept.
      throw Object.assign(new Error('Cannot reach the EduPye server.'), { status: 0 });
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      // Only a rejected token ends the session; an outage or server error does not.
      if (res.status === 401 || res.status === 403) this.clearSession();
      throw Object.assign(new Error(data.message || 'Failed to authenticate user session'), { status: res.status });
    }

    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    return data.user;
  },

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
      });
    } catch (err) {
      console.warn('Logout network error (clearing local session anyway):', err);
    } finally {
      this.clearSession();
    }
  },
};
