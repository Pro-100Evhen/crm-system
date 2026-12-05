import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { btnSecondary, muted, textSecondary } from '@/styles/theme';

interface ListPaginationProps {
  page: number;
  lastPage: number;
  total: number;
  from: number;
  to: number;
  onPageChange: (page: number) => void;
}

export default function ListPagination({
  page,
  lastPage,
  total,
  from,
  to,
  onPageChange,
}: ListPaginationProps) {
  const { t } = useTranslation();

  if (total === 0) {
    return null;
  }

  return (
    <div className='flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-3'>
      <p className={`text-xs ${muted}`}>{t('common.paginationRange', { from, to, total })}</p>

      {lastPage > 1 ? (
        <div className='flex items-center gap-1.5'>
          <button
            type='button'
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label={t('common.paginationPrev')}
            className={`${btnSecondary} h-8 px-2 disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <ChevronLeft size={14} />
          </button>
          <span className={`min-w-[5.5rem] text-center text-xs font-medium ${textSecondary}`}>
            {t('common.paginationPage', { page, lastPage })}
          </span>
          <button
            type='button'
            disabled={page >= lastPage}
            onClick={() => onPageChange(page + 1)}
            aria-label={t('common.paginationNext')}
            className={`${btnSecondary} h-8 px-2 disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
