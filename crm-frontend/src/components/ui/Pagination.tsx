import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { btnSecondary, muted, panelInset, textPrimary, textSecondary } from '@/styles/theme';

interface PaginationProps {
  page: number;
  lastPage: number;
  total?: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
  totalLabel?: string;
  rangeLabel?: string;
  pageLabel?: string;
  /** Show footer even when there is only one page (useful to display total count). */
  showWhenSinglePage?: boolean;
}

export default function Pagination({
  page,
  lastPage,
  total,
  loading = false,
  onPageChange,
  totalLabel,
  rangeLabel,
  pageLabel,
  showWhenSinglePage = false,
}: PaginationProps) {
  const { t } = useTranslation();
  const resolvedTotalLabel = totalLabel ?? t('common.paginationTotal');
  const resolvedPageLabel =
    pageLabel ?? t('common.paginationPage', { page, lastPage: Math.max(lastPage, 1) });

  const hasMultiplePages = lastPage > 1;
  const hasTotal = total != null && total > 0;

  if (!hasMultiplePages && !showWhenSinglePage) {
    return null;
  }

  if (!hasMultiplePages && showWhenSinglePage && !hasTotal) {
    return null;
  }

  return (
    <div
      className={`flex flex-col gap-3 border-t border-[var(--color-border-subtle)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${panelInset}`}
    >
      <div className='space-y-1'>
        {hasTotal ? (
          <p className={`text-sm ${muted}`}>
            {resolvedTotalLabel}: <span className={`font-semibold ${textPrimary}`}>{total}</span>
          </p>
        ) : null}
        {rangeLabel ? <p className={`text-xs ${muted}`}>{rangeLabel}</p> : null}
      </div>

      {hasMultiplePages ? (
        <div className='flex items-center justify-between gap-2 sm:justify-end'>
          <button
            type='button'
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
            aria-label={t('common.paginationPrev')}
            className={`${btnSecondary} h-9 gap-1.5 px-3 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto`}
          >
            <ChevronLeft size={16} />
            <span className='hidden sm:inline'>{t('common.back')}</span>
          </button>

          <span
            className={`min-w-[7rem] px-2 text-center text-sm font-medium ${textSecondary}`}
            aria-live='polite'
          >
            {resolvedPageLabel}
          </span>

          <button
            type='button'
            disabled={page >= lastPage || loading}
            onClick={() => onPageChange(page + 1)}
            aria-label={t('common.paginationNext')}
            className={`${btnSecondary} h-9 gap-1.5 px-3 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto`}
          >
            <span className='hidden sm:inline'>{t('common.next')}</span>
            <ChevronRight size={16} />
          </button>
        </div>
      ) : (
        <p className={`text-xs ${muted}`}>{resolvedPageLabel}</p>
      )}
    </div>
  );
}
