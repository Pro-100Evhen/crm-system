import { useQuery } from '@tanstack/react-query';

import { fetchAdminNotesCount } from '@/api/adminNotes';
import { adminKeys } from './adminQueryKeys';

export function useAdminNotesCount() {
  return useQuery({
    queryKey: adminKeys.notesCount(),
    queryFn: async () => {
      const response = await fetchAdminNotesCount();
      return response.data?.data?.count ?? 0;
    },
  });
}
