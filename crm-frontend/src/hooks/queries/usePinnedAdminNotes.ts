import { useQuery } from '@tanstack/react-query';

import { fetchPinnedAdminNotes } from '@/api/adminNotes';
import { adminKeys } from './adminQueryKeys';

export function usePinnedAdminNotes(limit = 5) {
  return useQuery({
    queryKey: adminKeys.pinnedNotes(limit),
    queryFn: async () => {
      const response = await fetchPinnedAdminNotes(limit);
      if (response.data?.status !== 'success') {
        return [];
      }

      return response.data.data ?? [];
    },
  });
}
