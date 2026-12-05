import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { TranslateBtn } from '@/components/TranslateBtn';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { REGISTRATION_ENABLED } from '@/config/env';
import PasswordInput from '@/components/ui/PasswordInput';
import { ERROR_MESSAGES } from '@/errors';
import { resolveLoginError, type LoginErrorKind } from '@/features/auth/lib/resolveLoginError';
import { btnPrimary, card, input, label, page } from '@/styles/theme';

function loginAlertClassName(kind: LoginErrorKind): string {
  if (kind === 'pending') {
    return 'bg-amber-50 border border-amber-200 text-amber-800 text-sm py-3 px-4 rounded-lg';
  }

  return 'bg-red-50 border border-red-200 text-red-700 text-sm py-3 px-4 rounded-lg';
}

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errorKind, setErrorKind] = useState<LoginErrorKind>('generic');
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setErrorKind('generic');
    try {
      await login(email, password);
      navigate('/');
    } catch (err: unknown) {
      const resolved = resolveLoginError(err, ERROR_MESSAGES.auth.loginFailed, t);
      setError(resolved.message);
      setErrorKind(resolved.kind);
    }
  };

  return (
    <div className={`${page} w-full flex items-center justify-center px-4`}>
      <div className='w-full max-w-md'>
        <div className={`${card} p-8 md:p-10 relative`}>
          <div className='absolute top-4 right-4 flex items-center gap-2'>
            <ThemeToggle />
            <TranslateBtn />
          </div>

          <div className='text-center mb-8'>
            <div className='w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center mx-auto mb-4 shadow-sm'>
              <ShieldCheck size={24} className='text-white' />
            </div>
            <h2 className='text-2xl font-bold text-slate-900 mb-1'>{t('Login.Congratulations')}</h2>
            <p className='text-slate-500 text-sm'>{t('Login.p1')}</p>
          </div>

          <form onSubmit={handleSubmit} className='space-y-5'>
            <div>
              <label className={label}>{t('Login.email')}</label>
              <input
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder='name@company.com'
                className={input}
                required
              />
            </div>

            <PasswordInput
              id='login-password'
              label={t('Login.password')}
              labelExtra={
                <a href='#' className='text-xs text-blue-600 hover:text-blue-700 font-medium'>
                  {t('Login.pass2')}
                </a>
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='••••••••'
              autoComplete='current-password'
              required
            />

            {error ? (
              <div className={loginAlertClassName(errorKind)}>
                <p>{error}</p>
                {errorKind === 'rejected' ? (
                  <button
                    type='button'
                    onClick={() => navigate('/careers')}
                    className='mt-2 text-sm font-semibold text-blue-600 hover:text-blue-700'
                  >
                    {t('Login.viewVacancies')}
                  </button>
                ) : null}
              </div>
            ) : null}

            <button type='submit' className={`${btnPrimary} w-full py-3`}>
              {t('Login.Log')}
            </button>
          </form>

          {REGISTRATION_ENABLED ? (
            <p className='mt-8 text-center text-sm text-slate-500'>
              {t('Login.NewAccount')}{' '}
              <button
                type='button'
                onClick={() => navigate('/register')}
                className='text-blue-600 font-semibold hover:text-blue-700'
              >
                {t('Login.AddNew')}
              </button>
            </p>
          ) : null}

          <p className='mt-4 text-center text-sm text-slate-500'>
            {t('Login.teacherCareers')}{' '}
            <button
              type='button'
              onClick={() => navigate('/careers')}
              className='text-blue-600 font-semibold hover:text-blue-700'
            >
              {t('Login.viewVacancies')}
            </button>
          </p>
        </div>

        <p className='mt-6 text-center text-xs text-slate-400 uppercase tracking-wider'>
          {t('Login.p2')}
        </p>
      </div>
    </div>
  );
};

export default Login;
