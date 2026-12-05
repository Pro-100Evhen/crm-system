import { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Home, MapPinOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { TranslateBtn } from '@/components/TranslateBtn';
import LoadingCrossfade from '@/components/ui/LoadingCrossfade';
import TopProgressBar from '@/components/ui/TopProgressBar';
import { SkeletonLayout } from '@/components/ui/SkeletonLayouts';
import { useLoadingReveal, SECTION_ENTRY_DELAY_MS } from '@/hooks/useLoadingReveal';
import { btnPrimary, btnSecondary, card, page } from '@/styles/theme';

interface NotFoundLocationState {
  from?: string;
}

export default function NotFoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const reveal = useLoadingReveal(false, SECTION_ENTRY_DELAY_MS, { startWithLoading: true });

  const requestedPath = useMemo(() => {
    const state = location.state as NotFoundLocationState | null;
    const candidate = state?.from ?? location.pathname;
    if (candidate === '/404') return null;
    return candidate;
  }, [location.pathname, location.state]);

  const homeTarget = isAuthenticated ? '/' : '/login';

  return (
    <div className={page}>
      <TopProgressBar visible={reveal.showProgressBar} complete={reveal.progressComplete} fixed />

      <LoadingCrossfade
        showSkeleton={reveal.showSkeleton}
        skeletonVisible={reveal.skeletonVisible}
        mountContent={reveal.mountContent}
        contentVisible={reveal.contentVisible}
        skeleton={<SkeletonLayout variant='not-found' />}
        className='min-h-screen w-full'
        variant='shell'
      >
        <div className='min-h-screen flex items-center justify-center px-4 py-12'>
          <div className='w-full max-w-lg'>
            <div className={`${card} p-8 md:p-10 relative`}>
              <div className='absolute top-4 right-4'>
                <TranslateBtn />
              </div>

              <div className='text-center mb-8'>
                <div className='w-14 h-14 rounded-xl bg-blue-600 flex items-center justify-center mx-auto mb-5 shadow-sm'>
                  <MapPinOff size={26} className='text-white' strokeWidth={1.75} />
                </div>
                <p className='text-6xl font-black tracking-tight text-slate-200 select-none mb-2'>
                  {t('NotFound.code')}
                </p>
                <h1 className='text-2xl font-bold text-slate-900 mb-2'>{t('NotFound.title')}</h1>
                <p className='text-sm text-slate-500 max-w-sm mx-auto'>
                  {t('NotFound.description')}
                </p>
              </div>

              {requestedPath ? (
                <div className='mb-8 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left'>
                  <p className='text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1'>
                    {t('NotFound.pathLabel')}
                  </p>
                  <code className='block text-sm font-mono text-slate-700 break-all'>
                    {requestedPath}
                  </code>
                </div>
              ) : null}

              <div className='flex flex-col sm:flex-row gap-3'>
                <Link to={homeTarget} className={`${btnPrimary} flex-1 py-3`}>
                  <Home size={18} />
                  {isAuthenticated ? t('NotFound.goHome') : t('NotFound.goLogin')}
                </Link>
                <button
                  type='button'
                  onClick={() => navigate(-1)}
                  className={`${btnSecondary} flex-1 py-3`}
                >
                  <ArrowLeft size={18} />
                  {t('NotFound.goBack')}
                </button>
              </div>

              {!isAuthenticated ? (
                <p className='mt-6 text-center text-sm text-slate-500'>
                  {t('NotFound.haveAccount')}{' '}
                  <Link to='/login' className='font-semibold text-blue-600 hover:text-blue-700'>
                    {t('NotFound.signIn')}
                  </Link>
                </p>
              ) : null}
            </div>

            <p className='mt-6 text-center text-xs text-slate-400 uppercase tracking-wider'>
              CRM LMS
            </p>
          </div>
        </div>
      </LoadingCrossfade>
    </div>
  );
}
