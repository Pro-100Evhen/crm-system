import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Inbox } from 'lucide-react';
import { emptyState, muted, textPrimary } from '@/styles/theme';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
}

export default function EmptyState({ title, description, icon }: EmptyStateProps) {
  const { t } = useTranslation();
  const resolvedTitle = title ?? t('common.emptyTitle');
  const resolvedDescription = description ?? t('common.emptyDescription');

  return (
    <div className={emptyState}>
      <div className='mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]'>
        {icon ?? <Inbox size={24} strokeWidth={1.5} />}
      </div>
      <p className={`text-sm font-semibold ${textPrimary}`}>{resolvedTitle}</p>
      <p className={`mt-1.5 max-w-sm text-sm ${muted}`}>{resolvedDescription}</p>
    </div>
  );
}
