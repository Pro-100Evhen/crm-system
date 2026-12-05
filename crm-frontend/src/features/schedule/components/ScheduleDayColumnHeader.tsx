import { format } from 'date-fns';
import type { Locale } from 'date-fns';
import type { HeaderProps } from 'react-big-calendar';

import { useScheduleCalendarCulture } from '@/features/schedule/hooks/useScheduleCalendarCulture';

function WeekDayColumnHeader({ date, locale }: { date: Date; locale: Locale }) {
  return (
    <div className='schedule-day-column-header flex w-full min-h-[3.75rem] flex-col items-center justify-center gap-0.5 py-2'>
      <span className='text-center text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-blue-400'>
        {format(date, 'EEEEEE', { locale })}
      </span>
      <span className='text-lg font-bold leading-none tabular-nums text-[var(--color-text-primary)]'>
        {format(date, 'd', { locale })}
      </span>
    </div>
  );
}

export default function ScheduleDayColumnHeader({ date, label }: HeaderProps) {
  const { locale } = useScheduleCalendarCulture();
  const labelText = String(label ?? '');

  if (/\d/.test(labelText)) {
    return <WeekDayColumnHeader date={date} locale={locale} />;
  }

  return (
    <span className='text-center text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-blue-400'>
      {labelText}
    </span>
  );
}
