import type { User } from '@/types/auth';
import type { AssistantChatContext } from '@/types/assistant';

export function buildAssistantContext(
  pathname: string,
  user: User | null,
  locale: string,
): AssistantChatContext {
  return {
    pathname,
    roles: user?.roles?.map((role) => role.name) ?? [],
    locale,
  };
}
