import type { ProfitCustomRangeLabels } from '@/features/admin/lib/profitPageLabels';
import type { ProfitPeriod } from '@/types/profitAnalytics';
import { PROFIT_PERIODS } from '@/utils/profitPeriod';
import { card } from '@/styles/theme';

interface ProfitPeriodFilterProps {
  period: ProfitPeriod;
  onPeriodChange: (period: ProfitPeriod) => void;
  customFrom: string;
  customTo: string;
  onCustomFromChange: (value: string) => void;
  onCustomToChange: (value: string) => void;
  onShift: (direction: -1 | 1) => void;
  onResetPeriod: () => void;
  periodLabel: string;
  labels: Record<ProfitPeriod, string>;
  customRangeLabels: ProfitCustomRangeLabels;
  currentPeriodLabel: string;
}

export default function ProfitPeriodFilter({
  period,
  onPeriodChange,
  customFrom,
  customTo,
  onCustomFromChange,
  onCustomToChange,
  onShift,
  onResetPeriod,
  periodLabel,
  labels,
  customRangeLabels,
  currentPeriodLabel,
}: ProfitPeriodFilterProps) {
  return (
    <div className={`${card} space-y-4 p-4`}>
      <div className='flex flex-wrap gap-2'>
        {PROFIT_PERIODS.map((item) => (
          <button
            key={item}
            type='button'
            onClick={() => onPeriodChange(item)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              period === item
                ? 'bg-blue-600 text-white dark:bg-blue-500'
                : 'bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:bg-[var(--color-hover-surface)]'
            }`}
          >
            {labels[item]}
          </button>
        ))}
      </div>

      {period === 'custom' ? (
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='block text-xs font-medium text-slate-600'>
            {customRangeLabels.from}
            <input
              type='date'
              value={customFrom}
              onChange={(event) => onCustomFromChange(event.target.value)}
              className='mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm'
            />
          </label>
          <label className='block text-xs font-medium text-slate-600'>
            {customRangeLabels.to}
            <input
              type='date'
              value={customTo}
              onChange={(event) => onCustomToChange(event.target.value)}
              className='mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm'
            />
          </label>
        </div>
      ) : (
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <p className='text-sm font-medium text-slate-800'>{periodLabel}</p>
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={() => onShift(-1)}
              className='rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50'
            >
              ←
            </button>
            <button
              type='button'
              onClick={onResetPeriod}
              title={currentPeriodLabel}
              className='rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50'
            >
              {currentPeriodLabel}
            </button>
            <button
              type='button'
              onClick={() => onShift(1)}
              className='rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50'
            >
              →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
