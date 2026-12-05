import { useTranslation } from 'react-i18next';

import DropdownSelect from '@/components/ui/DropdownSelect';
import type { TeachersFilter, TeachersSort } from '@/types/admin';
import { card, muted, textSecondary } from '@/styles/theme';

interface TeachersFiltersBarProps {
  groupFilter: TeachersFilter;
  onGroupFilterChange: (value: TeachersFilter) => void;
  sort: TeachersSort;
  onSortChange: (value: TeachersSort) => void;
  resultCount: number;
}

const FILTER_OPTIONS: TeachersFilter[] = ['all', 'withGroups', 'withoutGroups'];
const SORT_OPTIONS: TeachersSort[] = ['name', 'nameDesc', 'groupsDesc', 'loadDesc', 'hoursDesc'];

export default function TeachersFiltersBar({
  groupFilter,
  onGroupFilterChange,
  sort,
  onSortChange,
  resultCount,
}: TeachersFiltersBarProps) {
  const { t } = useTranslation();

  const sortSelectOptions = SORT_OPTIONS.map((option) => ({
    value: option,
    label: t(`TeachersTab.sort.${option}`),
  }));

  return (
    <div
      className={`${card} flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between`}
    >
      <div className='flex flex-wrap gap-2'>
        {FILTER_OPTIONS.map((option) => {
          const active = groupFilter === option;
          return (
            <button
              key={option}
              type='button'
              onClick={() => onGroupFilterChange(option)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-blue-600 text-white shadow-sm dark:bg-blue-500'
                  : 'bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] hover:bg-[var(--color-hover-surface)]'
              }`}
            >
              {t(`TeachersTab.filters.${option}`)}
            </button>
          );
        })}
      </div>

      <div className='flex flex-wrap items-center gap-3'>
        <span className={`text-xs font-medium ${muted}`}>
          {t('TeachersTab.filters.results', { count: resultCount })}
        </span>
        <label className={`flex items-center gap-2 text-xs font-medium ${textSecondary}`}>
          {t('TeachersTab.filters.sort')}
          <DropdownSelect
            value={sort}
            onChange={(value) => onSortChange(value as TeachersSort)}
            options={sortSelectOptions}
            clearable={false}
            fullWidth={false}
            triggerClassName='min-w-[12rem] py-1.5 text-xs font-semibold'
          />
        </label>
      </div>
    </div>
  );
}
