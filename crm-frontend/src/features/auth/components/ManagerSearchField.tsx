import { useEffect, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { searchRegistrationManagers } from '@/api/register';
import type { RegisterManagerOption } from '@/types/register';
import { btnSecondary, input } from '@/styles/theme';

interface ManagerSearchFieldProps {
  selectedManager: RegisterManagerOption | null;
  onChange: (manager: RegisterManagerOption | null) => void;
  required?: boolean;
}

export default function ManagerSearchField({
  selectedManager,
  onChange,
  required = false,
}: ManagerSearchFieldProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RegisterManagerOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const managers = await searchRegistrationManagers(trimmed);
        setResults(managers.filter((manager) => manager.id !== selectedManager?.id));
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [query, selectedManager?.id]);

  return (
    <div className='space-y-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/60 p-4'>
      <div>
        <h3 className='text-sm font-semibold text-[var(--color-text-primary)]'>
          {t('Register.managerTitle')}
          {required ? <span className='text-red-500'> *</span> : null}
        </h3>
        <p className='mt-1 text-xs text-[var(--color-text-muted)]'>{t('Register.managerHint')}</p>
      </div>

      {selectedManager ? (
        <div className='flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 dark:border-blue-400/30 dark:bg-blue-500/10'>
          <div className='min-w-0'>
            <p className='truncate text-sm font-semibold text-blue-900 dark:text-blue-100'>
              {selectedManager.name}
            </p>
            <p className='text-xs text-blue-700 dark:text-blue-200'>
              {t('Register.managerAbbreviation', { value: selectedManager.abbreviation })}
            </p>
          </div>
          <button
            type='button'
            onClick={() => onChange(null)}
            className={`${btnSecondary} px-2 py-1 text-xs`}
            aria-label={t('Register.managerClear')}
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <div className='relative'>
          <Search
            size={16}
            className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]'
          />
          <input
            className={`${input} pl-9`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('Register.managerSearchPlaceholder')}
          />
          {loading ? (
            <Loader2
              size={16}
              className='absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[var(--color-text-muted)]'
            />
          ) : null}
          {results.length > 0 ? (
            <ul className='absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] shadow-lg'>
              {results.map((manager) => (
                <li key={manager.id}>
                  <button
                    type='button'
                    onClick={() => {
                      onChange(manager);
                      setQuery('');
                      setResults([]);
                    }}
                    className='flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-[var(--color-surface-muted)]'
                  >
                    <span className='truncate font-medium'>{manager.name}</span>
                    <span className='shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700 dark:bg-blue-500/20 dark:text-blue-200'>
                      {manager.abbreviation}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  );
}
