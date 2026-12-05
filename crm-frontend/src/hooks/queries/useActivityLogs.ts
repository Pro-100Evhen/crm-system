import { useQuery } from '@tanstack/react-query';

import { fetchActivityLogs } from '@/api/admin';
import type { ActivityLogsQueryParams } from '@/types/activityLog';
import { adminKeys } from './adminQueryKeys';

export function useActivityLogs(params: ActivityLogsQueryParams) {
  return useQuery({
    queryKey: adminKeys.logs(params),
    queryFn: async () => {
      const res = await fetchActivityLogs(params);
      if (res.data?.status !== 'success') {
        return { logs: [], pagination: null };
      }
      const responseData = res.data.data;
      return {
        logs: responseData.data ?? [],
        pagination: responseData,
      };
    },
  });
}
