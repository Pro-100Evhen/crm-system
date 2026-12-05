import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchTeamDirectory } from '@/api/teamDirectory';
import type { TeamDirectoryQueryParams } from '@/types/teamDirectory';

export const teamDirectoryKeys = {
  all: ['team-directory'] as const,
  list: (params: TeamDirectoryQueryParams) => [...teamDirectoryKeys.all, params] as const,
};

export function useTeamDirectory(params: TeamDirectoryQueryParams) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: teamDirectoryKeys.list(params),
    queryFn: () => fetchTeamDirectory(params),
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  const { refetch, ...queryState } = query;

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: teamDirectoryKeys.list(params),
    });
    return refetch({ cancelRefetch: true });
  }, [params, queryClient, refetch]);

  return {
    ...queryState,
    refetch,
    refresh,
  };
}
