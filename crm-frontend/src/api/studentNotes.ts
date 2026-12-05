import { api } from '@/lib/http/client';
import type { ApiSuccessResponse } from '@/types/auth';
import type {
  StudentNote,
  StudentNoteFormPayload,
  StudentNoteRecipientSearchResult,
  StudentNotesGrouped,
  StudentNotesMeta,
} from '@/types/studentNotes';
import type { StudentNoteAudienceRole } from '../config/studentNotesConfig';

export async function fetchStudentNotes(studentId: number) {
  const { data } = await api.get<
    ApiSuccessResponse<StudentNotesGrouped> & { meta?: StudentNotesMeta }
  >(`/api/students/${studentId}/notes`);
  return data;
}

export async function searchStudentNoteRecipients(query: string, roles: StudentNoteAudienceRole[]) {
  const { data } = await api.get<ApiSuccessResponse<StudentNoteRecipientSearchResult[]>>(
    '/api/student-note-recipients/search',
    {
      params: {
        q: query.trim() || undefined,
        roles: roles.length > 0 ? roles : undefined,
      },
    },
  );
  return data.data ?? [];
}

export async function createStudentNote(studentId: number, payload: StudentNoteFormPayload) {
  const { data } = await api.post<ApiSuccessResponse<StudentNote>>(
    `/api/students/${studentId}/notes`,
    payload,
  );
  return data;
}

export async function updateStudentNote(
  studentId: number,
  noteId: number,
  payload: Partial<StudentNoteFormPayload>,
) {
  const { data } = await api.patch<ApiSuccessResponse<StudentNote>>(
    `/api/students/${studentId}/notes/${noteId}`,
    payload,
  );
  return data;
}

export async function deleteStudentNote(studentId: number, noteId: number) {
  const { data } = await api.delete<ApiSuccessResponse<null>>(
    `/api/students/${studentId}/notes/${noteId}`,
  );
  return data;
}
