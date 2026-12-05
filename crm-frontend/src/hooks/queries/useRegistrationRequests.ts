import { useQuery } from '@tanstack/react-query';
import { fetchRegistrationRequests } from '@/api/admin';
import { adminKeys } from './adminQueryKeys';

export function useRegistrationRequests() {
  return useQuery({
    queryKey: adminKeys.registrationRequests(),
    queryFn: fetchRegistrationRequests,
  });
}
