import { useMemo } from 'react';
import { getScheduleLegendItems } from '@/utils/scheduleDisplay';

export default function ScheduleStatusLegend() {
  const legendItems = useMemo(() => getScheduleLegendItems(), []);

  return (
    <div className='flex flex-wrap gap-x-4 gap-y-2'>
      {legendItems.map((item) => (
        <span
          key={item.status}
          className='inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'
        >
          <span
            className='h-2.5 w-2.5 shrink-0 rounded-full'
            style={{ backgroundColor: item.color }}
            aria-hidden
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}
