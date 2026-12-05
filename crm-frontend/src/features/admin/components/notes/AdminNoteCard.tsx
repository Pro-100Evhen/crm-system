import { Pin, Pencil, Trash2 } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import {
  adminNotePreviewTitle,
  adminNoteTypeBadgeClass,
  adminNoteTypeLabel,
  resolveAdminNoteColor,
} from '@/features/admin/lib/adminNoteDisplay';
import type { AdminNote } from '@/types/adminNotes';
import { btnSecondary, cardInteractive, muted, textSecondary } from '@/styles/theme';

function formatAudience(note: AdminNote, t: TFunction): string {
  const roles = note.audience_roles ?? [];
  const users = note.audience_users ?? [];

  if (roles.length === 0 && users.length === 0) {
    return t('AdminNotes.form.audienceEveryone');
  }

  const parts = [
    ...roles.map((role) => t(`AdminNotes.form.audienceRole.${role}`)),
    ...users.map((user) => user.name),
  ];

  return parts.join(', ');
}

interface AdminNoteCardProps {
  note: AdminNote;
  onEdit: (note: AdminNote) => void;
  onDelete: (note: AdminNote) => void;
}

export default function AdminNoteCard({ note, onEdit, onDelete }: AdminNoteCardProps) {
  const { t } = useTranslation();
  const accentColor = resolveAdminNoteColor(note.color, note.type);
  const previewTitle = adminNotePreviewTitle(note.title, note.body);

  return (
    <article
      className={`${cardInteractive} flex h-full flex-col overflow-hidden`}
      style={{ borderLeftWidth: 4, borderLeftColor: accentColor }}
    >
      <div className='flex flex-1 flex-col gap-3 p-4'>
        <div className='flex items-start justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2'>
            <span
              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${adminNoteTypeBadgeClass(note.type)}`}
            >
              {adminNoteTypeLabel(note.type, t)}
            </span>
            {note.is_pinned ? (
              <span className='inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'>
                <Pin size={10} />
                {t('AdminNotes.pinned')}
              </span>
            ) : null}
          </div>
          <div className='flex shrink-0 items-center gap-1'>
            <button
              type='button'
              onClick={() => onEdit(note)}
              className={`${btnSecondary} h-8 px-2`}
              aria-label={t('AdminNotes.edit')}
            >
              <Pencil size={14} />
            </button>
            <button
              type='button'
              onClick={() => onDelete(note)}
              className={`${btnSecondary} h-8 px-2 text-red-600 dark:text-red-300`}
              aria-label={t('AdminNotes.delete')}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <div className='min-w-0 flex-1 space-y-2'>
          <h3 className='text-sm font-semibold text-[var(--color-text-primary)]'>{previewTitle}</h3>
          {note.title?.trim() ? (
            <p className={`whitespace-pre-wrap text-sm leading-relaxed ${textSecondary}`}>
              {note.body}
            </p>
          ) : null}
        </div>

        {note.audience_roles?.length || note.audience_users?.length ? (
          <p className={`text-[11px] leading-relaxed break-words ${muted}`}>
            {t('AdminNotes.form.audienceLabel')}: {formatAudience(note, t)}
          </p>
        ) : null}
      </div>

      <div className={`border-t border-[var(--color-border-subtle)] px-4 py-3 text-xs ${muted}`}>
        <p>
          {t('AdminNotes.createdBy', { name: note.created_by?.name ?? t('Admin.logsSystemActor') })}
        </p>
        <p>{note.updated_at?.slice(0, 16).replace('T', ' ') ?? '—'}</p>
      </div>
    </article>
  );
}
