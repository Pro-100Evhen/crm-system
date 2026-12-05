import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  archiveAdminGroup,
  deleteAdminGroup,
  fetchArchivedGroups,
  restoreArchivedGroup,
} from '@/api/admin';
import type { ArchivedGroup } from '@/types/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';

export function useAdminArchivedGroups(enabled = true) {
  return useQuery({
    queryKey: adminKeys.archivedGroups(),
    queryFn: fetchArchivedGroups,
    enabled,
    select: (groups) => groups as ArchivedGroup[],
  });
}

export function useRestoreArchivedGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (groupId: number) => restoreArchivedGroup(groupId),
    onSuccess: async () => {
      await invalidateAdminGroupLists(queryClient);
    },
  });
}

export function useArchiveAdminGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (groupId: number) => archiveAdminGroup(groupId),
    onSuccess: async () => {
      await invalidateAdminGroupLists(queryClient);
    },
  });
}

export function useDeleteAdminGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (groupId: number) => deleteAdminGroup(groupId),
    onSuccess: async () => {
      await invalidateAdminGroupLists(queryClient);
    },
  });
}

export async function invalidateAdminGroupLists(
  queryClient: ReturnType<typeof useQueryClient>,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: adminKeys.archivedGroups() }),
    queryClient.invalidateQueries({ queryKey: adminKeys.activeGroups() }),
    queryClient.invalidateQueries({ queryKey: adminKeys.users() }),
  ]);
}
