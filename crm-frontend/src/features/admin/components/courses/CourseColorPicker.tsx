import { useTranslation } from 'react-i18next';

import { textSecondary } from '@/styles/theme';

import { COURSE_COLOR_OPTIONS } from '@/features/admin/config/coursesPageConfig';
import { normalizeCourseColor } from '@/features/admin/lib/courseColor';

interface CourseColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export default function CourseColorPicker({
  value,
  onChange,
  disabled = false,
  size = 'md',
}: CourseColorPickerProps) {
  const { t } = useTranslation();
  const swatchSize = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';
  const normalizedValue = normalizeCourseColor(value) ?? value;

  const handleCustomColor = (raw: string) => {
    const normalized = normalizeCourseColor(raw);
    if (normalized) {
      onChange(normalized);
    }
  };

  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap gap-2'>
        {COURSE_COLOR_OPTIONS.map((option) => {
          const active = normalizedValue === option.value;

          return (
            <button
              key={option.value}
              type='button'
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={`${swatchSize} rounded-full border-2 transition-transform hover:scale-105 disabled:opacity-50 ${
                active
                  ? 'border-[var(--color-text-primary)] ring-2 ring-[var(--color-text-primary)]/20'
                  : 'border-[var(--color-surface-elevated)] shadow-sm'
              }`}
              style={{ backgroundColor: option.value }}
              aria-label={t(option.labelKey)}
              aria-pressed={active}
            />
          );
        })}
      </div>

      <div className='flex flex-wrap items-center gap-3'>
        <label className={`inline-flex items-center gap-2 text-xs font-medium ${textSecondary}`}>
          <span>{t('CoursesTab.form.customColor')}</span>
          <input
            type='color'
            value={normalizedValue}
            disabled={disabled}
            onChange={(event) => handleCustomColor(event.target.value)}
            className='h-9 w-12 cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-0.5 disabled:opacity-50'
            aria-label={t('CoursesTab.form.customColor')}
          />
        </label>
        <input
          type='text'
          value={normalizedValue}
          disabled={disabled}
          onChange={(event) => handleCustomColor(event.target.value)}
          placeholder='#3B82F6'
          className={`w-28 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-2 py-1.5 font-mono text-xs ${textSecondary} disabled:opacity-50`}
          aria-label={t('CoursesTab.form.customColorHex')}
        />
      </div>
    </div>
  );
}
