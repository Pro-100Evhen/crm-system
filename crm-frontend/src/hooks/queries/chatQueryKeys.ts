export const chatKeys = {
  all: ['chat'] as const,
  list: () => [...chatKeys.all, 'list'] as const,
  messages: (chatId: number) => [...chatKeys.all, 'messages', chatId] as const,
  friends: () => [...chatKeys.all, 'friends'] as const,
};
