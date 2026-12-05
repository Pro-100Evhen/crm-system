import {
  ADMIN_NOTE_TYPES,
  ADMIN_NOTE_TYPE_DEFAULT_COLORS,
  defaultColorForNoteType,
} from '@/features/admin/config/adminNotesConfig';
import type { StudentNote, StudentNoteType } from '@/types/studentNotes';

export const STUDENT_NOTE_TYPES = ADMIN_NOTE_TYPES;

export const STUDENT_NOTE_TYPE_DEFAULT_COLORS = ADMIN_NOTE_TYPE_DEFAULT_COLORS;

export const STUDENT_NOTE_AUDIENCE_ROLES = ['admin', 'teacher', 'manager'] as const;

export type StudentNoteAudienceRole = (typeof STUDENT_NOTE_AUDIENCE_ROLES)[number];

export function defaultColorForStudentNoteType(type: StudentNoteType): string {
  return defaultColorForNoteType(type);
}

export function groupStudentNotesByType(
  grouped: Partial<Record<StudentNoteType, StudentNote[]>> | undefined,
): Record<StudentNoteType, StudentNote[]> {
  return STUDENT_NOTE_TYPES.reduce(
    (acc, type) => {
      acc[type] = grouped?.[type] ?? [];
      return acc;
    },
    {} as Record<StudentNoteType, StudentNote[]>,
  );
}

export function countStudentNotes(grouped: Record<StudentNoteType, StudentNote[]>): number {
  return STUDENT_NOTE_TYPES.reduce((sum, type) => sum + grouped[type].length, 0);
}
