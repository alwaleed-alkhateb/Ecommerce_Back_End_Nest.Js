import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from '../api/client';

export interface AuthUser {
  id: string;
  email: string;
  role: string; // "user" | "admin"
}

interface JwtPayload {
  id?: string;
  email?: string;
  role?: string;
  exp?: number;
}

// The API signs { id, email, role } into the JWT; the role is what gates the cart.
function decode(token: string): JwtPayload | null {
  try {
    const part = token.split('.')[1];
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as JwtPayload;
  } catch {
    return null;
  }
}

function userFromToken(token: string | null): AuthUser | null {
  if (!token) return null;
  const payload = decode(token);
  if (!payload?.id || !payload.email) return null;
  if (payload.exp && payload.exp * 1000 <= Date.now()) return null;
  return {
    id: payload.id,
    email: payload.email,
    role: String(payload.role ?? '').toLowerCase(),
  };
}

interface AuthValue {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const restored = userFromToken(getToken());
    if (!restored) setToken(null); // drop an expired or malformed token
    return restored;
  });

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { access_token } = await api.login(email, password);
    const next = userFromToken(access_token);
    if (!next) throw new Error('The server returned an invalid token');
    setToken(access_token);
    setUser(next);
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await api.register(name, email, password);
      await login(email, password);
    },
    [login],
  );

  // Any authenticated request that comes back 401 signs the user out.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Tokens last one hour; sign out when this one expires.
  useEffect(() => {
    const token = getToken();
    const exp = token ? decode(token)?.exp : undefined;
    if (!user || !exp) return;
    const delay = Math.min(Math.max(0, exp * 1000 - Date.now()), 2 ** 31 - 1);
    const timer = setTimeout(logout, delay);
    return () => clearTimeout(timer);
  }, [user, logout]);

  const value = useMemo(
    () => ({ user, login, register, logout }),
    [user, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
