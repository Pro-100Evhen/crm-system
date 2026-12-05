import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface TeacherScheduleHeaderProps {
  isFetching: boolean;
  isLoading: boolean;
  onRefresh: () => void;
}

export default function TeacherScheduleHeader({
  isFetching,
  isLoading,
  onRefresh,
}: TeacherScheduleHeaderProps) {
  const { t } = useTranslation();
  const showUpdating = isFetching && !isLoading;
  const refreshIconClassName = isFetching ? 'animate-spin' : undefined;

  return (
    <header className='mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
      <div>
        <p className='mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400'>
          {t('TeacherSchedule.title')}
        </p>
        <h1 className='text-2xl font-bold text-slate-900 dark:text-slate-50'>
          {t('Teacher.scheduleLink')}
        </h1>
      </div>
      <div className='flex items-center gap-2'>
        {showUpdating ? (
          <span className='text-xs text-slate-500 dark:text-slate-400'>{t('common.updating')}</span>
        ) : null}
        <button
          type='button'
          onClick={onRefresh}
          className='rounded-lg border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
          aria-label={t('common.refresh')}
        >
          <RefreshCw size={18} className={refreshIconClassName} />
        </button>
      </div>
    </header>
  );
}
