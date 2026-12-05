import type { NavigateFunction } from 'react-router-dom';

import { createChat } from '@/api/chat';

const ACTIVE_CHAT_STORAGE_KEY = 'crm_communication_active_chat_id';

export async function openPrivateChatWithUser(
  userId: number,
  navigate: NavigateFunction,
  fromPath?: string,
): Promise<number> {
  const chat = await createChat({ user_ids: [userId] });
  localStorage.setItem(ACTIVE_CHAT_STORAGE_KEY, String(chat.id));
  navigate('/communication/direct', fromPath ? { state: { from: fromPath } } : undefined);
  return chat.id;
}
