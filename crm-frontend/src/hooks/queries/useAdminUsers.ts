import { useQuery } from '@tanstack/react-query';
import { fetchAdminUsers } from '@/api/admin';
import type { StaffListUser } from '@/types/admin';
import { adminKeys } from './adminQueryKeys';

export async function fetchAdminUsersQuery(): Promise<StaffListUser[]> {
  const response = await fetchAdminUsers();
  if (response.data?.status !== 'success') {
    return [];
  }
  const rawUsers = response.data.data as StaffListUser[] | undefined;
  return Array.isArray(rawUsers) ? rawUsers : [];
}

export function useAdminUsers() {
  return useQuery({
    queryKey: adminKeys.users(),
    queryFn: fetchAdminUsersQuery,
  });
}
