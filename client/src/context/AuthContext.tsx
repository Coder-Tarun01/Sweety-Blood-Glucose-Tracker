import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, api, setCsrfToken } from '../lib/api';
import { getLocalToday } from '../lib/dates';
import type { User } from '../types/api';

interface AuthContextValue {
  user: User | null;
  today: string;
  timezone: string;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [today, setToday] = useState<string>(getLocalToday());
  const [timezone, setTimezone] = useState<string>('UTC');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await api.auth.me();
      setUser(data.user);
      setCsrfToken(data.csrfToken);
      setToday(data.today);
      setTimezone(data.timezone);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        setCsrfToken(null);
      } else {
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api.auth.login({ email, password });
    setUser(data.user);
    setCsrfToken(data.csrfToken);
    setToday(data.today);
    setTimezone(data.timezone);
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const data = await api.auth.register({ name, email, password });
      setUser(data.user);
      setCsrfToken(data.csrfToken);
      setToday(data.today);
      setTimezone(data.timezone);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setUser(null);
      setCsrfToken(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        today,
        timezone,
        isLoading,
        login,
        register,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
