import { api } from '@/lib/http/client';
import type { GroupStatus } from '@/types/admin';
import type { ApiSuccessResponse, User } from '@/types/auth';

export interface StudentDashboardStudent {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  additional_info: string | null;
  social_media: string | null;
  tuition_fee: number | null;
  is_password_reset_required: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface StudentDashboardGroupTeacher {
  id: number;
  name: string;
  email: string;
}

export interface StudentDashboardGroup {
  id: number;
  name: string;
  status: GroupStatus;
  progress: number;
  max_students: number;
  students_count: number;
  grade: number;
  enrolled_at: string;
  updated_at: string;
  teacher: StudentDashboardGroupTeacher | null;
}

export interface StudentDashboardCourse {
  id: number;
  name: string;
  code?: string | null;
  color?: string | null;
  category?: string | null;
  level?: string | null;
}

export interface StudentDashboardGroupCourse {
  id: number;
  group_id: number;
  course_id: number;
  starts_on?: string | null;
  ends_on?: string | null;
  completion_status: string;
  lessons_count: number;
  lessons_completed_count: number;
  course: StudentDashboardCourse | null;
}

export interface StudentDashboardAttendanceRow {
  lesson_id: number;
  lesson_title?: string | null;
  start_time?: string | null;
  status: string;
  grade?: number | null;
}

export interface StudentDashboardData {
  student: StudentDashboardStudent;
  current_group: StudentDashboardGroup | null;
  current_group_course: StudentDashboardGroupCourse | null;
  past_groups: StudentDashboardGroup[];
  attendance_history: StudentDashboardAttendanceRow[];
}

export async function fetchStudentDashboard(studentId: number): Promise<StudentDashboardData> {
  const { data } = await api.get<ApiSuccessResponse<StudentDashboardData>>(
    `/api/student/${studentId}/dashboard`,
  );

  return data.data;
}

export interface UpdateStudentDashboardProfilePayload {
  email: string;
  phone?: string | null;
}

export const updateStudentDashboardProfile = (
  studentId: number,
  payload: UpdateStudentDashboardProfilePayload,
) => api.patch<ApiSuccessResponse<User>>(`/api/student/${studentId}/profile`, payload);

export const uploadStudentDashboardAvatar = (studentId: number, file: File) => {
  const formData = new FormData();
  formData.append('avatar', file);

  return api.post<ApiSuccessResponse<User>>(`/api/student/${studentId}/avatar`, formData);
};

export const removeStudentDashboardAvatar = (studentId: number) =>
  api.delete<ApiSuccessResponse<User>>(`/api/student/${studentId}/avatar`);
