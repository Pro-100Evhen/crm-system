import { Briefcase, ChevronRight, LogIn, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TranslateBtn } from '@/components/TranslateBtn';
import { ThemeToggle } from '@/components/ThemeToggle';
import EmptyState from '@/components/EmptyState';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { REGISTRATION_ENABLED } from '@/config/env';
import { usePublishedVacancies } from '@/hooks/queries/usePublishedVacancies';
import {
  btnPrimary,
  btnSecondary,
  card,
  muted,
  page,
  pageSubtitle,
  pageTitle,
} from '@/styles/theme';

export default function CareersPage() {
  const { t } = useTranslation();
  const { data: vacancies = [], isLoading, isError } = usePublishedVacancies();

  return (
    <div className={`${page} min-h-screen px-4 py-10`}>
      <div className='mx-auto max-w-3xl'>
        <div className='mb-8 flex items-start justify-between gap-4'>
          <div>
            <h1 className={`flex items-center gap-2 ${pageTitle}`}>
              <Briefcase className='text-blue-600 dark:text-blue-400' />
              {t('Careers.title')}
            </h1>
            <p className={pageSubtitle}>{t('Careers.subtitle')}</p>
          </div>
          <div className='flex items-center gap-2'>
            <ThemeToggle />
            <TranslateBtn />
          </div>
        </div>

        {isLoading ? <SkeletonLayout variant='admin-table' /> : null}

        {isError ? (
          <div className={`${card} p-6 text-sm text-red-600`}>{t('Careers.loadFailed')}</div>
        ) : null}

        {!isLoading && !isError && vacancies.length === 0 ? (
          <EmptyState title={t('Careers.emptyTitle')} description={t('Careers.emptyDescription')} />
        ) : null}

        <div className='space-y-4'>
          {vacancies.map((vacancy) => (
            <article key={vacancy.id} className={`${card} p-6`}>
              <h2 className='text-lg font-semibold text-[var(--color-text-primary)]'>
                {vacancy.title}
              </h2>
              <p className={`mt-2 line-clamp-3 text-sm whitespace-pre-wrap ${muted}`}>
                {vacancy.description}
              </p>
              {vacancy.requirements ? (
                <p className={`mt-3 text-xs ${muted}`}>
                  <span className='font-semibold text-[var(--color-text-secondary)]'>
                    {t('Careers.requirements')}:
                  </span>{' '}
                  {vacancy.requirements.split('\n')[0]}
                  {vacancy.requirements.includes('\n') ? '…' : ''}
                </p>
              ) : null}
              <Link
                to={`/careers/${vacancy.id}/apply`}
                className={`${btnPrimary} mt-5 inline-flex text-sm`}
              >
                {t('Careers.apply')}
                <ChevronRight size={16} />
              </Link>
            </article>
          ))}
        </div>

        <div className='mt-10 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-4'>
          <p className='text-sm text-[var(--color-text-secondary)]'>{t('Careers.authHint')}</p>
          <div className='mt-3 flex flex-col gap-2 sm:flex-row'>
            <Link
              to='/login'
              className={`${btnSecondary} inline-flex flex-1 justify-center text-sm`}
            >
              <LogIn size={16} />
              {t('Careers.backToLogin')}
            </Link>
            {REGISTRATION_ENABLED ? (
              <Link
                to='/register'
                className={`${btnSecondary} inline-flex flex-1 justify-center text-sm`}
              >
                <ShieldCheck size={16} />
                {t('Careers.backToRegister')}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
