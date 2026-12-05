import { useEffect, type ReactNode } from 'react';
import { create } from 'zustand';
import {
  fetchCurrentUser,
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
} from '@/lib/http/auth';
import type { User } from '@/types/auth';
import type { RegisterPayload } from '@/types/register';
import { logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: User | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,

  initialize: async () => {
    try {
      const userData = await fetchCurrentUser();
      set({ user: userData, isLoading: false });
    } catch (error) {
      logError('Auth', ERROR_MESSAGES.auth.sessionLoadFailed, error);
      set({ user: null, isLoading: false });
    }
  },

  login: async (email, password) => {
    await apiLogin(email, password);
    const userData = await fetchCurrentUser();
    set({ user: userData, isLoading: false });
  },

  register: async (payload) => {
    await apiRegister(payload);
    const userData = await fetchCurrentUser();
    set({ user: userData, isLoading: false });
  },

  logout: async () => {
    await apiLogout();
    set({ user: null });
  },

  refreshUser: async () => {
    const userData = await fetchCurrentUser();
    set({ user: userData });
  },

  setUser: (user) => set({ user }),
}));

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);
  const logout = useAuthStore((state) => state.logout);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const setUser = useAuthStore((state) => state.setUser);

  return {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    logout,
    refreshUser,
    setUser,
  };
}

export function AuthBootstrap({ children }: { children: ReactNode }) {
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  return children;
}
