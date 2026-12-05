import type { ChartDataPoint } from '@/types/dashboard';
import { motionCardIcon } from '@/styles/motion';
import { cardClickable } from '@/styles/theme';

export default function Cards({
  displayData,
  activeTab,
  setActiveTab,
}: {
  displayData: ChartDataPoint[];
  activeTab: string;
  setActiveTab: (id: string) => void;
}) {
  return (
    <div className='grid grid-cols-2 items-stretch gap-4 sm:grid-cols-4'>
      {displayData.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`${cardClickable} relative overflow-hidden p-4 ${
              isActive
                ? 'border-blue-300 bg-blue-50 shadow-md ring-1 ring-blue-200/60 dark:border-blue-400/55 dark:bg-blue-500/20 dark:ring-blue-400/25'
                : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]'
            }`}
          >
            <div className='mb-3 flex items-start justify-between'>
              <div
                className={`${motionCardIcon} rounded-lg p-2 transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'bg-[var(--color-hover-surface)] text-[var(--color-text-muted)] group-hover:bg-blue-500/15 group-hover:text-blue-500 dark:group-hover:text-blue-400'
                }`}
              >
                {item.icon}
              </div>
              {item.change ? (
                <span className='rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300'>
                  {item.change}
                </span>
              ) : null}
            </div>
            <p className='text-[10px] font-bold uppercase tracking-widest text-[var(--color-text-muted)]'>
              {item.label}
            </p>
            <p className='mt-0.5 text-xl font-bold text-[var(--color-text-primary)]'>
              {item.value}
            </p>
          </button>
        );
      })}
    </div>
  );
}
