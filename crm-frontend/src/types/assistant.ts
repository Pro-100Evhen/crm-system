export type AssistantMessageRole = 'user' | 'assistant';

export interface AssistantMessage {
  id: string;
  role: AssistantMessageRole;
  content: string;
}

export interface AssistantChatContext {
  pathname: string;
  roles: string[];
  locale: string;
}

export interface AssistantChatPayload {
  message: string;
  history: Array<{ role: AssistantMessageRole; content: string }>;
  context: AssistantChatContext;
}

export interface AssistantChatResponse {
  reply: string;
}
