import { api } from '@/lib/http/client';
import type { ApiSuccessResponse } from '@/types/auth';
import type { AssistantChatPayload, AssistantChatResponse } from '@/types/assistant';

export async function sendAssistantMessage(
  payload: AssistantChatPayload,
): Promise<AssistantChatResponse> {
  const { data } = await api.post<ApiSuccessResponse<AssistantChatResponse>>(
    '/api/assistant/chat',
    payload,
  );
  return data.data;
}
