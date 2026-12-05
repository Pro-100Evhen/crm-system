import { useId, useMemo } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { input, label, muted } from '@/styles/theme';

interface CreatableOptionFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  placeholder?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  onRemoveSuggestion?: (value: string) => void;
}

export default function CreatableOptionField({
  id,
  label: fieldLabel,
  value,
  onChange,
  suggestions,
  placeholder,
  hint,
  error,
  disabled = false,
  onRemoveSuggestion,
}: CreatableOptionFieldProps) {
  const { t } = useTranslation();
  const listId = useId();
  const quickOptions = useMemo(
    () => [...new Set(suggestions.map((item) => item.trim()).filter(Boolean))],
    [suggestions],
  );

  return (
    <div>
      <label htmlFor={id} className={label}>
        {fieldLabel}
      </label>
      <div className='relative'>
        <input
          id={id}
          list={listId}
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={`${input} ${value ? 'pr-9' : ''}`}
        />
        {value ? (
          <button
            type='button'
            disabled={disabled}
            onClick={() => onChange('')}
            className='absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-secondary)]'
            aria-label={t('CoursesTab.form.clearField')}
          >
            <X size={14} />
          </button>
        ) : null}
      </div>
      <datalist id={listId}>
        {quickOptions.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>
      {quickOptions.length > 0 ? (
        <div className='mt-2 flex flex-wrap gap-1.5'>
          {quickOptions.map((option) => {
            const active = value.trim() === option;

            return (
              <span
                key={option}
                className={`inline-flex items-center gap-1 rounded-full border text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]'
                }`}
              >
                <button
                  type='button'
                  disabled={disabled}
                  onClick={() => onChange(option)}
                  className='px-2.5 py-1'
                >
                  {option}
                </button>
                {onRemoveSuggestion ? (
                  <button
                    type='button'
                    disabled={disabled}
                    onClick={() => onRemoveSuggestion(option)}
                    className='mr-1 rounded-full p-0.5 text-[var(--color-text-muted)] transition-colors hover:bg-black/5 hover:text-red-600 dark:hover:bg-white/10 dark:hover:text-red-400'
                    aria-label={t('CoursesTab.form.removeSuggestion', { value: option })}
                  >
                    <X size={12} />
                  </button>
                ) : null}
              </span>
            );
          })}
        </div>
      ) : null}
      {hint ? <p className={`mt-1 text-xs ${muted}`}>{hint}</p> : null}
      {error ? <p className='mt-1 text-xs text-red-600 dark:text-red-400'>{error}</p> : null}
    </div>
  );
}
