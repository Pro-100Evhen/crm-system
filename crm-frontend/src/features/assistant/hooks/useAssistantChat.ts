import { useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { sendAssistantMessage } from '@/api/assistant';
import { buildAssistantContext } from '@/features/assistant/lib/assistantContext';
import { getApiErrorMessage } from '@/errors';
import { notify } from '@/utils/notify';
import { useAuth } from '@/context/AuthContext';
import { useAssistantStore } from '@/stores/assistantStore';
import type { AssistantMessage, AssistantMessageRole } from '@/types/assistant';

function createMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function toHistory(messages: AssistantMessage[]) {
  return messages.map(({ role, content }) => ({ role, content }));
}

export function useAssistantChat() {
  const { user } = useAuth();
  const location = useLocation();
  const { i18n } = useTranslation();
  const messages = useAssistantStore((state) => state.messages);
  const addMessage = useAssistantStore((state) => state.addMessage);
  const appendMessages = useAssistantStore((state) => state.appendMessages);
  const clearMessages = useAssistantStore((state) => state.clearMessages);

  const mutation = useMutation({
    mutationFn: sendAssistantMessage,
    onError: (error) => {
      notify(getApiErrorMessage(error), 'error');
    },
  });

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || mutation.isPending) return;

      const userMessage: AssistantMessage = {
        id: createMessageId(),
        role: 'user',
        content: trimmed,
      };

      const historyForApi: Array<{ role: AssistantMessageRole; content: string }> = toHistory(
        useAssistantStore.getState().messages,
      );

      addMessage(userMessage);

      const { reply } = await mutation.mutateAsync({
        message: trimmed,
        history: historyForApi,
        context: buildAssistantContext(location.pathname, user, i18n.language),
      });

      appendMessages([
        {
          id: createMessageId(),
          role: 'assistant',
          content: reply,
        },
      ]);
    },
    [addMessage, appendMessages, i18n.language, location.pathname, mutation, user],
  );

  return {
    messages,
    sendMessage,
    clearMessages,
    isSending: mutation.isPending,
  };
}
