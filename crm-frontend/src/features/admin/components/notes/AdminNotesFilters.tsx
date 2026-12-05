import { Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import Select from '@/components/ui/Select';
import type { AdminNotesScope, AdminNoteType } from '@/types/adminNotes';
import { btnSecondary, inputSearch } from '@/styles/theme';

interface AdminNotesFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  typeFilter: AdminNoteType | 'all';
  onTypeFilterChange: (value: AdminNoteType | 'all') => void;
  scopeFilter: AdminNotesScope;
  onScopeFilterChange: (value: AdminNotesScope) => void;
  pinnedOnly: boolean;
  onPinnedOnlyChange: (value: boolean) => void;
  resultCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export default function AdminNotesFilters({
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  scopeFilter,
  onScopeFilterChange,
  pinnedOnly,
  onPinnedOnlyChange,
  resultCount,
  hasActiveFilters,
  onClearFilters,
}: AdminNotesFiltersProps) {
  const { t } = useTranslation();

  const typeOptions = [
    { value: 'all', label: t('AdminNotes.filters.allTypes') },
    { value: 'reminder', label: t('AdminNotes.types.reminder') },
    { value: 'info', label: t('AdminNotes.types.info') },
    { value: 'task', label: t('AdminNotes.types.task') },
    { value: 'alert', label: t('AdminNotes.types.alert') },
  ];

  const scopeOptions = [
    { value: 'all', label: t('AdminNotes.filters.scopeAll') },
    { value: 'for_me', label: t('AdminNotes.filters.scopeForMe') },
    { value: 'mine', label: t('AdminNotes.filters.scopeMine') },
  ];

  return (
    <div className='space-y-4'>
      <div className='relative'>
        <Search
          size={16}
          className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]'
        />
        <input
          type='search'
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={t('AdminNotes.filters.searchPlaceholder')}
          className={inputSearch}
        />
      </div>

      <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        <Select
          label={t('AdminNotes.filters.type')}
          value={typeFilter}
          onChange={(value) => onTypeFilterChange((value || 'all') as AdminNoteType | 'all')}
          options={typeOptions}
          clearable={false}
        />
        <Select
          label={t('AdminNotes.filters.scope')}
          value={scopeFilter}
          onChange={(value) => onScopeFilterChange((value || 'all') as AdminNotesScope)}
          options={scopeOptions}
          clearable={false}
        />
        <label className='flex items-end gap-2 pb-2 text-sm text-[var(--color-text-secondary)]'>
          <input
            type='checkbox'
            checked={pinnedOnly}
            onChange={(event) => onPinnedOnlyChange(event.target.checked)}
            className='rounded border-[var(--color-border)]'
          />
          {t('AdminNotes.filters.pinnedOnly')}
        </label>
      </div>

      <div className='flex flex-wrap items-center justify-between gap-3'>
        <p className='text-sm text-[var(--color-text-muted)]'>
          {t('AdminNotes.filters.results', { count: resultCount })}
        </p>
        {hasActiveFilters ? (
          <button type='button' onClick={onClearFilters} className={`${btnSecondary} text-xs`}>
            <X size={14} />
            {t('AdminNotes.filters.clear')}
          </button>
        ) : null}
      </div>
    </div>
  );
}
