import { useTranslation } from 'react-i18next';

export default function ScheduleTimeGutterHeader() {
  const { t } = useTranslation();

  return (
    <span className='flex h-full min-h-[3.75rem] w-full items-center justify-center text-[10px] font-bold uppercase tracking-widest text-slate-600'>
      {t('Schedule.calendar.timeGutter')}
    </span>
  );
}
