import { api } from '@/lib/http/client';
import type { ApiSuccessResponse } from '@/types/auth';
import type { RegisterManagerOption } from '@/types/register';

export async function searchRegistrationManagers(query: string): Promise<RegisterManagerOption[]> {
  const { data } = await api.get<ApiSuccessResponse<RegisterManagerOption[]>>(
    '/api/register/managers/search',
    { params: { q: query } },
  );

  return data.data ?? [];
}
