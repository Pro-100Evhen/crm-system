import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addGroupWaitlistStudent,
  archiveGroupStudent,
  bulkGroupRosterAction,
  enrollGroupWaitlistStudent,
  fetchGroupManagement,
  fetchGroupStudentProfile,
  removeGroupWaitlistStudent,
  transferGroupStudent,
  updateGroupRosterStudent,
} from '@/api/groupManagement';
import type {
  BulkGroupRosterPayload,
  UpdateGroupRosterStudentPayload,
} from '@/types/groupManagement';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { invalidateAdminGroupLists } from '@/hooks/queries/useAdminArchivedGroups';
import { createLogger } from '@/lib/logger';

const rosterLog = createLogger('GroupRoster');

export function useGroupManagement(groupId: number | null, enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.groupManagement(groupId ?? 0),
    queryFn: () => fetchGroupManagement(groupId as number),
    enabled: enabled && groupId != null,
  });
}

export function useGroupStudentProfile(
  groupId: number | null,
  studentId: number | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: adminKeys.groupStudentProfile(groupId ?? 0, studentId ?? 0),
    queryFn: () => fetchGroupStudentProfile(groupId as number, studentId as number),
    enabled: enabled && groupId != null && studentId != null,
  });
}

export function useGroupRosterMutations(groupId: number) {
  const queryClient = useQueryClient();

  const onSuccess = async (
    data: Awaited<ReturnType<typeof fetchGroupManagement>>,
    action: string,
    meta?: Record<string, unknown>,
  ) => {
    rosterLog.info(action, { groupId, ...meta });
    queryClient.setQueryData(adminKeys.groupManagement(groupId), data);
    await invalidateAdminGroupLists(queryClient);
  };

  return {
    updateStudent: useMutation({
      mutationFn: ({
        studentId,
        payload,
      }: {
        studentId: number;
        payload: UpdateGroupRosterStudentPayload;
      }) => updateGroupRosterStudent(groupId, studentId, payload),
      onSuccess: async (data, variables) => {
        queryClient.setQueryData(adminKeys.groupManagement(groupId), data);
        await queryClient.invalidateQueries({
          queryKey: adminKeys.groupStudentProfile(groupId, variables.studentId),
        });
        await invalidateAdminGroupLists(queryClient);
        rosterLog.info('student updated', {
          groupId,
          studentId: variables.studentId,
        });
      },
    }),
    transferStudent: useMutation({
      mutationFn: ({ studentId, toGroupId }: { studentId: number; toGroupId: number }) =>
        transferGroupStudent(groupId, studentId, toGroupId),
      onSuccess: (data, variables) => onSuccess(data, 'student transferred', variables),
    }),
    archiveStudent: useMutation({
      mutationFn: (studentId: number) => archiveGroupStudent(groupId, studentId),
      onSuccess: (data, studentId) => onSuccess(data, 'student archived', { studentId }),
    }),
    bulkAction: useMutation({
      mutationFn: (payload: BulkGroupRosterPayload) => bulkGroupRosterAction(groupId, payload),
      onSuccess: (data, payload) =>
        onSuccess(data, 'bulk roster action', { action: payload.action }),
    }),
    addWaitlist: useMutation({
      mutationFn: (studentId: number) => addGroupWaitlistStudent(groupId, studentId),
      onSuccess: (data, studentId) => onSuccess(data, 'waitlist added', { studentId }),
    }),
    removeWaitlist: useMutation({
      mutationFn: (studentId: number) => removeGroupWaitlistStudent(groupId, studentId),
      onSuccess: (data, studentId) => onSuccess(data, 'waitlist removed', { studentId }),
    }),
    enrollWaitlist: useMutation({
      mutationFn: (studentId: number) => enrollGroupWaitlistStudent(groupId, studentId),
      onSuccess: (data, studentId) => onSuccess(data, 'waitlist enrolled', { studentId }),
    }),
  };
}
