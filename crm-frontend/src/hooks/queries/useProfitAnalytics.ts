import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchProfitAnalytics } from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import type { ProfitAnalyticsQueryParams } from '@/types/profitAnalytics';

export function useProfitAnalytics(params: ProfitAnalyticsQueryParams, enabled = true) {
  const queryParams = {
    period: params.period,
    from: params.from,
    to: params.to,
    anchor: params.anchor,
  };

  return useQuery({
    queryKey: adminKeys.profit(queryParams),
    queryFn: () => fetchProfitAnalytics(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}
