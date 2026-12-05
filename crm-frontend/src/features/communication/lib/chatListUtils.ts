import type { Chat, ChatUser } from '@/types/chat';
import { getChatTitle } from '@/utils/chatDisplay';

export type ChatListFilter = 'all' | 'unread' | 'groups';

export function sortChatsForSidebar(chats: Chat[]): Chat[] {
  return [...chats].sort((left, right) => {
    const leftUnread = (left.unread_count ?? 0) > 0 ? 1 : 0;
    const rightUnread = (right.unread_count ?? 0) > 0 ? 1 : 0;
    if (leftUnread !== rightUnread) {
      return rightUnread - leftUnread;
    }

    const leftTime = left.latest_message?.created_at ?? left.updated_at ?? '';
    const rightTime = right.latest_message?.created_at ?? right.updated_at ?? '';
    return rightTime.localeCompare(leftTime);
  });
}

export function filterChatsForSidebar(
  chats: Chat[],
  filter: ChatListFilter,
  search: string,
  currentUserId: number,
): Chat[] {
  let result = chats;

  if (filter === 'unread') {
    result = result.filter((chat) => (chat.unread_count ?? 0) > 0);
  } else if (filter === 'groups') {
    result = result.filter((chat) => chat.is_group);
  }

  const query = search.trim().toLowerCase();
  if (query) {
    result = result.filter((chat) =>
      getChatTitle(chat, currentUserId).toLowerCase().includes(query),
    );
  }

  return sortChatsForSidebar(result);
}

export function getChatOtherUser(chat: Chat, currentUserId: number): ChatUser | undefined {
  if (chat.is_group) {
    return undefined;
  }

  return chat.users?.find((member) => member.id !== currentUserId);
}

export function getChatLastActivityAt(chat: Chat): string | null {
  return chat.latest_message?.created_at ?? chat.updated_at ?? null;
}
