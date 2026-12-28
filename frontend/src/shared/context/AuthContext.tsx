import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User } from '../../types';
import { ApiError, apiFetch, setOnUnauthorizedHandler } from '../services/api';
import { storage, STORAGE_KEYS } from '../services/storage';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; message?: string }>;
  register: (name: string, email: string, pass: string) => Promise<{ success: boolean; message?: string }>;
  updateProfile: (payload: {
    name: string;
    email: string;
    phone?: string;
  }) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEFAULT_AVATAR_URL =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop';

const mapUserPayload = (rawUser: any): User => ({
  id: String(rawUser.id),
  name: rawUser.name,
  email: rawUser.email,
  phone: rawUser.phone || undefined,
  avatarUrl: rawUser.avatar_url || rawUser.avatarUrl || DEFAULT_AVATAR_URL,
  role: rawUser.role || 'Customer',
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);

  const clearSession = useCallback(async () => {
    setToken(null);
    setUser(null);
    await Promise.all([
      storage.removeItem(STORAGE_KEYS.AUTH_TOKEN),
      storage.removeItem(STORAGE_KEYS.AUTH_USER),
    ]);
  }, []);

  const persistSession = useCallback(async (accessToken: string, userData: User) => {
    setToken(accessToken);
    setUser(userData);
    await Promise.all([
      storage.setItem(STORAGE_KEYS.AUTH_TOKEN, accessToken),
      storage.setJson(STORAGE_KEYS.AUTH_USER, userData),
    ]);
  }, []);

  // Register global 401 handler to auto-logout on expired/invalid tokens
  useEffect(() => {
    setOnUnauthorizedHandler(() => {
      void clearSession();
    });
    return () => {
      setOnUnauthorizedHandler(null);
    };
  }, [clearSession]);

  // Bootstrap persisted auth session on app startup
  useEffect(() => {
    let isMounted = true;

    const hydrateSession = async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          storage.getItem(STORAGE_KEYS.AUTH_TOKEN),
          storage.getJson<User>(STORAGE_KEYS.AUTH_USER),
        ]);

        if (!storedToken) {
          return;
        }

        if (isMounted && storedUser) {
          setToken(storedToken);
          setUser(storedUser);
        }

        try {
          const response = await apiFetch<any>('/auth/me', { method: 'GET' }, storedToken);
          const mePayload = response?.data?.user ?? response?.data ?? response?.user ?? response;
          if (isMounted && mePayload && mePayload.id) {
            const freshUser = mapUserPayload(mePayload);
            await persistSession(storedToken, freshUser);
          }
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            if (isMounted) {
              await clearSession();
            }
          } else if (!storedUser && isMounted) {
            await clearSession();
          }
        }
      } finally {
        if (isMounted) {
          setIsHydrating(false);
        }
      }
    };

    void hydrateSession();

    return () => {
      isMounted = false;
    };
  }, [clearSession, persistSession]);

  const login = async (email: string, pass: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await apiFetch<any>('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: pass }),
      });

      const payload = response?.data ?? response;
      const accessToken = payload?.access_token;
      const rawUser = payload?.user;

      if (accessToken && rawUser) {
        const mappedUser = mapUserPayload(rawUser);
        await persistSession(accessToken, mappedUser);
        return { success: true };
      }
      return { success: false, message: 'Respons server tidak valid. Silakan coba lagi.' };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Gagal masuk. Silakan coba lagi.' };
    }
  };

  const register = async (
    name: string,
    email: string,
    pass: string
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await apiFetch<any>('/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password: pass }),
      });

      const payload = response?.data ?? response;
      const accessToken = payload?.access_token;
      const rawUser = payload?.user;

      if (accessToken && rawUser) {
        const mappedUser = mapUserPayload(rawUser);
        await persistSession(accessToken, mappedUser);
        return { success: true };
      }
      return { success: false, message: 'Respons server tidak valid. Silakan coba lagi.' };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Pendaftaran gagal. Silakan coba lagi.' };
    }
  };

  const updateProfile = async (payload: {
    name: string;
    email: string;
    phone?: string;
  }): Promise<{ success: boolean; message?: string }> => {
    if (!token) {
      return { success: false, message: 'Sesi tidak aktif. Silakan masuk kembali.' };
    }
    try {
      const response = await apiFetch<any>(
        '/auth/me',
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        },
        token
      );
      const rawUser = response?.data?.user ?? response?.data ?? response?.user ?? response;
      const updatedUser = rawUser?.id
        ? mapUserPayload(rawUser)
        : {
            ...(user as User),
            name: payload.name,
            email: payload.email,
            phone: payload.phone,
          };
      await persistSession(token, updatedUser);
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Gagal memperbarui profil. Silakan coba lagi.',
      };
    }
  };

  const logout = async () => {
    if (token) {
      try {
        await apiFetch('/logout', { method: 'POST' }, token);
      } catch {
        // Ignore logout network errors
      }
    }
    await clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isHydrating,
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
