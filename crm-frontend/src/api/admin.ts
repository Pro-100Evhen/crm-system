import { api } from '@/lib/http/client';
import type { User, ApiSuccessResponse } from '@/types/auth';
import type {
  AdminGroup,
  AdminGroupDetail,
  AdminGroupFormPayload,
  AdminStatsApiPayload,
  StaffListUser,
} from '@/types/admin';
import type { ProfitAnalyticsPayload, ProfitAnalyticsQueryParams } from '@/types/profitAnalytics';
import type {
  AttendanceAnalyticsPayload,
  AttendanceAnalyticsQueryParams,
} from '@/types/attendanceAnalytics';
import type { ActivityLogsQueryParams } from '@/types/activityLog';
import type { RegistrationRequest } from '@/types/registrationRequest';
import type { JobApplication, JobVacancy, JobVacancyFormPayload } from '@/types/careers';
import {
  EMPTY_COURSES_STATS,
  type AdminCourse,
  type AdminCourseFormPayload,
  type AdminGroupCourse,
  type CoursesStatisticCardsProps,
} from '@/types/courses';

export interface CreateStaffUserPayload {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'teacher' | 'manager' | 'student';
  specialization?: string;
  weekly_load?: number;
}

export async function fetchAdminStats() {
  return api.get<ApiSuccessResponse<AdminStatsApiPayload>>('/api/admin/stats');
}

export async function fetchProfitAnalytics(params: ProfitAnalyticsQueryParams) {
  const { data } = await api.get<ApiSuccessResponse<ProfitAnalyticsPayload>>(
    '/api/admin/analytics/profit',
    { params },
  );
  return data.data;
}

export async function fetchAttendanceAnalytics(params: AttendanceAnalyticsQueryParams) {
  const { data } = await api.get<ApiSuccessResponse<AttendanceAnalyticsPayload>>(
    '/api/admin/analytics/attendance',
    { params },
  );
  return data.data;
}

export async function fetchAdminUsers() {
  return api.get<ApiSuccessResponse<StaffListUser[]>>('/api/admin/users');
}

export async function fetchActivityLogs(params: ActivityLogsQueryParams) {
  const query: Record<string, string | number> = { page: params.page };
  if (params.search?.trim()) {
    query.search = params.search.trim();
  }
  if (params.event && params.event !== 'all') {
    query.event = params.event;
  }
  if (params.subject && params.subject !== 'all') {
    query.subject = params.subject;
  }
  return api.get('/api/admin/logs', { params: query });
}

export interface UpdateStaffUserPayload {
  name?: string;
  email?: string;
  status?: 'active' | 'inactive';
  specialization?: string | null;
  weekly_load?: number;
}

export const createStaffUser = (data: CreateStaffUserPayload) =>
  api.post<ApiSuccessResponse<User>>('/api/admin/users', data);

export const updateStaffUser = (id: number, data: UpdateStaffUserPayload) =>
  api.put<ApiSuccessResponse<User>>(`/api/admin/users/${id}`, data);

export const updateStaffUserRole = (id: number, role: string) =>
  api.put<ApiSuccessResponse<User>>(`/api/admin/users/${id}/role`, { role });

export const deleteStaffUser = (id: number) =>
  api.delete<ApiSuccessResponse<null>>(`/api/admin/users/${id}`);

export async function fetchAdminGroups(archived = false) {
  const { data } = await api.get<ApiSuccessResponse<AdminGroup[]>>(
    `/api/admin/groups?archived=${archived ? 1 : 0}`,
  );
  return data.data ?? [];
}

export async function fetchAdminGroup(groupId: number) {
  const { data } = await api.get<ApiSuccessResponse<AdminGroupDetail>>(
    `/api/admin/groups/${groupId}`,
  );
  return data.data;
}

export async function createAdminGroup(payload: AdminGroupFormPayload) {
  const { data } = await api.post<ApiSuccessResponse<AdminGroupDetail>>(
    '/api/admin/groups',
    payload,
  );
  return data.data;
}

export async function updateAdminGroup(groupId: number, payload: AdminGroupFormPayload) {
  const { data } = await api.patch<ApiSuccessResponse<AdminGroupDetail>>(
    `/api/admin/groups/${groupId}`,
    payload,
  );
  return data.data;
}

export async function fetchArchivedGroups() {
  return fetchAdminGroups(true);
}

export async function restoreArchivedGroup(groupId: number) {
  const { data } = await api.post<ApiSuccessResponse<unknown>>(
    `/api/admin/groups/${groupId}/restore`,
  );
  return data;
}

export async function archiveAdminGroup(groupId: number) {
  const { data } = await api.post<ApiSuccessResponse<unknown>>(
    `/api/admin/groups/${groupId}/archive`,
  );
  return data;
}

export async function deleteAdminGroup(groupId: number) {
  const { data } = await api.delete<ApiSuccessResponse<null>>(`/api/admin/groups/${groupId}`);
  return data;
}

export async function fetchAdminCourses() {
  const { data } = await api.get<ApiSuccessResponse<AdminCourse[]>>('/api/admin/courses');
  return data.data ?? [];
}

export async function fetchAdminCourse(courseId: number) {
  const { data } = await api.get<ApiSuccessResponse<AdminCourse>>(`/api/admin/courses/${courseId}`);
  return data.data;
}

export async function createAdminCourse(payload: AdminCourseFormPayload) {
  const { data } = await api.post<ApiSuccessResponse<AdminCourse>>('/api/admin/courses', payload);
  return data.data;
}

export async function updateAdminCourse(
  courseId: number,
  payload: Partial<AdminCourseFormPayload>,
) {
  const { data } = await api.patch<ApiSuccessResponse<AdminCourse>>(
    `/api/admin/courses/${courseId}`,
    payload,
  );
  return data.data;
}

export async function deleteAdminCourse(courseId: number) {
  const { data } = await api.delete<ApiSuccessResponse<null>>(`/api/admin/courses/${courseId}`);
  return data;
}

export async function fetchAdminGroupCourses(archived = false) {
  const { data } = await api.get<ApiSuccessResponse<AdminGroupCourse[]>>(
    `/api/admin/group-courses?archived=${archived ? 1 : 0}`,
  );
  return data.data ?? [];
}

export async function archiveAdminGroupCourse(groupCourseId: number) {
  const { data } = await api.post<ApiSuccessResponse<AdminGroupCourse>>(
    `/api/admin/group-courses/${groupCourseId}/archive`,
  );
  return data.data;
}

export async function restoreAdminGroupCourse(groupCourseId: number) {
  const { data } = await api.post<ApiSuccessResponse<AdminGroupCourse>>(
    `/api/admin/group-courses/${groupCourseId}/restore`,
  );
  return data.data;
}

interface CoursesStatisticsApiPayload {
  templates_total?: number;
  group_courses_active?: number;
  group_courses_archived?: number;
  ready_for_archive?: number;
  with_groups?: number;
}

function mapCoursesStatistics(
  payload: CoursesStatisticsApiPayload | null | undefined,
): CoursesStatisticCardsProps {
  if (!payload) {
    return EMPTY_COURSES_STATS;
  }

  return {
    templates_total: payload.templates_total ?? 0,
    group_courses_active: payload.group_courses_active ?? 0,
    group_courses_archived: payload.group_courses_archived ?? 0,
    ready_for_archive: payload.ready_for_archive ?? 0,
    with_groups: payload.with_groups ?? 0,
  };
}

export async function fetchAdminCoursesStatistics() {
  const { data } = await api.get<ApiSuccessResponse<CoursesStatisticsApiPayload>>(
    '/api/admin/courses/statistics',
  );

  return mapCoursesStatistics(data.data);
}

export async function fetchRegistrationRequests() {
  const { data } = await api.get<ApiSuccessResponse<RegistrationRequest[]>>(
    '/api/admin/registration-requests',
  );
  return data.data ?? [];
}

export async function approveRegistrationRequest(userId: number) {
  const { data } = await api.post<ApiSuccessResponse<RegistrationRequest>>(
    `/api/admin/registration-requests/${userId}/approve`,
  );
  return data.data;
}

export async function rejectRegistrationRequest(userId: number) {
  const { data } = await api.post<ApiSuccessResponse<RegistrationRequest>>(
    `/api/admin/registration-requests/${userId}/reject`,
  );
  return data.data;
}

export async function fetchAdminVacancies() {
  const { data } = await api.get<ApiSuccessResponse<JobVacancy[]>>('/api/admin/vacancies');
  return data.data ?? [];
}

export async function createAdminVacancy(payload: JobVacancyFormPayload) {
  const { data } = await api.post<ApiSuccessResponse<JobVacancy>>('/api/admin/vacancies', payload);
  return data.data;
}

export async function updateAdminVacancy(id: number, payload: Partial<JobVacancyFormPayload>) {
  const { data } = await api.patch<ApiSuccessResponse<JobVacancy>>(
    `/api/admin/vacancies/${id}`,
    payload,
  );
  return data.data;
}

export async function deleteAdminVacancy(id: number) {
  await api.delete(`/api/admin/vacancies/${id}`);
}

export async function fetchJobApplications() {
  const { data } = await api.get<ApiSuccessResponse<JobApplication[]>>(
    '/api/admin/job-applications',
  );
  return data.data ?? [];
}

export async function approveJobApplication(applicationId: number) {
  const { data } = await api.post<ApiSuccessResponse<JobApplication>>(
    `/api/admin/job-applications/${applicationId}/approve`,
  );
  return data.data;
}

export async function rejectJobApplication(applicationId: number) {
  const { data } = await api.post<ApiSuccessResponse<JobApplication>>(
    `/api/admin/job-applications/${applicationId}/reject`,
  );
  return data.data;
}

export async function downloadJobApplicationCv(applicationId: number, filename: string) {
  const response = await api.get<Blob>(`/api/admin/job-applications/${applicationId}/cv`, {
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
