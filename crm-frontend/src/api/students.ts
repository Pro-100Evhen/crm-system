import { api } from '@/lib/http/client';
import type { ApiSuccessResponse } from '@/types/auth';

export interface StudentListGroup {
  id: number;
  name: string;
  status?: string;
  teacher_id?: number;
}

export interface StudentListItem {
  id: number;
  name: string;
  first_name?: string;
  last_name?: string;
  email?: string | null;
  phone?: string | null;
  status?: string;
  groups?: StudentListGroup[];
  active_notes_count?: number;
}

export async function fetchStudents(): Promise<StudentListItem[]> {
  const response = await api.get<ApiSuccessResponse<StudentListItem[]> | StudentListItem[]>(
    '/api/students',
  );

  if (response.data && typeof response.data === 'object' && 'status' in response.data) {
    const wrapped = response.data as ApiSuccessResponse<StudentListItem[]>;
    if (wrapped.status === 'success' && Array.isArray(wrapped.data)) {
      return wrapped.data;
    }
  }
  if (Array.isArray(response.data)) {
    return response.data;
  }
  return [];
}

export interface CreateStudentPayload {
  name: string;
  email?: string | null;
  phone?: string | null;
  status?: 'active' | 'trial' | 'inactive';
}

export async function createStudent(payload: CreateStudentPayload): Promise<StudentListItem> {
  const { data } = await api.post<ApiSuccessResponse<StudentListItem>>('/api/students', {
    name: payload.name,
    email: payload.email ?? null,
    phone: payload.phone ?? null,
    status: payload.status ?? 'active',
  });

  return data.data;
}

export async function fetchLessonStudents(lessonId: number) {
  return api.get<{
    status: string;
    data: { students?: { id: number; name: string }[] };
  }>(`/api/lessons/${lessonId}/students`);
}
