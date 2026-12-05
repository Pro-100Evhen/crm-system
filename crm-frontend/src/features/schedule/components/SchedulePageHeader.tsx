import { CalendarPlus, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface SchedulePageHeaderProps {
  onRefresh: () => void;
  onCreateLesson?: () => void;
  isRefreshing: boolean;
}

export default function SchedulePageHeader({
  onRefresh,
  onCreateLesson,
  isRefreshing,
}: SchedulePageHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
      <div>
        <h2 className='text-2xl font-bold tracking-tight text-slate-900'>{t('Schedule.title')}</h2>
        <p className='mt-1 text-sm text-slate-500'>{t('Schedule.subtitle')}</p>
      </div>
      <div className='flex flex-wrap gap-2'>
        <button
          type='button'
          onClick={onRefresh}
          disabled={isRefreshing}
          className='inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50'
        >
          <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
          {t('Schedule.refresh')}
        </button>
        {onCreateLesson ? (
          <button
            type='button'
            onClick={onCreateLesson}
            className='inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700'
          >
            <CalendarPlus size={16} />
            {t('Schedule.newLesson')}
          </button>
        ) : null}
      </div>
    </div>
  );
}
