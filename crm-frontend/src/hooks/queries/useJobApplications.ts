import { useQuery } from '@tanstack/react-query';
import { fetchAdminVacancies, fetchJobApplications } from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import type { JobApplication } from '@/types/careers';

export function useAdminVacancies() {
  return useQuery({
    queryKey: adminKeys.jobVacancies(),
    queryFn: fetchAdminVacancies,
  });
}

export function useJobApplications(options?: { enabled?: boolean }) {
  return useQuery<JobApplication[]>({
    queryKey: adminKeys.jobApplications(),
    queryFn: fetchJobApplications,
    enabled: options?.enabled ?? true,
  });
}
