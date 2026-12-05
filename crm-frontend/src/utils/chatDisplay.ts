import type { Chat } from '@/types/chat';

export function getChatTitle(chat: Chat, currentUserId: number): string {
  if (chat.title) {
    return chat.title;
  }
  if (!chat.is_group && chat.users?.length) {
    const other = chat.users.find((u) => u.id !== currentUserId);
    return other?.name ?? 'Приватний чат';
  }
  if (chat.users?.length) {
    return chat.users.map((u) => u.name).join(', ');
  }
  return `Чат #${chat.id}`;
}

export function getChatInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}

export function formatListPreview(message: string, max = 48): string {
  const trimmed = message.trim();
  if (trimmed.length <= max) {
    return trimmed;
  }
  return `${trimmed.slice(0, max)}…`;
}
