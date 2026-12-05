import { fetchTeamDirectory } from '@/api/teamDirectory';
import { api } from '@/lib/http/client';
import type { AdminGroup } from '@/types/admin';
import type {
  AttendanceRecordInput,
  Lesson,
  LessonFilters,
  LessonsBulkApiResponse,
  LessonsListApiResponse,
  LessonsListPayload,
  LessonApiResponse,
  ScheduleCourse,
  ScheduleGroupCourse,
  ScheduleGroupRef,
  StoreLessonPayload,
  StoreLessonsBulkPayload,
  BulkLessonPreviewPayload,
} from '@/types/schedule';
import type { ApiSuccessResponse } from '@/types/auth';
import type {
  TeacherSalaryPreview,
  TeacherWorkloadSummary,
  WorkloadPeriod,
} from '@/types/teacherWorkload';

function normalizeLesson(lesson: Lesson & { is_closed?: boolean }): Lesson {
  const id = typeof lesson.id === 'string' ? Number(lesson.id) : lesson.id;

  return {
    ...lesson,
    id,
    cancelled:
      lesson.cancelled === true || lesson.is_closed === true || lesson.status === 'cancelled',
  };
}

export async function getTeacherGroups(): Promise<ScheduleGroupRef[]> {
  const { data } = await api.get<ApiSuccessResponse<ScheduleGroupRef[]>>('/api/teacher/groups');
  return data.data ?? [];
}

export async function getCourses(): Promise<ScheduleCourse[]> {
  const { data } = await api.get<ApiSuccessResponse<ScheduleCourse[]>>('/api/courses');
  return data.data ?? [];
}

export async function getGroupCourses(groupId?: number): Promise<ScheduleGroupCourse[]> {
  const { data } = await api.get<ApiSuccessResponse<ScheduleGroupCourse[]>>('/api/group-courses', {
    params: groupId ? { group_id: groupId } : undefined,
  });
  return data.data ?? [];
}

export async function getAdminScheduleGroups(): Promise<ScheduleGroupRef[]> {
  const { data } = await api.get<ApiSuccessResponse<AdminGroup[]>>('/api/admin/groups');
  return (data.data ?? [])
    .map((group) => ({
      id: group.id,
      name: group.name,
      teacher_id: group.teacher_id ?? group.teacher?.id,
      status: group.status,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'uk'));
}

export async function getAdminTeachers(): Promise<{ id: number; name: string }[]> {
  const payload = await fetchTeamDirectory({ role: 'teacher' });
  return (payload?.users ?? [])
    .map((user) => ({ id: user.id, name: user.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'uk'));
}

export async function getLessons(filters: LessonFilters = {}): Promise<{
  lessons: Lesson[];
  pagination: LessonsListPayload['pagination'];
}> {
  const { data } = await api.get<LessonsListApiResponse>('/api/lessons', {
    params: {
      per_page: filters.per_page ?? 200,
      page: filters.page ?? 1,
      offset: filters.offset,
      group_id: filters.group_id,
      group_course_id: filters.group_course_id,
      teacher_id: filters.teacher_id,
      course_id: filters.course_id,
      status: filters.status,
      from: filters.from,
      to: filters.to,
      lesson_date: filters.lesson_date,
      sort: filters.sort,
      only_past: filters.only_past ? 1 : undefined,
      exclude_cancelled: filters.exclude_cancelled ? 1 : undefined,
    },
  });
  const payload = data.data;
  const lessons = (payload?.lessons ?? []).map(normalizeLesson);
  return {
    lessons,
    pagination: payload?.pagination ?? {
      current_page: 1,
      per_page: lessons.length,
      total: lessons.length,
      last_page: 1,
    },
  };
}

export async function getLesson(id: number): Promise<Lesson> {
  const { data } = await api.get<LessonApiResponse>(`/api/lessons/${id}`);
  const lesson = data.data;
  if (!lesson) {
    throw new Error('Lesson not found');
  }
  return normalizeLesson(lesson);
}

export async function createLesson(payload: StoreLessonPayload): Promise<Lesson> {
  const { data } = await api.post<LessonApiResponse>('/api/lessons', payload);
  if (!data.data) {
    throw new Error('Invalid lesson response');
  }
  return normalizeLesson(data.data);
}

export async function updateLesson(
  id: number,
  payload: Partial<StoreLessonPayload>,
): Promise<Lesson> {
  const { data } = await api.put<LessonApiResponse>(`/api/lessons/${id}`, payload);
  if (!data.data) {
    throw new Error('Invalid lesson response');
  }
  return normalizeLesson(data.data);
}

export async function deleteLesson(id: number): Promise<void> {
  await api.delete(`/api/lessons/${id}`);
}

export async function createLessonsBulk(payload: StoreLessonsBulkPayload): Promise<Lesson[]> {
  const { data } = await api.post<LessonsBulkApiResponse>('/api/lessons/bulk', payload);
  return (data.data ?? []).map(normalizeLesson);
}

export async function previewLessonsBulk(
  payload: StoreLessonsBulkPayload,
): Promise<BulkLessonPreviewPayload> {
  const { data } = await api.post<ApiSuccessResponse<BulkLessonPreviewPayload>>(
    '/api/lessons/bulk/preview',
    payload,
  );
  return (
    data.data ?? {
      slots: [],
      total: 0,
      conflicts: 0,
    }
  );
}

export async function getTeacherWorkload(params: {
  period: WorkloadPeriod;
  from?: string;
  teacher_id?: number;
}): Promise<TeacherWorkloadSummary> {
  const { data } = await api.get<ApiSuccessResponse<TeacherWorkloadSummary>>(
    '/api/admin/schedule/workload',
    { params },
  );
  if (!data.data) {
    throw new Error('Invalid workload response');
  }
  return data.data;
}

export async function getTeacherSalaryPreview(params: {
  teacher_id: number;
  period: WorkloadPeriod;
  from?: string;
  rate: number;
}): Promise<TeacherSalaryPreview> {
  const { data } = await api.get<ApiSuccessResponse<TeacherSalaryPreview>>(
    '/api/admin/schedule/salary-preview',
    { params },
  );
  if (!data.data) {
    throw new Error('Invalid salary preview response');
  }
  return data.data;
}

export async function markAttendance(
  lessonId: number,
  records: AttendanceRecordInput[],
): Promise<Lesson> {
  const { data } = await api.post<{
    status: string;
    data: { lesson: Lesson; records: unknown[] };
  }>(`/api/teacher/lessons/${lessonId}/attendance`, { records });
  if (!data.data?.lesson) {
    throw new Error('Invalid attendance response');
  }
  return normalizeLesson(data.data.lesson);
}
