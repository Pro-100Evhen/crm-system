import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/context/ThemeContext';

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useTranslation();

  return (
    <button
      type='button'
      onClick={toggleTheme}
      role='switch'
      aria-checked={isDark}
      aria-label={isDark ? t('Theme.switchToLight') : t('Theme.switchToDark')}
      className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-hover-surface)]'
    >
      {isDark ? (
        <Sun size={18} className='text-amber-500 dark:text-amber-300' />
      ) : (
        <Moon size={18} className='text-[var(--color-text-muted)]' />
      )}
    </button>
  );
}
