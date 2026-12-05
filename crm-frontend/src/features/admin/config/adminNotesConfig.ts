import type { AdminNoteType } from '@/types/adminNotes';

import {
  COURSE_COLOR_OPTIONS,
  DEFAULT_COURSE_COLOR,
} from '@/features/admin/config/coursesPageConfig';

export const ADMIN_NOTE_TYPES: AdminNoteType[] = ['reminder', 'info', 'task', 'alert'];

export const ADMIN_NOTE_COLOR_OPTIONS = COURSE_COLOR_OPTIONS;

export const DEFAULT_ADMIN_NOTE_COLOR = DEFAULT_COURSE_COLOR;

export const ADMIN_NOTE_TYPE_DEFAULT_COLORS: Record<AdminNoteType, string> = {
  reminder: '#EAB308',
  info: '#3B82F6',
  task: '#22C55E',
  alert: '#EF4444',
};

export const ADMIN_NOTES_PAGE_SIZE = 12;

export function defaultColorForNoteType(type: AdminNoteType): string {
  return ADMIN_NOTE_TYPE_DEFAULT_COLORS[type] ?? DEFAULT_ADMIN_NOTE_COLOR;
}
