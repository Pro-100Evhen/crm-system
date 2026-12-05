import { ChevronDown, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import Collapsible from '@/components/ui/Collapsible';
import Select from '@/components/ui/Select';
import type { SelectOption } from '@/components/ui/Select';
import ScheduleSearchFilters from '@/features/schedule/components/ScheduleSearchFilters';
import ScheduleStatusLegend from '@/features/schedule/components/ScheduleStatusLegend';
import type { ScheduleLessonSearchFilters } from '@/utils/scheduleLessonFilters';
import { badge, card, panelInset, textMutedSm, textSecondary } from '@/styles/theme';

interface ScheduleFilterSectionProps {
  groupFilter: number | '';
  teacherFilter: number | '';
  onGroupFilterChange: (value: number | '') => void;
  onTeacherFilterChange: (value: number | '') => void;
  groupFilterOptions: SelectOption<number>[];
  teacherFilterOptions: SelectOption<number>[];
  filtersDisabled: boolean;
  lessonCountLabel: string;
  hasAnyFilter: boolean;
  onClearAllFilters: () => void;
  advancedOpen: boolean;
  onAdvancedOpenChange: (open: boolean) => void;
  hasAdvancedSearch: boolean;
  searchFilters: ScheduleLessonSearchFilters;
  onSearchFiltersChange: (filters: ScheduleLessonSearchFilters) => void;
}

export default function ScheduleFilterSection({
  groupFilter,
  teacherFilter,
  onGroupFilterChange,
  onTeacherFilterChange,
  groupFilterOptions,
  teacherFilterOptions,
  filtersDisabled,
  lessonCountLabel,
  hasAnyFilter,
  onClearAllFilters,
  advancedOpen,
  onAdvancedOpenChange,
  hasAdvancedSearch,
  searchFilters,
  onSearchFiltersChange,
}: ScheduleFilterSectionProps) {
  const { t } = useTranslation();

  return (
    <section className={`overflow-visible rounded-2xl ${card}`}>
      <div className='border-b border-[var(--color-border-subtle)] p-4 md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
          <div className='grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:max-w-xl'>
            <Select
              id='schedule-group-filter'
              label={t('Schedule.filters.group')}
              placeholder={t('Schedule.filters.allGroups')}
              value={groupFilter}
              onChange={onGroupFilterChange}
              options={groupFilterOptions}
              disabled={filtersDisabled}
            />
            <Select
              id='schedule-teacher-filter'
              label={t('Schedule.filters.teacher')}
              placeholder={t('Schedule.filters.allTeachers')}
              value={teacherFilter}
              onChange={onTeacherFilterChange}
              options={teacherFilterOptions}
              disabled={filtersDisabled}
            />
          </div>

          <div className='flex flex-wrap items-center gap-2 lg:justify-end'>
            <span className={`rounded-full border ${badge} px-3 py-1 text-xs font-medium`}>
              {lessonCountLabel}
            </span>
            {hasAnyFilter ? (
              <button
                type='button'
                onClick={onClearAllFilters}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold ${textMutedSm} transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]`}
              >
                <X size={14} />
                {t('Schedule.filters.clearAll')}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className='px-4 pb-4 md:px-5 md:pb-5'>
        <div
          className={`overflow-hidden rounded-xl border border-[var(--color-border)] ${panelInset}`}
        >
          <div
            className={`flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-4 ${
              advancedOpen ? 'border-b border-[var(--color-border)]' : ''
            }`}
          >
            <button
              type='button'
              onClick={() => onAdvancedOpenChange(!advancedOpen)}
              aria-expanded={advancedOpen}
              className={`inline-flex items-center gap-2 text-sm font-semibold ${textSecondary} transition-colors hover:text-blue-600 dark:hover:text-blue-400`}
            >
              <ChevronDown
                size={16}
                className={`${textMutedSm} transition-transform ${advancedOpen ? 'rotate-180' : ''}`}
              />
              {t('Schedule.filters.advancedSearch')}
              {hasAdvancedSearch ? (
                <span className='rounded-full bg-[var(--color-accent-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700 dark:text-blue-300'>
                  {t('Schedule.filters.active')}
                </span>
              ) : null}
            </button>

            <ScheduleStatusLegend />
          </div>

          <Collapsible open={advancedOpen}>
            <ScheduleSearchFilters
              embedded
              filters={searchFilters}
              onChange={onSearchFiltersChange}
            />
          </Collapsible>
        </div>
      </div>
    </section>
  );
}
