import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { btnPrimary, inputSearch, pageSubtitle, pageTitle } from '@/styles/theme';

interface AdminPageHeaderProps {
  title: string;
  subtitle?: string;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  action?: ReactNode;
}

export default function AdminPageHeader({
  title,
  subtitle,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  action,
}: AdminPageHeaderProps) {
  const { t } = useTranslation();
  const resolvedSearchPlaceholder = searchPlaceholder ?? t('common.search');
  const showSearch = onSearchChange !== undefined && searchQuery !== undefined;

  return (
    <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
      <div>
        <h3 className={pageTitle}>{title}</h3>
        {subtitle ? <p className={pageSubtitle}>{subtitle}</p> : null}
      </div>

      <div className='flex flex-wrap items-center justify-end gap-3'>
        {showSearch ? (
          <div className='relative w-full sm:w-72'>
            <Search
              className='absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]'
              size={16}
            />
            <input
              type='search'
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={resolvedSearchPlaceholder}
              className={inputSearch}
            />
          </div>
        ) : null}
        {action}
      </div>
    </div>
  );
}

export function AdminPrimaryAction({
  onClick,
  children,
  icon,
}: {
  onClick?: () => void;
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <button type='button' onClick={onClick} className={`${btnPrimary} whitespace-nowrap text-xs`}>
      {icon}
      {children}
    </button>
  );
}
