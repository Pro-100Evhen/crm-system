import { useQuery } from '@tanstack/react-query';

import { fetchAdminGroups } from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';

export function useAdminActiveGroups(enabled = true) {
  return useQuery({
    queryKey: adminKeys.activeGroups(),
    queryFn: () => fetchAdminGroups(false),
    enabled,
  });
}
