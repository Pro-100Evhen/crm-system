import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createStudentNote,
  deleteStudentNote,
  fetchStudentNotes,
  updateStudentNote,
} from '@/api/studentNotes';
import { groupStudentNotesByType, STUDENT_NOTE_TYPES } from '../../config/studentNotesConfig';
import type { StudentNoteFormPayload, StudentNoteType } from '@/types/studentNotes';

export const studentNotesKeys = {
  all: ['student-notes'] as const,
  student: (studentId: number) => [...studentNotesKeys.all, studentId] as const,
};

export function useStudentNotes(studentId: number | null | undefined, enabled = true) {
  return useQuery({
    queryKey: studentNotesKeys.student(studentId ?? 0),
    queryFn: async () => {
      const response = await fetchStudentNotes(studentId as number);
      return {
        grouped: groupStudentNotesByType(response.data),
        activeCount: response.meta?.active_count ?? 0,
      };
    },
    enabled: enabled && studentId != null && studentId > 0,
    refetchOnMount: 'always',
  });
}

export function useStudentNoteMutations(studentId: number) {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: studentNotesKeys.student(studentId) }),
      queryClient.invalidateQueries({ queryKey: ['students'] }),
      queryClient.invalidateQueries({ queryKey: ['group-management'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: StudentNoteFormPayload) => createStudentNote(studentId, payload),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({
      noteId,
      payload,
    }: {
      noteId: number;
      payload: Partial<StudentNoteFormPayload>;
    }) => updateStudentNote(studentId, noteId, payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (noteId: number) => deleteStudentNote(studentId, noteId),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

export function flattenGroupedNotes(
  grouped: Record<StudentNoteType, import('@/types/studentNotes').StudentNote[]>,
) {
  return STUDENT_NOTE_TYPES.flatMap((type) => grouped[type]);
}
