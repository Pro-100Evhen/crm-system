import { useTranslation } from 'react-i18next';

import {
  COURSES_SORT_OPTIONS,
  COURSES_STATUS_FILTERS,
} from '@/features/admin/config/coursesPageConfig';
import type { CoursesSort, CoursesStatusFilter } from '@/types/courses';
import { btnSecondary, card, muted } from '@/styles/theme';
import DropdownSelect from '@/components/ui/DropdownSelect';

export interface CoursesFiltersProps {
  statusFilter: CoursesStatusFilter;
  onStatusFilterChange: (value: CoursesStatusFilter) => void;
  sort: CoursesSort;
  onSortChange: (value: CoursesSort) => void;
  resultCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export default function CoursesFilters(props: CoursesFiltersProps) {
  const {
    statusFilter,
    onStatusFilterChange,
    sort,
    onSortChange,
    resultCount,
    totalCount,
    hasActiveFilters,
    onClearFilters,
  } = props;
  const { t } = useTranslation();

  const sortSelectOptions = COURSES_SORT_OPTIONS.map((option) => ({
    value: option,
    label: t(`CoursesTab.sort.${option}`),
  }));

  return (
    <div className={`${card} p-4`}>
      <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
        <div className='flex flex-wrap gap-2'>
          {COURSES_STATUS_FILTERS.map((option) => {
            const active = statusFilter === option;
            return (
              <button
                key={option}
                type='button'
                onClick={() => onStatusFilterChange(option)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm dark:bg-blue-500'
                    : 'bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:bg-[var(--color-hover-surface)]'
                }`}
              >
                {t(`CoursesTab.filters.${option}`)}
              </button>
            );
          })}
        </div>

        <div className='flex flex-wrap items-center gap-3'>
          <span className={`text-xs font-medium ${muted}`}>
            {t('CoursesTab.filters.results', { count: resultCount, total: totalCount })}
          </span>
          {hasActiveFilters ? (
            <button type='button' onClick={onClearFilters} className={`${btnSecondary} text-xs`}>
              {t('CoursesTab.filters.clear')}
            </button>
          ) : null}
        </div>
      </div>

      {/* <label className={`flex flex-col gap-1.5 text-xs font-medium ${textSecondary}`}>
        {t('CoursesTab.filters.sort')} */}
      {/* <select
          value={sort}
          onChange={(event) => onSortChange(event.target.value as CoursesSort)}
          className={CRM_SELECT_CLASS}
        >
          {COURSES_SORT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {t(`CoursesTab.sort.${option}`)}
            </option>
          ))}
        </select> */}
      <DropdownSelect
        className='mt-3'
        label={t('CoursesTab.filters.sort')}
        value={sort}
        onChange={(value) => onSortChange(value as CoursesSort)}
        options={sortSelectOptions}
        placeholder={t('CoursesTab.filters.sort')}
        clearable
        fullWidth
      />
      {/* </label> */}
    </div>
  );
}
