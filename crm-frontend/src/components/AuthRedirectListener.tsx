import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AUTH_UNAUTHORIZED_EVENT } from '@/lib/authRedirect';

export default function AuthRedirectListener() {
  const navigate = useNavigate();

  useEffect(() => {
    const handler = () => {
      navigate('/login', { replace: true });
    };
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handler);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handler);
  }, [navigate]);

  return null;
}
