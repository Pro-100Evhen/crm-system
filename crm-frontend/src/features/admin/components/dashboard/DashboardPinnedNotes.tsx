import { Link } from 'react-router-dom';
import { Pin, StickyNote } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import {
  adminNotePreviewTitle,
  adminNoteTypeBadgeClass,
  adminNoteTypeLabel,
  resolveAdminNoteColor,
} from '@/features/admin/lib/adminNoteDisplay';
import { usePinnedAdminNotes } from '@/hooks/queries/usePinnedAdminNotes';
import type { AdminNote } from '@/types/adminNotes';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { motionRow, motionStaggerItem, motionSurfaceEnter, staggerStyle } from '@/styles/motion';
import { card } from '@/styles/theme';

function PinnedNoteRow({ note }: { note: AdminNote }) {
  const { t } = useTranslation();
  const accentColor = resolveAdminNoteColor(note.color, note.type);
  const title = adminNotePreviewTitle(note.title, note.body);

  return (
    <Link
      to={ADMIN_ROUTES.notes}
      className={`${motionRow} flex items-start gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-3 hover:border-[var(--color-border)]`}
      style={{ borderLeftWidth: 3, borderLeftColor: accentColor }}
    >
      <Pin size={14} className='mt-0.5 shrink-0 text-amber-600 dark:text-amber-300' />
      <div className='min-w-0 flex-1'>
        <div className='mb-1 flex flex-wrap items-center gap-2'>
          <span
            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${adminNoteTypeBadgeClass(note.type)}`}
          >
            {adminNoteTypeLabel(note.type, t)}
          </span>
        </div>
        <p className='truncate text-sm font-medium text-[var(--color-text-primary)]'>{title}</p>
        <p className='mt-0.5 text-xs text-[var(--color-text-muted)]'>
          {note.updated_at?.slice(0, 16).replace('T', ' ') ?? '—'}
        </p>
      </div>
    </Link>
  );
}

export default function DashboardPinnedNotes() {
  const { t } = useTranslation();
  const { data: notes = [], isLoading, isError } = usePinnedAdminNotes(5);

  if (!isLoading && (isError || notes.length === 0)) {
    return null;
  }

  return (
    <section className={`${motionSurfaceEnter} ${card} p-5`}>
      <div className='mb-4 flex items-center justify-between gap-3'>
        <div>
          <h3 className='flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]'>
            <StickyNote size={16} className='text-blue-600 dark:text-blue-400' />
            {t('Admin.dashboard.pinnedNotesTitle')}
          </h3>
          <p className='text-xs text-[var(--color-text-muted)]'>
            {t('Admin.dashboard.pinnedNotesHint')}
          </p>
        </div>
        <Link
          to={ADMIN_ROUTES.notes}
          className='text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
        >
          {t('Admin.dashboard.viewAllNotes')}
        </Link>
      </div>

      {isLoading ? (
        <SkeletonLayout variant='dashboard-widget-list' />
      ) : (
        <div className='grid gap-2 md:grid-cols-2 xl:grid-cols-3'>
          {notes.map((note, index) => (
            <div key={note.id} className={motionStaggerItem} style={staggerStyle(index)}>
              <PinnedNoteRow note={note} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
