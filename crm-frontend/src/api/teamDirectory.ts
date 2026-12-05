import { api } from '@/lib/http/client';
import type { ApiSuccessResponse } from '@/types/auth';
import type { TeamDirectoryPayload, TeamDirectoryQueryParams } from '@/types/teamDirectory';

export async function fetchTeamDirectory(params?: TeamDirectoryQueryParams) {
  const { data } = await api.get<ApiSuccessResponse<TeamDirectoryPayload>>('/api/team/directory', {
    params,
  });
  return data.data;
}
