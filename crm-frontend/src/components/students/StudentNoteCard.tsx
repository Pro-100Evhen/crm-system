import { Pencil, Trash2 } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import {
  adminNoteTypeBadgeClass,
  adminNoteTypeLabel,
  resolveAdminNoteColor,
} from '@/features/admin/lib/adminNoteDisplay';
import type { StudentNote } from '@/types/studentNotes';
import { btnSecondary, muted, textSecondary } from '@/styles/theme';

function formatAudience(note: StudentNote, t: TFunction): string {
  const roles = note.audience_roles ?? [];
  const users = note.audience_users ?? [];

  if (roles.length === 0 && users.length === 0) {
    return t('StudentNotes.audienceEveryone');
  }

  const parts = [
    ...roles.map((role) => t(`StudentNotes.audienceRole.${role}`)),
    ...users.map((user) => user.name),
  ];

  return parts.join(', ');
}

interface StudentNoteCardProps {
  note: StudentNote;
  canEdit?: boolean;
  onEdit?: (note: StudentNote) => void;
  onDelete?: (note: StudentNote) => void;
}

export default function StudentNoteCard({
  note,
  canEdit = false,
  onEdit,
  onDelete,
}: StudentNoteCardProps) {
  const { t } = useTranslation();
  const accentColor = resolveAdminNoteColor(note.color, note.type);

  return (
    <article
      className='rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3 shadow-sm'
      style={{ borderLeftWidth: 3, borderLeftColor: accentColor }}
    >
      <div className='flex items-start justify-between gap-2'>
        <div className='flex flex-wrap items-center gap-2'>
          <span
            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${adminNoteTypeBadgeClass(note.type)}`}
          >
            {adminNoteTypeLabel(note.type, t)}
          </span>
          {!note.is_active ? (
            <span className='rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
              {t('StudentNotes.inactiveBadge')}
            </span>
          ) : null}
        </div>
        {canEdit ? (
          <div className='flex shrink-0 items-center gap-1'>
            <button
              type='button'
              onClick={() => onEdit?.(note)}
              className={`${btnSecondary} h-7 px-2`}
              aria-label={t('StudentNotes.edit')}
            >
              <Pencil size={12} />
            </button>
            <button
              type='button'
              onClick={() => onDelete?.(note)}
              className={`${btnSecondary} h-7 px-2 text-red-600 dark:text-red-300`}
              aria-label={t('StudentNotes.delete')}
            >
              <Trash2 size={12} />
            </button>
          </div>
        ) : null}
      </div>
      <p className={`mt-2 whitespace-pre-wrap text-sm leading-relaxed ${textSecondary}`}>
        {note.body}
      </p>
      <p className={`mt-2 text-[11px] leading-relaxed break-words ${muted}`}>
        {t('StudentNotes.audienceLabel')}: {formatAudience(note, t)}
      </p>
      <p className={`mt-2 text-[11px] leading-relaxed break-words ${muted}`}>
        {t('StudentNotes.createdBy', {
          name: note.created_by?.name ?? t('Admin.logsSystemActor'),
        })}
        {' · '}
        {note.updated_at?.slice(0, 16).replace('T', ' ') ?? '—'}
      </p>
    </article>
  );
}
