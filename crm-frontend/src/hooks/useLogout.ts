import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';

export function useLogout(scope: string) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return useCallback(async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      logError(scope, ERROR_MESSAGES.auth.logoutFailed, error);
    }
  }, [logout, navigate, scope]);
}
