import { useQuery } from '@tanstack/react-query';

import { fetchAdminCoursesStatistics } from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';

export function useAdminCoursesStatistics(enabled = true) {
  return useQuery({
    queryKey: adminKeys.coursesStatistics(),
    queryFn: fetchAdminCoursesStatistics,
    enabled,
  });
}
