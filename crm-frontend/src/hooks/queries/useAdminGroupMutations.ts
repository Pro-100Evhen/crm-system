import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createAdminGroup, fetchAdminGroup, updateAdminGroup } from '@/api/admin';
import type { AdminGroup, AdminGroupFormPayload } from '@/types/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { invalidateAdminGroupLists } from '@/hooks/queries/useAdminArchivedGroups';

export function useAdminGroupDetail(groupId: number | null, enabled: boolean) {
  return useQuery({
    queryKey: adminKeys.groupDetail(groupId ?? 0),
    queryFn: () => fetchAdminGroup(groupId as number),
    enabled: enabled && groupId != null,
  });
}

export function useCreateAdminGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AdminGroupFormPayload) => createAdminGroup(payload),
    onSuccess: async (created) => {
      queryClient.setQueryData<AdminGroup[]>(adminKeys.activeGroups(), (prev) =>
        prev ? [created, ...prev] : [created],
      );
      await invalidateAdminGroupLists(queryClient);
    },
  });
}

export function useUpdateAdminGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ groupId, payload }: { groupId: number; payload: AdminGroupFormPayload }) =>
      updateAdminGroup(groupId, payload),
    onSuccess: async (updated, variables) => {
      queryClient.setQueryData(adminKeys.groupDetail(variables.groupId), updated);
      queryClient.setQueryData<AdminGroup[]>(adminKeys.activeGroups(), (prev) =>
        (prev ?? []).map((group) => (group.id === updated.id ? { ...group, ...updated } : group)),
      );
      await Promise.all([
        invalidateAdminGroupLists(queryClient),
        queryClient.invalidateQueries({
          queryKey: adminKeys.groupManagement(variables.groupId),
        }),
      ]);
    },
  });
}
