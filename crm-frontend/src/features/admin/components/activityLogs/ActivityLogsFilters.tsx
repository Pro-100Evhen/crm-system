import { useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import Select from '@/components/ui/Select';
import type {
  ActivityLogEventFilter,
  ActivityLogSubjectFilter,
} from '@/features/admin/config/activityLogsPageConfig';
import { btnSecondary, card, inputSearch, muted } from '@/styles/theme';

export interface ActivityLogsFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  eventFilter: ActivityLogEventFilter;
  onEventFilterChange: (value: ActivityLogEventFilter) => void;
  eventOptions: readonly ActivityLogEventFilter[];
  subjectFilter: ActivityLogSubjectFilter;
  onSubjectFilterChange: (value: ActivityLogSubjectFilter) => void;
  subjectOptions: readonly ActivityLogSubjectFilter[];
  resultCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export default function ActivityLogsFilters(props: ActivityLogsFiltersProps) {
  const {
    search,
    onSearchChange,
    eventFilter,
    onEventFilterChange,
    eventOptions,
    subjectFilter,
    onSubjectFilterChange,
    subjectOptions,
    resultCount,
    hasActiveFilters,
    onClearFilters,
  } = props;
  const { t } = useTranslation();

  const subjectSelectOptions = useMemo(
    () =>
      subjectOptions.map((option) => ({
        value: option,
        label: t(`ActivityLogs.subjects.${option}`),
      })),
    [subjectOptions, t],
  );

  return (
    <div className={`${card} space-y-4 p-4`}>
      <div className='relative'>
        <Search
          size={16}
          className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]'
        />
        <input
          type='search'
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={t('ActivityLogs.searchPlaceholder')}
          className={`${inputSearch} pr-10`}
          aria-label={t('ActivityLogs.searchPlaceholder')}
        />
        {search ? (
          <button
            type='button'
            onClick={() => onSearchChange('')}
            className='absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]'
            aria-label={t('ActivityLogs.clearSearch')}
          >
            <X size={14} />
          </button>
        ) : null}
      </div>

      <div className='flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between'>
        <div className='space-y-3'>
          <div className='flex flex-wrap gap-2'>
            {eventOptions.map((option) => {
              const active = eventFilter === option;
              return (
                <button
                  key={option}
                  type='button'
                  onClick={() => onEventFilterChange(option)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm dark:bg-blue-500'
                      : 'bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:bg-[var(--color-hover-surface)]'
                  }`}
                >
                  {t(`ActivityLogs.events.${option}`)}
                </button>
              );
            })}
          </div>

          <Select<ActivityLogSubjectFilter>
            label={t('ActivityLogs.subjectFilter')}
            value={subjectFilter}
            onChange={(value) => {
              if (value !== '') {
                onSubjectFilterChange(value);
              }
            }}
            options={subjectSelectOptions}
            clearable={false}
            className='max-w-xs'
          />
        </div>

        <div className='flex flex-wrap items-center gap-3'>
          <span className={`text-xs font-medium ${muted}`}>
            {t('ActivityLogs.results', { count: resultCount })}
          </span>
          {hasActiveFilters ? (
            <button type='button' onClick={onClearFilters} className={`${btnSecondary} text-xs`}>
              {t('ActivityLogs.clearFilters')}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
