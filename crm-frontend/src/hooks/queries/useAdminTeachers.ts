import { useQuery } from '@tanstack/react-query';
import { mapStaffUsersToTeachers } from '@/features/admin/lib/mapAdminDashboardData';
import { adminKeys } from './adminQueryKeys';
import { fetchAdminUsersQuery } from './useAdminUsers';

export function useAdminTeachers() {
  return useQuery({
    queryKey: adminKeys.users(),
    queryFn: fetchAdminUsersQuery,
    select: mapStaffUsersToTeachers,
  });
}
