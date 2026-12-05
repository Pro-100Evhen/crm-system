import type { ApiSuccessResponse } from './auth';

export interface ChatUser {
  id: number;
  name: string;
  email: string;
  avatar_url?: string | null;
  presence_status?: string | null;
  presence_note?: string | null;
  /** ISO8601, якщо користувача замутили в цьому чаті */
  muted_until?: string | null;
  role?: 'owner' | 'admin' | 'member' | 'observer';
  is_chat_admin?: boolean;
}

export type ChatKind = 'direct' | 'group' | 'class' | 'topic';

export type ChatTopicType =
  | 'general'
  | 'lessons'
  | 'theory'
  | 'video'
  | 'homework_personal'
  | 'custom';

/** Реакції: emoji → кількість */
export type MessageReactionsMap = Record<string, number>;

export interface ChatMessage {
  id: number;
  chat_id: number;
  user_id: number;
  parent_id?: number | null;
  forwarded_from_user_id?: number | null;
  message: string;
  type: 'text' | 'file' | 'video';
  file_url?: string | null;
  file_name?: string | null;
  mime_type?: string | null;
  created_at: string;
  updated_at?: string;
  user?: ChatUser;
  parent?: ChatMessage | null;
  forwarded_from_user?: ChatUser | null;
  reactions?: MessageReactionsMap;
  my_reactions?: string[];
}

export interface Chat {
  id: number;
  title: string | null;
  is_group: boolean;
  kind?: ChatKind;
  group_id?: number | null;
  parent_chat_id?: number | null;
  topic_slug?: string | null;
  topic_type?: ChatTopicType | null;
  student_id?: number | null;
  is_system?: boolean;
  sort_order?: number;
  created_by: number | null;
  created_at?: string;
  updated_at?: string;
  unread_count?: number;
  is_frozen?: boolean;
  /** Чи поточний користувач — власник чату (з pivot chat_user) */
  is_owner?: boolean;
  member_role?: 'owner' | 'admin' | 'member' | 'observer';
  is_silent_observer?: boolean;
  left_at?: string | null;
  /** Мут поточного користувача в цьому чаті (pivot) */
  muted_until?: string | null;
  latest_message?: ChatMessage | null;
  users?: ChatUser[];
  topics?: Chat[];
  group?: { id: number; name: string; default_lesson_url?: string | null } | null;
  student?: { id: number; name: string } | null;
}

export interface MessagesPagination {
  per_page: number;
  next_cursor: string | null;
  prev_cursor: string | null;
  has_more: boolean;
}

export interface MessagesResponseData {
  messages: ChatMessage[];
  pagination: MessagesPagination;
}

export interface PendingFriendRequest {
  id: number;
  user: ChatUser;
  created_at: string;
}

export interface ChatsListsPayload {
  active: Chat[];
  left: Chat[];
}

export type ChatsListApiResponse = ApiSuccessResponse<ChatsListsPayload>;
/** @deprecated Використовуйте ChatsListApiResponse — GET /api/chats повертає { active, left } */
export type ChatsApiResponse = ApiSuccessResponse<Chat[]>;
export type ChatApiResponse = ApiSuccessResponse<Chat>;
export type MessagesApiResponse = ApiSuccessResponse<MessagesResponseData>;
export type MessageApiResponse = ApiSuccessResponse<ChatMessage>;
export type FriendsApiResponse = ApiSuccessResponse<ChatUser[]>;
export type PendingFriendsApiResponse = ApiSuccessResponse<PendingFriendRequest[]>;

export interface MessageSentBroadcastPayload {
  message: ChatMessage;
}

export interface MessageUpdatedBroadcastPayload {
  message: ChatMessage;
}

export interface MessageDeletedBroadcastPayload {
  message_id: number;
  chat_id: number;
}

export interface ReactionToggledBroadcastPayload {
  message_id: number;
  chat_id: number;
  reactions: MessageReactionsMap;
  toggled_by_user_id: number;
  reaction: string;
  added: boolean;
}

/** Подія Echo: оновлено список учасників (кік / додавання). */
export interface ChatMembersUpdatedPayload {
  chat_id: number;
  users: ChatUser[];
}

/** Особистий канал user.{id}: додали до чату або вигнали (немає pivot). */
export interface UserChatMembershipPayload {
  action: 'added_to_chat' | 'removed_from_chat';
  chat_id: number;
  chat?: Chat | null;
}

export interface ToggleReactionResponse {
  added: boolean;
  reactions: MessageReactionsMap;
  my_reactions: string[];
}
