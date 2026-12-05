import { useTranslation } from 'react-i18next';

import DropdownSelect from '@/components/ui/DropdownSelect';
import {
  GROUPS_SORT_OPTIONS,
  GROUPS_STATUS_FILTERS,
} from '@/features/admin/config/groupsPageConfig';
import type { TeacherFilterOption } from '@/features/admin/lib/groupsList';
import type { GroupsSort, GroupsStatusFilter, GroupsTeacherFilter } from '@/types/admin';
import { btnSecondary, card, muted } from '@/styles/theme';

export interface GroupsFiltersBarProps {
  statusFilter: GroupsStatusFilter;
  onStatusFilterChange: (value: GroupsStatusFilter) => void;
  teacherFilter: GroupsTeacherFilter;
  onTeacherFilterChange: (value: GroupsTeacherFilter) => void;
  teacherOptions: TeacherFilterOption[];
  sort: GroupsSort;
  onSortChange: (value: GroupsSort) => void;
  resultCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export default function GroupsFiltersBar(props: GroupsFiltersBarProps) {
  const {
    statusFilter,
    onStatusFilterChange,
    teacherFilter,
    onTeacherFilterChange,
    teacherOptions,
    sort,
    onSortChange,
    resultCount,
    totalCount,
    hasActiveFilters,
    onClearFilters,
  } = props;
  const { t } = useTranslation();

  const teacherSelectOptions = teacherOptions.map((teacher) => ({
    value: teacher.id,
    label: teacher.name,
  }));

  const sortSelectOptions = GROUPS_SORT_OPTIONS.map((option) => ({
    value: option,
    label: t(`GroupsTab.sort.${option}`),
  }));

  return (
    <div className={`${card} p-4`}>
      <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
        <div className='flex flex-wrap gap-2'>
          {GROUPS_STATUS_FILTERS.map((option) => {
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
                {t(`GroupsTab.filters.${option}`)}
              </button>
            );
          })}
        </div>

        <div className='flex flex-wrap items-center gap-3'>
          <span className={`text-xs font-medium ${muted}`}>
            {t('GroupsTab.filters.results', { count: resultCount, total: totalCount })}
          </span>
          {hasActiveFilters ? (
            <button type='button' onClick={onClearFilters} className={`${btnSecondary} text-xs`}>
              {t('GroupsTab.filters.clear')}
            </button>
          ) : null}
        </div>
      </div>

      <div className='mt-3 grid gap-3 md:grid-cols-2'>
        {/* teachers filter */}
        <DropdownSelect
          label={t('GroupsTab.filters.teacher')}
          value={teacherFilter === 'all' ? '' : teacherFilter}
          onChange={(value) => onTeacherFilterChange(value === '' ? 'all' : value)}
          options={teacherSelectOptions}
          placeholder={t('GroupsTab.filters.allTeachers')}
          clearable
          fullWidth
        />
        {/* sort options filter */}
        <DropdownSelect
          label={t('GroupsTab.filters.sort')}
          value={sort}
          onChange={(value) => onSortChange(value as GroupsSort)}
          options={sortSelectOptions}
          placeholder={t('GroupsTab.filters.sort')}
          clearable
          fullWidth
        />
      </div>
    </div>
  );
}
