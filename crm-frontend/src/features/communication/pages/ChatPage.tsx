import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  clearChatHistory,
  deleteMessageApi,
  destroyGroupChat,
  getChats,
  getClassChatTopics,
  getMessages,
  leaveChatApi,
  rejoinChat,
  sendMessage,
  sendChatMediaMessage,
  toggleReactionApi,
  updateMessageApi,
  updateStaffParticipation,
} from '@/api/chat';
import type {
  Chat,
  ChatMessage,
  ChatMembersUpdatedPayload,
  ChatUser,
  MessageDeletedBroadcastPayload,
  ReactionToggledBroadcastPayload,
  UserChatMembershipPayload,
} from '@/types/chat';
import type { DeleteMessageType } from '@/api/chat';
import ChatSidebar from '@/features/communication/components/ChatSidebar';
import ChatWindow from '@/features/communication/components/ChatWindow';
import ConfirmationModal, {
  type ConfirmationRequest,
} from '@/features/communication/components/ConfirmationModal';
import CreateChatModal from '@/features/communication/components/CreateChatModal';
import CreateGroupChatModal from '@/features/communication/components/CreateGroupChatModal';
import ClassChatTopicsPanel from '@/features/communication/components/ClassChatTopicsPanel';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage, isChatLeftForbiddenError, logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import { notify } from '@/utils/notify';
import echo from '@/lib/echo';

const ACTIVE_CHAT_STORAGE_KEY = 'crm_communication_active_chat_id';

function readStoredChatId(): number | null {
  try {
    const raw = localStorage.getItem(ACTIVE_CHAT_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const id = Number(raw);
    return Number.isFinite(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

function persistActiveChatId(id: number | null): void {
  try {
    if (id == null) {
      localStorage.removeItem(ACTIVE_CHAT_STORAGE_KEY);
    } else {
      localStorage.setItem(ACTIVE_CHAT_STORAGE_KEY, String(id));
    }
  } catch {
    // localStorage may be unavailable (private mode, quota)
  }
}

import { sortChatsForSidebar } from '@/features/communication/lib/chatListUtils';
import { useMediaQuery } from '@/hooks/useMediaQuery';

type MobileChatPane = 'list' | 'topics' | 'chat';

function normalizeBroadcastChat(chat: Chat): Chat {
  return typeof chat.id === 'string' ? { ...chat, id: Number(chat.id) } : { ...chat };
}

export default function ChatPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const currentUserId = user?.id ?? 0;

  const [activeChats, setActiveChats] = useState<Chat[]>([]);
  const [leftChats, setLeftChats] = useState<Chat[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<number | null>(() => readStoredChatId());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [staffParticipationBusy, setStaffParticipationBusy] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [classTopics, setClassTopics] = useState<Chat[]>([]);
  const [selectedClassChatId, setSelectedClassChatId] = useState<number | null>(null);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmationRequest | null>(null);
  const [mobilePane, setMobilePane] = useState<MobileChatPane>('list');
  const isCompactChatLayout = useMediaQuery('(max-width: 1023px)');

  const allChats = useMemo(() => [...activeChats, ...leftChats], [activeChats, leftChats]);

  const memberChannelIdsKey = useMemo(() => {
    const ids = new Set(activeChats.map((chat) => chat.id));
    classTopics.forEach((topic) => ids.add(topic.id));
    return [...ids].sort((a, b) => a - b).join(',');
  }, [activeChats, classTopics]);

  const selectedClassChatIdRef = useRef<number | null>(selectedClassChatId);

  useEffect(() => {
    selectedClassChatIdRef.current = selectedClassChatId;
  }, [selectedClassChatId]);

  const classTopicIdsRef = useRef<number[]>([]);

  useEffect(() => {
    classTopicIdsRef.current = classTopics.map((topic) => topic.id);
  }, [classTopics]);

  const requestConfirmation = useCallback((request: ConfirmationRequest) => {
    setConfirmRequest(request);
  }, []);

  const closeConfirmation = useCallback(() => {
    setConfirmRequest(null);
  }, []);

  const activeMessageChat = useMemo(() => {
    if (!selectedChatId) {
      return null;
    }
    const fromList = allChats.find((c) => c.id === selectedChatId);
    if (fromList) {
      return fromList;
    }
    return classTopics.find((topic) => topic.id === selectedChatId) ?? null;
  }, [allChats, classTopics, selectedChatId]);

  const selectedClassChat = useMemo(
    () =>
      selectedClassChatId != null
        ? (allChats.find((chat) => chat.id === selectedClassChatId) ?? null)
        : null,
    [allChats, selectedClassChatId],
  );

  const isStaffModerator = useMemo(() => {
    const roleNames = user?.roles?.map((role) => role.name) ?? [];
    return roleNames.includes('admin') || roleNames.includes('manager');
  }, [user?.roles]);

  const isTeacher = useMemo(
    () => user?.roles?.some((role) => role.name === 'teacher') ?? false,
    [user?.roles],
  );

  const canManageClassChat = Boolean(
    selectedClassChat &&
    (isStaffModerator ||
      (isTeacher && !selectedClassChat.is_silent_observer) ||
      (!selectedClassChat.is_silent_observer &&
        (selectedClassChat.is_owner ||
          selectedClassChat.member_role === 'admin' ||
          selectedClassChat.member_role === 'owner'))),
  );

  const canToggleStaffParticipation = Boolean(
    isStaffModerator && selectedClassChatId != null && activeMessageChat?.kind === 'topic',
  );

  const handleToggleStaffParticipation = useCallback(
    async (participate: boolean) => {
      if (!selectedClassChatId) {
        return;
      }

      setStaffParticipationBusy(true);
      try {
        const { topics } = await updateStaffParticipation(selectedClassChatId, participate);
        setClassTopics(topics);

        const patchClassChat = (chat: Chat): Chat => ({
          ...chat,
          is_silent_observer: !participate,
          member_role: participate ? 'member' : 'observer',
        });

        setActiveChats((prev) =>
          prev.map((chat) => (chat.id === selectedClassChatId ? patchClassChat(chat) : chat)),
        );
      } catch (error) {
        logError('Chat', ERROR_MESSAGES.chat.sendFailed, error);
        notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.sendFailed), 'error');
      } finally {
        setStaffParticipationBusy(false);
      }
    },
    [selectedClassChatId],
  );

  const messagesBootstrapKey = useMemo(() => {
    if (!selectedChatId) {
      return 'none';
    }
    if (!activeMessageChat) {
      return `${selectedChatId}-pending`;
    }
    if (activeMessageChat.left_at) {
      return `${selectedChatId}-left`;
    }
    return `${selectedChatId}-open`;
  }, [selectedChatId, activeMessageChat]);

  const syncFrozenFromLeftError = useCallback(
    (error: unknown): boolean => {
      if (!selectedChatId || !isChatLeftForbiddenError(error)) {
        return false;
      }
      const id = selectedChatId;
      setActiveChats((prev) => prev.filter((c) => c.id !== id));
      setLeftChats((prev) => prev.filter((c) => c.id !== id));
      setMessages([]);
      setSelectedChatId((current) => {
        if (current === id) {
          persistActiveChatId(null);
          return null;
        }
        return current;
      });
      return true;
    },
    [selectedChatId],
  );

  const refreshClassTopics = useCallback(
    async (classChatId?: number) => {
      const id = classChatId ?? selectedClassChatId;
      if (id == null) {
        return;
      }

      try {
        const topics = await getClassChatTopics(id);
        setClassTopics(topics);
      } catch (error) {
        logError('Chat', ERROR_MESSAGES.chat.createFailed, error);
      }
    },
    [selectedClassChatId],
  );

  const openClassChat = useCallback(
    async (classChatId: number, options?: { openTopicId?: number | null }) => {
      setSelectedClassChatId(classChatId);
      try {
        const topics = await getClassChatTopics(classChatId);
        setClassTopics(topics);
        const general = topics.find((topic) => topic.topic_slug === 'general') ?? topics[0];
        const topicToOpen = options?.openTopicId ?? null;

        if (topicToOpen) {
          setSelectedChatId(topicToOpen);
          persistActiveChatId(topicToOpen);
          if (isCompactChatLayout) {
            setMobilePane('chat');
          }
          return;
        }

        if (isCompactChatLayout) {
          if (general) {
            setSelectedChatId(general.id);
            persistActiveChatId(general.id);
          }
          setMobilePane('topics');
          return;
        }

        if (general) {
          setSelectedChatId(general.id);
          persistActiveChatId(general.id);
        }
      } catch (error) {
        logError('Chat', ERROR_MESSAGES.chat.createFailed, error);
        setSelectedClassChatId(null);
        setClassTopics([]);
        notify(ERROR_MESSAGES.chat.createFailed, 'error');
      }
    },
    [isCompactChatLayout],
  );

  const selectChat = useCallback(
    (id: number | null) => {
      if (id === null) {
        setSelectedChatId(null);
        setSelectedClassChatId(null);
        setClassTopics([]);
        persistActiveChatId(null);
        setMobilePane('list');
        return;
      }

      const chat = allChats.find((item) => item.id === id);
      if (chat?.kind === 'class') {
        void openClassChat(id);
        return;
      }

      setSelectedClassChatId(null);
      setClassTopics([]);
      setSelectedChatId(id);
      persistActiveChatId(id);
      if (isCompactChatLayout) {
        setMobilePane('chat');
      }
    },
    [allChats, isCompactChatLayout, openClassChat],
  );

  const handleSelectTopic = useCallback(
    (topicId: number) => {
      setSelectedChatId(topicId);
      persistActiveChatId(topicId);
      if (isCompactChatLayout) {
        setMobilePane('chat');
      }
    },
    [isCompactChatLayout],
  );

  const handleMobileBack = useCallback(() => {
    if (isCompactChatLayout && mobilePane === 'chat' && selectedClassChat) {
      setMobilePane('topics');
      return;
    }
    selectChat(null);
  }, [isCompactChatLayout, mobilePane, selectChat, selectedClassChat]);

  const loadChats = useCallback(async () => {
    setChatsLoading(true);
    try {
      const { active, left } = await getChats();
      setActiveChats(active);
      setLeftChats(left);

      const storedId = readStoredChatId();
      if (storedId == null) {
        return;
      }

      const directMatch = [...active, ...left].find((chat) => chat.id === storedId);
      if (directMatch) {
        if (directMatch.kind === 'class') {
          await openClassChat(directMatch.id);
        } else {
          setSelectedClassChatId(null);
          setClassTopics([]);
          setSelectedChatId(storedId);
          if (window.matchMedia('(max-width: 1023px)').matches) {
            setMobilePane('chat');
          }
        }
        return;
      }

      const classChats = active.filter((chat) => chat.kind === 'class');
      for (const classChat of classChats) {
        try {
          const topics = await getClassChatTopics(classChat.id);
          const topicMatch = topics.find((topic) => topic.id === storedId);
          if (topicMatch) {
            setSelectedClassChatId(classChat.id);
            setClassTopics(topics);
            setSelectedChatId(topicMatch.id);
            if (window.matchMedia('(max-width: 1023px)').matches) {
              setMobilePane('chat');
            }
            return;
          }
        } catch {
          // ignore per-class topic restore errors
        }
      }

      persistActiveChatId(null);
      setSelectedChatId((current) => (current === storedId ? null : current));
      setSelectedClassChatId(null);
      setClassTopics([]);
    } catch (error) {
      logError('Chat', ERROR_MESSAGES.chat.loadChatsFailed, error);
      notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.loadChatsFailed), 'error');
    } finally {
      setChatsLoading(false);
    }
  }, [openClassChat]);

  useEffect(() => {
    void loadChats();
  }, [loadChats]);

  useEffect(() => {
    const ids = memberChannelIdsKey
      .split(',')
      .map((s) => Number(s))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (ids.length === 0) {
      return;
    }

    const applyUsers = (chatId: number, users: ChatUser[]) => {
      const patch = (prev: Chat[]) => prev.map((c) => (c.id === chatId ? { ...c, users } : c));
      setActiveChats(patch);
      setLeftChats(patch);
      setClassTopics((prev) =>
        prev.map((topic) => (topic.id === chatId ? { ...topic, users } : topic)),
      );
    };

    const channelIds: number[] = [];

    for (const id of ids) {
      const handler = (payload: unknown) => {
        const data = payload as ChatMembersUpdatedPayload;
        if (data?.chat_id === id && Array.isArray(data.users)) {
          applyUsers(id, data.users);

          const classChatId = selectedClassChatIdRef.current;
          if (
            classChatId != null &&
            (id === classChatId || classTopicIdsRef.current.includes(id))
          ) {
            void refreshClassTopics(classChatId);
          }
        }
      };
      echo.private(`chat.${id}`).listen('.chat.members.updated', handler);
      channelIds.push(id);
    }

    return () => {
      for (const id of channelIds) {
        echo.private(`chat.${id}`).stopListening('.chat.members.updated');
      }
    };
  }, [memberChannelIdsKey, refreshClassTopics]);

  useEffect(() => {
    if (!currentUserId || currentUserId <= 0) {
      return;
    }
    const channel = echo.private(`user.${currentUserId}`);
    const handler = (payload: unknown) => {
      const data = payload as UserChatMembershipPayload;
      const cid = data?.chat_id;
      if (cid == null || !Number.isFinite(Number(cid))) {
        return;
      }
      const chatId = Number(cid);

      if (data.action === 'removed_from_chat') {
        setActiveChats((prev) => prev.filter((c) => c.id !== chatId));
        setLeftChats((prev) => prev.filter((c) => c.id !== chatId));
        setSelectedChatId((current) => {
          if (current === chatId) {
            persistActiveChatId(null);
            setMessages([]);
            return null;
          }
          return current;
        });
        return;
      }

      if (data.action === 'added_to_chat') {
        if (data.chat) {
          const chat = normalizeBroadcastChat(data.chat as Chat);
          setLeftChats((prev) => prev.filter((c) => c.id !== chat.id));
          setActiveChats((prev) => {
            const rest = prev.filter((c) => c.id !== chat.id);
            return sortChatsForSidebar([chat, ...rest]);
          });
        } else {
          void loadChats();
        }
      }
    };
    channel.listen('.user.chat.membership', handler);
    return () => {
      channel.stopListening('.user.chat.membership');
    };
  }, [currentUserId, loadChats]);

  useEffect(() => {
    if (messagesBootstrapKey === 'none') {
      setMessages([]);
      setMessagesLoading(false);
      return;
    }

    if (chatsLoading) {
      setMessagesLoading(true);
      return;
    }

    if (!messagesBootstrapKey.endsWith('-open') && !messagesBootstrapKey.endsWith('-left')) {
      setMessages([]);
      setMessagesLoading(false);
      return;
    }

    const load = async () => {
      setMessagesLoading(true);
      try {
        const data = await getMessages(selectedChatId!);
        const ordered = [...(data?.messages ?? [])].reverse();
        setMessages(ordered);

        if (messagesBootstrapKey.endsWith('-open')) {
          setActiveChats((prev) =>
            prev.map((c) => (c.id === selectedChatId ? { ...c, unread_count: 0 } : c)),
          );
        }
      } catch (error) {
        logError('Chat', ERROR_MESSAGES.chat.loadMessagesFailed, error);
        if (syncFrozenFromLeftError(error)) {
          return;
        }
        notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.loadMessagesFailed), 'error');
        setMessages([]);
      } finally {
        setMessagesLoading(false);
      }
    };

    void load();
  }, [messagesBootstrapKey, chatsLoading, selectedChatId, syncFrozenFromLeftError]);

  const upsertChatPreview = useCallback(
    (message: ChatMessage) => {
      const patch = (prev: Chat[]) => {
        const updated = prev.map((chat) => {
          if (chat.id !== message.chat_id) {
            return chat;
          }
          const isOpen = selectedChatId === chat.id;
          const unread =
            isOpen || Number(message.user_id) === Number(currentUserId)
              ? 0
              : (chat.unread_count ?? 0) + 1;
          return {
            ...chat,
            latest_message: message,
            unread_count: unread,
          };
        });
        return sortChatsForSidebar(updated);
      };
      setActiveChats(patch);
      setLeftChats(patch);
    },
    [currentUserId, selectedChatId],
  );

  const handleRealtimeMessage = useCallback(
    (message: ChatMessage) => {
      if (message.chat_id !== selectedChatId) {
        upsertChatPreview(message);
        return;
      }

      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) {
          return prev;
        }
        return [...prev, message];
      });
      upsertChatPreview(message);
    },
    [selectedChatId, upsertChatPreview],
  );

  const handleRealtimeUpdated = useCallback(
    (msg: ChatMessage) => {
      if (msg.chat_id !== selectedChatId) {
        return;
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id
            ? {
                ...m,
                ...msg,
                my_reactions: m.my_reactions,
                reactions: msg.reactions ?? m.reactions,
              }
            : m,
        ),
      );
    },
    [selectedChatId],
  );

  const handleRealtimeDeleted = useCallback(
    (payload: MessageDeletedBroadcastPayload) => {
      if (payload.chat_id !== selectedChatId) {
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== payload.message_id));
    },
    [selectedChatId],
  );

  const handleRealtimeReaction = useCallback(
    (p: ReactionToggledBroadcastPayload) => {
      if (p.chat_id !== selectedChatId) {
        return;
      }
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== p.message_id) {
            return m;
          }
          let my = [...(m.my_reactions ?? [])];
          if (p.toggled_by_user_id === currentUserId) {
            if (p.added && !my.includes(p.reaction)) {
              my.push(p.reaction);
            }
            if (!p.added) {
              my = my.filter((r) => r !== p.reaction);
            }
          }
          return { ...m, reactions: p.reactions, my_reactions: my };
        }),
      );
    },
    [selectedChatId, currentUserId],
  );

  const realtime = useMemo(
    () => ({
      onNewMessage: handleRealtimeMessage,
      onMessageUpdated: handleRealtimeUpdated,
      onMessageDeleted: handleRealtimeDeleted,
      onReactionToggled: handleRealtimeReaction,
    }),
    [handleRealtimeMessage, handleRealtimeUpdated, handleRealtimeDeleted, handleRealtimeReaction],
  );

  const handleSend = useCallback(
    async (text: string, opts?: { parentId?: number | null }) => {
      if (!selectedChatId) {
        return;
      }
      setSending(true);
      try {
        const message = await sendMessage(selectedChatId, {
          message: text,
          parent_id: opts?.parentId ?? undefined,
        });
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) {
            return prev;
          }
          return [...prev, message];
        });
        upsertChatPreview(message);
      } catch (error) {
        logError('Chat', ERROR_MESSAGES.chat.sendFailed, error);
        if (syncFrozenFromLeftError(error)) {
          return;
        }
        notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.sendFailed), 'error');
        throw error;
      } finally {
        setSending(false);
      }
    },
    [selectedChatId, upsertChatPreview, syncFrozenFromLeftError],
  );

  const handleSendMedia = useCallback(
    async (file: File, caption?: string) => {
      if (!selectedChatId) {
        return;
      }
      setSending(true);
      try {
        const message = await sendChatMediaMessage(selectedChatId, file, caption);
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) {
            return prev;
          }
          return [...prev, message];
        });
        upsertChatPreview(message);
      } catch (error) {
        logError('Chat', ERROR_MESSAGES.chat.sendFailed, error);
        if (syncFrozenFromLeftError(error)) {
          return;
        }
        notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.sendFailed), 'error');
        throw error;
      } finally {
        setSending(false);
      }
    },
    [selectedChatId, upsertChatPreview, syncFrozenFromLeftError],
  );

  const handleEdit = useCallback(
    async (messageId: number, text: string) => {
      if (!selectedChatId) {
        return;
      }
      try {
        const updated = await updateMessageApi(selectedChatId, messageId, text);
        setMessages((prev) => prev.map((m) => (m.id === updated.id ? { ...m, ...updated } : m)));
      } catch (error) {
        logError('Chat', ERROR_MESSAGES.chat.editFailed, error);
        if (syncFrozenFromLeftError(error)) {
          return;
        }
        notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.editFailed), 'error');
        throw error;
      }
    },
    [selectedChatId, syncFrozenFromLeftError],
  );

  const handleDelete = useCallback(
    async (messageId: number, type: DeleteMessageType) => {
      if (!selectedChatId) {
        return;
      }
      try {
        await deleteMessageApi(selectedChatId, messageId, type);
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
      } catch (error) {
        logError('Chat', ERROR_MESSAGES.chat.deleteFailed, error);
        if (!syncFrozenFromLeftError(error)) {
          notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.deleteFailed), 'error');
        }
      }
    },
    [selectedChatId, syncFrozenFromLeftError],
  );

  const handleToggleReaction = useCallback(
    async (messageId: number, reaction: string) => {
      if (!selectedChatId) {
        return;
      }
      try {
        const res = await toggleReactionApi(selectedChatId, messageId, reaction);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId
              ? { ...m, reactions: res.reactions, my_reactions: res.my_reactions }
              : m,
          ),
        );
      } catch (error) {
        logError('Chat', ERROR_MESSAGES.chat.reactionFailed, error);
        if (!syncFrozenFromLeftError(error)) {
          notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.reactionFailed), 'error');
        }
      }
    },
    [selectedChatId, syncFrozenFromLeftError],
  );

  const handleForward = useCallback(
    async (targetChatId: number, source: ChatMessage) => {
      try {
        const message = await sendMessage(targetChatId, {
          message: source.message,
          forwarded_from_user_id: source.user_id,
        });
        setActiveChats((prev) => {
          const next = prev.map((c) =>
            c.id === targetChatId ? { ...c, latest_message: message, unread_count: 0 } : c,
          );
          return sortChatsForSidebar(next);
        });
        notify(t('Communication.page.forwardSuccess'), 'success', 3000);
      } catch (error) {
        logError('Chat', ERROR_MESSAGES.chat.forwardFailed, error);
        notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.forwardFailed), 'error');
      }
    },
    [t],
  );

  const handleClearHistory = useCallback(async () => {
    if (!selectedChatId) {
      return;
    }
    try {
      await clearChatHistory(selectedChatId);
      setMessages([]);
    } catch (error) {
      logError('Chat', ERROR_MESSAGES.chat.clearHistoryFailed, error);
      if (!syncFrozenFromLeftError(error)) {
        notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.clearHistoryFailed), 'error');
      }
    }
  }, [selectedChatId, syncFrozenFromLeftError]);

  const handleLeave = useCallback(async () => {
    if (!selectedChatId) {
      return;
    }
    const id = selectedChatId;
    const snap = activeMessageChat;
    try {
      await leaveChatApi(id);
      setActiveChats((prev) => prev.filter((c) => c.id !== id));
      setLeftChats((prev) => {
        const rest = prev.filter((c) => c.id !== id);
        if (!snap) {
          return rest;
        }
        return sortChatsForSidebar([
          { ...snap, left_at: new Date().toISOString(), unread_count: 0 },
          ...rest,
        ]);
      });
      setMessages([]);
    } catch (error) {
      logError('Chat', ERROR_MESSAGES.chat.leaveFailed, error);
      notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.leaveFailed), 'error');
    }
  }, [selectedChatId, activeMessageChat]);

  const handleDestroyGroup = useCallback(async () => {
    if (!selectedChatId) {
      return;
    }
    const id = selectedChatId;
    try {
      await destroyGroupChat(id);
      setActiveChats((prev) => prev.filter((c) => c.id !== id));
      setLeftChats((prev) => prev.filter((c) => c.id !== id));
      setMessages([]);
      setSelectedChatId((current) => {
        if (current === id) {
          persistActiveChatId(null);
          return null;
        }
        return current;
      });
      notify(t('Communication.page.destroySuccess'), 'success', 4000);
    } catch (error) {
      logError('Chat', ERROR_MESSAGES.chat.destroyFailed, error);
      notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.destroyFailed), 'error');
    }
  }, [selectedChatId, t]);

  const handleParticipantsUpdated = useCallback((updated: Chat) => {
    const patch = (prev: Chat[]) => {
      const idx = prev.findIndex((c) => c.id === updated.id);
      if (idx === -1) {
        return prev;
      }
      const next = [...prev];
      const base = next[idx];
      const merged: Chat = { ...base, ...updated };
      if (updated.users !== undefined) {
        merged.users = updated.users;
      }
      next[idx] = merged;
      return next;
    };
    setActiveChats(patch);
    setLeftChats(patch);
    setClassTopics((prev) => patch(prev));
  }, []);

  const handleRejoin = useCallback(async () => {
    if (!selectedChatId) {
      return;
    }
    const id = selectedChatId;
    try {
      const updated = await rejoinChat(id);
      setLeftChats((prev) => prev.filter((c) => c.id !== id));
      setActiveChats((prev) => {
        const rest = prev.filter((c) => c.id !== id);
        return sortChatsForSidebar([updated, ...rest]);
      });
    } catch (error) {
      logError('Chat', ERROR_MESSAGES.chat.rejoinFailed, error);
      notify(getApiErrorMessage(error, ERROR_MESSAGES.chat.rejoinFailed), 'error');
    }
  }, [selectedChatId]);

  const handleChatCreated = useCallback(
    (chat: Chat) => {
      setActiveChats((prev) => {
        const exists = prev.some((item) => item.id === chat.id);
        if (exists) {
          return prev.map((item) => (item.id === chat.id ? { ...item, ...chat } : item));
        }
        return sortChatsForSidebar([chat, ...prev]);
      });
      if (chat.kind === 'class') {
        void openClassChat(chat.id);
        return;
      }
      selectChat(chat.id);
    },
    [openClassChat, selectChat],
  );

  return (
    <div className='flex min-h-0 flex-1 flex-col gap-2 overflow-hidden lg:flex-row lg:gap-4'>
      <div
        className={`${
          isCompactChatLayout
            ? mobilePane === 'list'
              ? 'flex min-h-0 flex-1'
              : 'hidden'
            : 'flex h-full min-h-0 shrink-0'
        } w-full lg:w-auto`}
      >
        <ChatSidebar
          activeChats={activeChats}
          leftChats={leftChats}
          selectedChatId={selectedClassChatId ?? selectedChatId}
          currentUserId={currentUserId}
          loading={chatsLoading}
          onSelectChat={selectChat}
          onCreateDirectClick={() => setModalOpen(true)}
          onCreateGroupClick={() => setGroupModalOpen(true)}
        />
      </div>

      {selectedClassChat ? (
        <div
          className={`${
            isCompactChatLayout
              ? mobilePane === 'topics'
                ? 'flex min-h-0 flex-1'
                : 'hidden'
              : 'flex h-full min-h-0 shrink-0 max-lg:hidden'
          } w-full lg:w-auto`}
        >
          <div className='flex h-full min-h-0 w-full flex-1 flex-col gap-2'>
            {isCompactChatLayout ? (
              <button
                type='button'
                className='shrink-0 text-left text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400'
                onClick={() => selectChat(null)}
              >
                ← {t('Communication.chat.backToList')}
              </button>
            ) : null}
            <ClassChatTopicsPanel
              classChat={selectedClassChat}
              topics={classTopics}
              selectedTopicId={selectedChatId}
              currentUserId={currentUserId}
              canManage={canManageClassChat}
              requestConfirmation={requestConfirmation}
              onSelectTopic={handleSelectTopic}
              onTopicsChanged={setClassTopics}
              className='min-h-0 flex-1'
            />
          </div>
        </div>
      ) : null}

      <div
        className={`min-h-0 flex-1 flex-col overflow-hidden ${
          isCompactChatLayout
            ? mobilePane === 'chat'
              ? 'flex'
              : 'hidden'
            : selectedChatId
              ? 'flex'
              : 'hidden md:flex'
        }`}
      >
        {selectedChatId && isCompactChatLayout ? (
          <button
            type='button'
            className='mb-2 shrink-0 text-left text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400'
            onClick={handleMobileBack}
          >
            ←{' '}
            {mobilePane === 'chat' && selectedClassChat
              ? t('Communication.chat.backToTopics')
              : t('Communication.chat.backToList')}
          </button>
        ) : null}
        <ChatWindow
          chat={activeMessageChat}
          messages={messages}
          chats={allChats}
          currentUserId={currentUserId}
          loading={messagesLoading}
          sending={sending}
          realtime={realtime}
          onSend={handleSend}
          onSendMedia={handleSendMedia}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onToggleReaction={handleToggleReaction}
          onForward={handleForward}
          onClearHistory={handleClearHistory}
          onLeave={handleLeave}
          onDestroyGroup={handleDestroyGroup}
          onParticipantsUpdated={handleParticipantsUpdated}
          onRejoin={handleRejoin}
          requestConfirmation={requestConfirmation}
          canToggleStaffParticipation={canToggleStaffParticipation}
          staffParticipationBusy={staffParticipationBusy}
          onToggleStaffParticipation={handleToggleStaffParticipation}
          onOpenTopics={
            selectedClassChat && isCompactChatLayout ? () => setMobilePane('topics') : undefined
          }
          onLessonsLinksUpdated={refreshClassTopics}
        />
      </div>

      <CreateGroupChatModal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        onCreated={handleChatCreated}
      />

      <CreateChatModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={handleChatCreated}
      />

      <ConfirmationModal
        open={confirmRequest !== null}
        title={confirmRequest?.title ?? ''}
        message={confirmRequest?.message ?? ''}
        confirmLabel={confirmRequest?.confirmLabel}
        cancelLabel={confirmRequest?.cancelLabel}
        destructive={confirmRequest?.destructive}
        onConfirm={() => {
          confirmRequest?.onConfirm();
        }}
        onClose={closeConfirmation}
      />
    </div>
  );
}
