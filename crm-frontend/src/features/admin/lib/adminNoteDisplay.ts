import type { TFunction } from 'i18next';

import type { AdminNoteType } from '@/types/adminNotes';

export function adminNoteTypeLabel(type: AdminNoteType, t: TFunction): string {
  return t(`AdminNotes.types.${type}`);
}

export function adminNoteTypeBadgeClass(type: AdminNoteType): string {
  switch (type) {
    case 'reminder':
      return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200';
    case 'task':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200';
    case 'alert':
      return 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200';
    case 'info':
    default:
      return 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200';
  }
}

export function resolveAdminNoteColor(
  color: string | null | undefined,
  type: AdminNoteType,
): string {
  if (color) {
    return color;
  }

  switch (type) {
    case 'reminder':
      return '#EAB308';
    case 'task':
      return '#22C55E';
    case 'alert':
      return '#EF4444';
    case 'info':
    default:
      return '#3B82F6';
  }
}

export function adminNotePreviewTitle(title: string | null, body: string): string {
  const trimmedTitle = title?.trim();
  if (trimmedTitle) {
    return trimmedTitle;
  }

  const trimmedBody = body.trim();
  if (trimmedBody.length <= 80) {
    return trimmedBody;
  }

  return `${trimmedBody.slice(0, 80)}…`;
}
