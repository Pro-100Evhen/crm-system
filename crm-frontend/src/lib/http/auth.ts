import type { User } from '@/types/auth';
import type { RegisterPayload } from '@/types/register';
import { api } from './client';
import { logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';

export const register = async (payload: RegisterPayload): Promise<void> => {
  await api.get('/sanctum/csrf-cookie');
  await api.post('/register', {
    ...payload,
    password_confirmation: payload.password,
  });
  await api.get('/sanctum/csrf-cookie');
};

export const login = async (email: string, password: string) => {
  await api.get('/sanctum/csrf-cookie');
  await api.post('/login', { email, password });
  await api.get('/sanctum/csrf-cookie');
};

export const logout = async () => {
  try {
    await api.post('/logout');
  } catch (error) {
    logError('Auth', ERROR_MESSAGES.auth.logoutFailed, error);
  } finally {
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; samesite=lax';
    document.cookie =
      'laravel_session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; samesite=lax';
  }
};

export const fetchCurrentUser = async (): Promise<User | null> => {
  try {
    const response = await api.get<{ status: string; data?: User }>('/api/user');

    if (response.data?.status === 'unauthorized') return null;

    const body = response.data;
    if (body?.status === 'success' && body.data) {
      return body.data;
    }

    return null;
  } catch {
    return null;
  }
};
