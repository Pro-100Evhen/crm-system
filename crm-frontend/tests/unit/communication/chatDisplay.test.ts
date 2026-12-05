import { describe, expect, it } from 'vitest';
import {
  formatListPreview,
  formatMessageTime,
  getChatInitials,
  getChatTitle,
} from '@/utils/chatDisplay';
import type { Chat } from '@/types/chat';

describe('communication/chatDisplay', () => {
  it('getChatTitle uses explicit title', () => {
    const chat = { id: 1, title: 'Team', is_group: true, users: [] } as Chat;
    expect(getChatTitle(chat, 1)).toBe('Team');
  });

  it('getChatTitle uses other user name in private chat', () => {
    const chat = {
      id: 2,
      is_group: false,
      users: [
        { id: 1, name: 'Me' },
        { id: 2, name: 'Alice' },
      ],
    } as Chat;
    expect(getChatTitle(chat, 1)).toBe('Alice');
  });

  it('getChatInitials from two-word name', () => {
    expect(getChatInitials('John Doe')).toBe('JD');
  });

  it('formatListPreview truncates long messages', () => {
    const long = 'a'.repeat(60);
    expect(formatListPreview(long, 10)).toBe(`${'a'.repeat(10)}…`);
  });

  it('formatMessageTime returns empty for invalid date', () => {
    expect(formatMessageTime('invalid')).toBe('');
  });

  it('formatMessageTime formats valid ISO time', () => {
    expect(formatMessageTime('2026-06-10T14:30:00.000Z')).toMatch(/\d{2}:\d{2}/);
  });
});
