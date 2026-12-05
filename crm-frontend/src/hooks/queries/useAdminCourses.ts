import { useQuery } from '@tanstack/react-query';

import { fetchAdminCourses } from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';

export function useAdminCourses(enabled = true) {
  return useQuery({
    queryKey: adminKeys.courses(),
    queryFn: fetchAdminCourses,
    enabled,
  });
}
