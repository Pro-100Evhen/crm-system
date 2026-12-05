import axios from 'axios';
import { api } from '@/lib/http/client';
import { toast } from '@/utils/notify';
import { logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import type {
  Chat,
  ChatApiResponse,
  ChatMessage,
  ChatUser,
  ChatsListApiResponse,
  ChatsListsPayload,
  FriendsApiResponse,
  MessageApiResponse,
  MessagesApiResponse,
  PendingFriendRequest,
  PendingFriendsApiResponse,
  ToggleReactionResponse,
} from '@/types/chat';
import type { ApiSuccessResponse } from '@/types/auth';

export interface CreateChatPayload {
  user_ids: number[];
  title?: string;
}

export interface SendMessagePayload {
  message: string;
  type?: 'text' | 'file';
  parent_id?: number;
  forwarded_from_user_id?: number;
}

export type DeleteMessageType = 'for_me' | 'for_everyone';

function normalizeChat(chat: Chat): Chat {
  return typeof chat.id === 'string' ? { ...chat, id: Number(chat.id) } : chat;
}

export async function getChats(): Promise<ChatsListsPayload> {
  const { data } = await api.get<ChatsListApiResponse>('/api/chats');
  const raw = data.data;
  if (!raw || typeof raw !== 'object') {
    return { active: [], left: [] };
  }
  const active = Array.isArray(raw.active) ? raw.active.map(normalizeChat) : [];
  const left = Array.isArray(raw.left) ? raw.left.map(normalizeChat) : [];
  return { active, left };
}

export async function getChatById(chatId: number): Promise<Chat> {
  const { data: body } = await api.get<ChatApiResponse>(`/api/chats/${chatId}`, {
    skip403Notify: true,
  });
  const chat = body?.data;
  if (!chat || chat.id == null) {
    throw new Error('Invalid chat response from server');
  }
  return normalizeChat(chat);
}

export async function createChat(payload: CreateChatPayload): Promise<Chat> {
  const { data: body } = await api.post<ChatApiResponse>('/api/chats', payload);
  const chat = body?.data;
  if (!chat || chat.id == null) {
    throw new Error('Invalid chat response from server');
  }
  return typeof chat.id === 'string' ? { ...chat, id: Number(chat.id) } : chat;
}

export async function addChatParticipants(chatId: number, userIds: number[]): Promise<Chat> {
  const { data: body } = await api.post<ChatApiResponse>(
    `/api/chats/${chatId}/participants`,
    { user_ids: userIds },
    { skip403Notify: true },
  );
  const chat = body?.data;
  if (!chat || chat.id == null) {
    throw new Error('Invalid chat response from server');
  }
  const normalized = typeof chat.id === 'string' ? { ...chat, id: Number(chat.id) } : chat;
  toast.success('Учасників додано до чату');
  return normalized;
}

export async function destroyGroupChat(chatId: number): Promise<void> {
  await api.delete(`/api/chats/${chatId}/destroy-group`, { skip403Notify: true });
}

export async function muteChatUser(
  chatId: number,
  payload: { user_id: number; duration_minutes?: number; muted_until?: string },
): Promise<Chat> {
  const { data: body } = await api.post<ChatApiResponse>(
    `/api/chats/${chatId}/mute-user`,
    payload,
    {
      skip403Notify: true,
    },
  );
  const chat = body?.data;
  if (!chat || chat.id == null) {
    throw new Error('Invalid chat response from server');
  }
  return typeof chat.id === 'string' ? { ...chat, id: Number(chat.id) } : chat;
}

export async function unmuteChatUser(chatId: number, userId: number): Promise<Chat> {
  const { data: body } = await api.post<ChatApiResponse>(
    `/api/chats/${chatId}/unmute-user`,
    { user_id: userId },
    { skip403Notify: true },
  );
  const chat = body?.data;
  if (!chat || chat.id == null) {
    throw new Error('Invalid chat response from server');
  }
  return typeof chat.id === 'string' ? { ...chat, id: Number(chat.id) } : chat;
}

export async function kickChatUser(chatId: number, userId: number): Promise<Chat> {
  try {
    const { data: body } = await api.post<ChatApiResponse>(
      `/api/chats/${chatId}/kick-user`,
      { user_id: userId },
      { skip403Notify: true },
    );
    const chat = body?.data;
    if (!chat || chat.id == null) {
      const msg =
        body &&
        typeof body === 'object' &&
        'message' in body &&
        typeof (body as { message?: string }).message === 'string'
          ? (body as { message: string }).message
          : 'Invalid chat response from server';
      logError('ChatApi', ERROR_MESSAGES.chat.kickFailed, body);
      throw new Error(msg);
    }
    const normalized = typeof chat.id === 'string' ? { ...chat, id: Number(chat.id) } : chat;
    toast.success('Учасника вигнано з чату');
    return normalized;
  } catch (e) {
    if (axios.isAxiosError(e)) {
      logError('ChatApi', ERROR_MESSAGES.chat.kickFailed, {
        status: e.response?.status,
        data: e.response?.data,
      });
    } else {
      logError('ChatApi', ERROR_MESSAGES.chat.kickFailed, e);
    }
    throw e;
  }
}

export async function rejoinChat(chatId: number): Promise<Chat> {
  const { data: body } = await api.post<ChatApiResponse>(
    `/api/chats/${chatId}/rejoin`,
    {},
    { skip403Notify: true },
  );
  const chat = body?.data;
  if (!chat || chat.id == null) {
    throw new Error('Invalid chat response from server');
  }
  const normalized = typeof chat.id === 'string' ? { ...chat, id: Number(chat.id) } : chat;
  toast.success('Ви знову в чаті');
  return normalized;
}

export async function getMessages(
  chatId: number,
  cursor?: string | null,
): Promise<MessagesApiResponse['data']> {
  const { data } = await api.get<MessagesApiResponse>(`/api/chats/${chatId}/messages`, {
    params: {
      per_page: 30,
      ...(cursor ? { cursor } : {}),
    },
    skip403Notify: true,
  });
  return data.data;
}

export async function sendMessage(
  chatId: number,
  payload: SendMessagePayload,
): Promise<ChatMessage> {
  const { data } = await api.post<MessageApiResponse>(`/api/chats/${chatId}/messages`, payload, {
    skip403Notify: true,
  });
  return data.data;
}

export async function updateMessageApi(
  chatId: number,
  messageId: number,
  message: string,
): Promise<ChatMessage> {
  const { data } = await api.patch<MessageApiResponse>(
    `/api/chats/${chatId}/messages/${messageId}`,
    { message },
    { skip403Notify: true },
  );
  return data.data;
}

export async function deleteMessageApi(
  chatId: number,
  messageId: number,
  type: DeleteMessageType,
): Promise<void> {
  await api.delete(`/api/chats/${chatId}/messages/${messageId}`, {
    data: { type },
    skip403Notify: true,
  });
}

export async function toggleReactionApi(
  chatId: number,
  messageId: number,
  reaction: string,
): Promise<ToggleReactionResponse> {
  const { data } = await api.post<ApiSuccessResponse<ToggleReactionResponse>>(
    `/api/chats/${chatId}/messages/${messageId}/reactions`,
    { reaction },
    { skip403Notify: true },
  );
  return data.data as ToggleReactionResponse;
}

export async function clearChatHistory(chatId: number): Promise<void> {
  await api.post(`/api/chats/${chatId}/clear-history`, {}, { skip403Notify: true });
}

export async function leaveChatApi(chatId: number): Promise<void> {
  await api.post(`/api/chats/${chatId}/leave`, {}, { skip403Notify: true });
}

export async function joinChatApi(chatId: number): Promise<void> {
  await api.post(`/api/chats/${chatId}/join`, {}, { skip403Notify: true });
}

export async function getFriends(search?: string): Promise<ChatUser[]> {
  const { data } = await api.get<FriendsApiResponse>('/api/friends', {
    params: search ? { search } : undefined,
  });
  return data.data ?? [];
}

export interface ClassGroupSearchItem {
  id: number;
  name: string;
  teacher: { id: number; name: string } | null;
  has_class_chat: boolean;
}

export async function searchClassChatGroups(query?: string): Promise<ClassGroupSearchItem[]> {
  const { data } = await api.get<ApiSuccessResponse<ClassGroupSearchItem[]>>(
    '/api/class-chats/groups/search',
    { params: query ? { q: query } : undefined },
  );
  return data.data ?? [];
}

export async function createClassChatForGroup(groupId: number): Promise<Chat> {
  const { data: body } = await api.post<ChatApiResponse>(
    `/api/groups/${groupId}/class-chat`,
    {},
    { skip403Notify: true },
  );
  const chat = body?.data;
  if (!chat || chat.id == null) {
    throw new Error('Invalid class chat response from server');
  }
  return normalizeChat(chat);
}

export async function getClassChatTopics(classChatId: number): Promise<Chat[]> {
  const { data } = await api.get<ApiSuccessResponse<Chat[]>>(`/api/chats/${classChatId}/topics`);
  return (data.data ?? []).map(normalizeChat);
}

export async function createClassChatTopic(
  classChatId: number,
  payload: { title: string; slug?: string },
): Promise<Chat> {
  const { data: body } = await api.post<ChatApiResponse>(
    `/api/chats/${classChatId}/topics`,
    payload,
  );
  const chat = body?.data;
  if (!chat || chat.id == null) {
    throw new Error('Invalid topic response from server');
  }
  return normalizeChat(chat);
}

export async function updateClassChatTopic(topicId: number, title: string): Promise<Chat> {
  const { data: body } = await api.patch<ChatApiResponse>(`/api/chats/${topicId}/topic`, {
    title,
  });
  const chat = body?.data;
  if (!chat || chat.id == null) {
    throw new Error('Invalid topic response from server');
  }
  return normalizeChat(chat);
}

export async function deleteClassChatTopic(topicId: number): Promise<void> {
  await api.delete(`/api/chats/${topicId}/topic`, { skip403Notify: true });
}

export async function sendChatMediaMessage(
  chatId: number,
  file: File,
  caption?: string,
): Promise<ChatMessage> {
  const formData = new FormData();
  formData.append('file', file);
  if (caption?.trim()) {
    formData.append('message', caption.trim());
  }

  const { data } = await api.post<MessageApiResponse>(
    `/api/chats/${chatId}/messages/media`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      skip403Notify: true,
    },
  );
  return data.data;
}

export async function updateStaffParticipation(
  classChatId: number,
  participate: boolean,
): Promise<{ participate: boolean; topics: Chat[] }> {
  const { data } = await api.patch<ApiSuccessResponse<{ participate: boolean; topics: Chat[] }>>(
    `/api/chats/${classChatId}/staff-participation`,
    { participate },
  );
  return {
    participate: data.data?.participate ?? participate,
    topics: (data.data?.topics ?? []).map(normalizeChat),
  };
}

export async function updateClassChatMemberRole(
  chatId: number,
  userId: number,
  role: 'admin' | 'member',
): Promise<Chat> {
  const { data: body } = await api.patch<ChatApiResponse>(
    `/api/chats/${chatId}/members/${userId}/role`,
    { role },
    { skip403Notify: true },
  );
  const chat = body?.data;
  if (!chat || chat.id == null) {
    throw new Error('Invalid chat response from server');
  }
  return normalizeChat(chat);
}

export async function getPendingFriendRequests(): Promise<PendingFriendRequest[]> {
  const { data } = await api.get<PendingFriendsApiResponse>('/api/friends/pending');
  return data.data ?? [];
}

export async function discoverFriends(search?: string): Promise<ChatUser[]> {
  const { data } = await api.get<FriendsApiResponse>('/api/friends/discover', {
    params: search ? { search } : undefined,
  });
  return data.data ?? [];
}

export async function sendFriendRequest(friendId: number): Promise<void> {
  await api.post('/api/friends/request', { friend_id: friendId });
}

export async function acceptFriendRequest(userId: number): Promise<void> {
  await api.post('/api/friends/accept', { user_id: userId });
}
