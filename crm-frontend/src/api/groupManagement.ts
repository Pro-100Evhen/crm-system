import { api } from '@/lib/http/client';
import type { ApiSuccessResponse } from '@/types/auth';
import type {
  BulkGroupRosterPayload,
  GroupManagementPayload,
  GroupStudentProfilePayload,
  UpdateGroupRosterStudentPayload,
} from '@/types/groupManagement';

export async function fetchGroupManagement(groupId: number) {
  const { data } = await api.get<ApiSuccessResponse<GroupManagementPayload>>(
    `/api/admin/groups/${groupId}/management`,
  );
  return data.data;
}

export async function fetchGroupStudentProfile(
  groupId: number,
  studentId: number,
): Promise<GroupStudentProfilePayload> {
  const { data } = await api.get<ApiSuccessResponse<GroupStudentProfilePayload>>(
    `/api/admin/groups/${groupId}/students/${studentId}/profile`,
  );
  return data.data;
}

export async function updateGroupRosterStudent(
  groupId: number,
  studentId: number,
  payload: UpdateGroupRosterStudentPayload,
) {
  const { data } = await api.patch<ApiSuccessResponse<GroupManagementPayload>>(
    `/api/admin/groups/${groupId}/students/${studentId}`,
    payload,
  );
  return data.data;
}

export async function transferGroupStudent(groupId: number, studentId: number, toGroupId: number) {
  const { data } = await api.post<ApiSuccessResponse<GroupManagementPayload>>(
    `/api/admin/groups/${groupId}/students/${studentId}/transfer`,
    { to_group_id: toGroupId },
  );
  return data.data;
}

export async function archiveGroupStudent(groupId: number, studentId: number) {
  const { data } = await api.post<ApiSuccessResponse<GroupManagementPayload>>(
    `/api/admin/groups/${groupId}/students/${studentId}/archive`,
  );
  return data.data;
}

export async function bulkGroupRosterAction(groupId: number, payload: BulkGroupRosterPayload) {
  const { data } = await api.post<ApiSuccessResponse<GroupManagementPayload>>(
    `/api/admin/groups/${groupId}/students/bulk`,
    payload,
  );
  return data.data;
}

export async function addGroupWaitlistStudent(groupId: number, studentId: number) {
  const { data } = await api.post<ApiSuccessResponse<GroupManagementPayload>>(
    `/api/admin/groups/${groupId}/waitlist`,
    { student_id: studentId },
  );
  return data.data;
}

export async function removeGroupWaitlistStudent(groupId: number, studentId: number) {
  const { data } = await api.delete<ApiSuccessResponse<GroupManagementPayload>>(
    `/api/admin/groups/${groupId}/waitlist/${studentId}`,
  );
  return data.data;
}

export async function enrollGroupWaitlistStudent(groupId: number, studentId: number) {
  const { data } = await api.post<ApiSuccessResponse<GroupManagementPayload>>(
    `/api/admin/groups/${groupId}/waitlist/${studentId}/enroll`,
  );
  return data.data;
}
