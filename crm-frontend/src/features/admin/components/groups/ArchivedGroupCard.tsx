import type { Locale } from 'date-fns';
import { format, parseISO } from 'date-fns';
import { ArchiveRestore, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { GroupDeleteButton } from '@/features/admin/components/groups/GroupDeleteConfirmModal';
import { groupStatusClassName, groupStatusLabel } from '@/features/admin/lib/adminFormatters';
import type { ArchivedGroup } from '@/types/admin';

interface ArchivedGroupCardProps {
  group: ArchivedGroup;
  locale?: Locale;
  onRestore: (groupId: number, groupName: string) => void;
  onDelete: (group: ArchivedGroup) => void;
  restoreDisabled?: boolean;
  deleteDisabled?: boolean;
}

export default function ArchivedGroupCard({
  group,
  locale,
  onRestore,
  onDelete,
  restoreDisabled,
  deleteDisabled,
}: ArchivedGroupCardProps) {
  const { t } = useTranslation();

  return (
    <article className='flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between'>
      <div className='min-w-0'>
        <div className='flex flex-wrap items-center gap-2'>
          <h4 className='truncate font-semibold text-slate-900'>{group.name}</h4>
          <span
            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${groupStatusClassName(group.status)}`}
          >
            {groupStatusLabel(group.status, t)}
          </span>
        </div>
        <p className='mt-1 text-xs text-slate-500'>
          {t('TeachersTab.archive.teacher', {
            name: group.teacher?.name ?? '—',
          })}
        </p>
        <p className='mt-1 text-xs text-slate-500'>
          {t('TeachersTab.archive.students', { count: group.students_count ?? 0 })}
          {' · '}
          {t('TeachersTab.archive.archivedAt', {
            date: format(parseISO(group.archived_at), 'd MMM yyyy', { locale }),
          })}
        </p>
      </div>

      <div className='flex shrink-0 flex-wrap items-center gap-2'>
        <button
          type='button'
          disabled={restoreDisabled}
          onClick={() => onRestore(group.id, group.name)}
          className='inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white disabled:opacity-50'
        >
          {restoreDisabled ? (
            <Loader2 size={14} className='animate-spin' />
          ) : (
            <ArchiveRestore size={14} />
          )}
          {t('TeachersTab.archive.restore')}
        </button>
        <GroupDeleteButton onClick={() => onDelete(group)} disabled={deleteDisabled} />
      </div>
    </article>
  );
}
