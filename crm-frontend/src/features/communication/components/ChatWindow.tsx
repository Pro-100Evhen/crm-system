import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type TouchEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  LogOut,
  MoreVertical,
  Paperclip,
  Pencil,
  Reply,
  Send,
  Share2,
  Smile,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { SkeletonWidgetList } from '@/components/ui/Skeleton';
import echo from '@/lib/echo';
import type {
  Chat,
  ChatMessage,
  MessageDeletedBroadcastPayload,
  MessageSentBroadcastPayload,
  MessageUpdatedBroadcastPayload,
  ReactionToggledBroadcastPayload,
} from '@/types/chat';
import type { DeleteMessageType } from '@/api/chat';
import {
  formatListPreview,
  formatMessageTime,
  getChatInitials,
  getChatTitle,
} from '@/utils/chatDisplay';
import EmptyState from '@/components/EmptyState';
import type { ConfirmationRequest } from './ConfirmationModal';
import AddParticipantsModal from './AddParticipantsModal';
import ChatParticipantsModal from './ChatParticipantsModal';
import ForwardChatModal from './ForwardChatModal';
import LessonsTopicScheduleBanner from './LessonsTopicScheduleBanner';
import { useMediaQuery } from '@/hooks/useMediaQuery';

const COMPOSER_FAB_CLEARANCE = 'pr-14 sm:pr-[5.5rem]';
const QUICK_PANEL_OUTSIDE_GUARD_MS = 300;
const QUICK_PANEL_HIDE_DELAY_MS = 1000;
const CTX_MENU_GUARD_MS = 400;
const CTX_MENU_WIDTH_PX = 220;
const CTX_MENU_HEIGHT_ESTIMATE_PX = 260;
const CTX_MENU_GAP_PX = 6;

const QUICK_PANEL_GAP_PX = 6;
const QUICK_PANEL_VIEWPORT_EDGE_PX = 8;
const QUICK_PANEL_HEIGHT_ESTIMATE_PX = 80;
const QUICK_PANEL_BRIDGE_PX = 10;

type QuickPanelPlacement = 'above' | 'below';

interface QuickPanelPosition {
  top: number;
  placement: QuickPanelPlacement;
  left?: number;
  right?: number;
}

function computeQuickPanelPosition(
  anchorRect: DOMRect,
  isOwn: boolean,
  panelHeight: number,
  lockedPlacement?: QuickPanelPlacement | null,
): QuickPanelPosition {
  const spaceAbove = anchorRect.top - QUICK_PANEL_VIEWPORT_EDGE_PX;
  const spaceBelow = window.innerHeight - anchorRect.bottom - QUICK_PANEL_VIEWPORT_EDGE_PX;
  const minAbove = panelHeight + QUICK_PANEL_GAP_PX + QUICK_PANEL_BRIDGE_PX;
  const minBelow = panelHeight + QUICK_PANEL_GAP_PX + QUICK_PANEL_BRIDGE_PX;

  let placement: QuickPanelPlacement;
  if (lockedPlacement === 'above' && spaceAbove >= minAbove) {
    placement = 'above';
  } else if (lockedPlacement === 'below' && spaceBelow >= minBelow) {
    placement = 'below';
  } else {
    placement =
      spaceAbove >= minAbove || spaceAbove >= spaceBelow + QUICK_PANEL_GAP_PX ? 'above' : 'below';
  }

  const top =
    placement === 'above'
      ? anchorRect.top - QUICK_PANEL_GAP_PX
      : anchorRect.bottom + QUICK_PANEL_GAP_PX;

  // Anchor to bubble edge — do not subtract panel width (that caused horizontal jitter on remeasure).
  if (isOwn) {
    return {
      top,
      placement,
      right: Math.max(QUICK_PANEL_VIEWPORT_EDGE_PX, window.innerWidth - anchorRect.right),
    };
  }

  return {
    top,
    placement,
    left: Math.max(
      QUICK_PANEL_VIEWPORT_EDGE_PX,
      Math.min(anchorRect.left, window.innerWidth - QUICK_PANEL_VIEWPORT_EDGE_PX),
    ),
  };
}

function quickPanelPositionsEqual(a: QuickPanelPosition | null, b: QuickPanelPosition): boolean {
  if (!a) {
    return false;
  }
  if (a.placement !== b.placement || Math.abs(a.top - b.top) >= 1) {
    return false;
  }
  if (a.left != null && b.left != null) {
    return Math.abs(a.left - b.left) < 1;
  }
  if (a.right != null && b.right != null) {
    return Math.abs(a.right - b.right) < 1;
  }
  return false;
}

function computeContextMenuPosition(
  anchorRect: DOMRect,
  isOwn: boolean,
  menuWidth = CTX_MENU_WIDTH_PX,
  menuHeight = CTX_MENU_HEIGHT_ESTIMATE_PX,
): { left: number; top: number } {
  const edge = QUICK_PANEL_VIEWPORT_EDGE_PX;
  let left = isOwn ? anchorRect.right - menuWidth : anchorRect.left;
  left = Math.max(edge, Math.min(left, window.innerWidth - menuWidth - edge));

  const spaceBelow = window.innerHeight - anchorRect.bottom - edge;
  const spaceAbove = anchorRect.top - edge;
  let top =
    spaceBelow >= menuHeight + CTX_MENU_GAP_PX || spaceBelow >= spaceAbove
      ? anchorRect.bottom + CTX_MENU_GAP_PX
      : anchorRect.top - menuHeight - CTX_MENU_GAP_PX;
  top = Math.max(edge, Math.min(top, window.innerHeight - menuHeight - edge));

  return { left, top };
}

const QUICK_REACTIONS = ['👍', '❤️', '🔥', '😂', '😮', '😢'];

const PICKER_EMOJIS = [
  '👍',
  '❤️',
  '🔥',
  '😂',
  '😮',
  '😢',
  '👏',
  '🎉',
  '🚀',
  '👀',
  '💯',
  '🤔',
  '🤯',
  '🤦‍♂️',
  '💩',
  '🤝',
  '📅',
  '✅',
  '❌',
  '😊',
];

const COMPOSER_MIN_PX = 48;
const COMPOSER_MAX_PX = 260;

type MessageFormValues = { message: string };

export type ChatWindowRealtimeHandlers = {
  onNewMessage: (message: ChatMessage) => void;
  onMessageUpdated: (message: ChatMessage) => void;
  onMessageDeleted: (payload: MessageDeletedBroadcastPayload) => void;
  onReactionToggled: (payload: ReactionToggledBroadcastPayload) => void;
};

interface ChatWindowProps {
  chat: Chat | null;
  messages: ChatMessage[];
  chats: Chat[];
  currentUserId: number;
  loading: boolean;
  sending: boolean;
  realtime: ChatWindowRealtimeHandlers;
  onSend: (text: string, opts?: { parentId?: number | null }) => Promise<void>;
  onSendMedia?: (file: File, caption?: string) => Promise<void>;
  onEdit: (messageId: number, text: string) => Promise<void>;
  onDelete: (messageId: number, type: DeleteMessageType) => Promise<void>;
  onToggleReaction: (messageId: number, reaction: string) => Promise<void>;
  onForward: (targetChatId: number, source: ChatMessage) => Promise<void>;
  onClearHistory: () => Promise<void>;
  onLeave: () => Promise<void>;
  onDestroyGroup: () => Promise<void>;
  onParticipantsUpdated: (chat: Chat) => void;
  onRejoin: () => Promise<void>;
  requestConfirmation: (request: ConfirmationRequest) => void;
  canToggleStaffParticipation?: boolean;
  staffParticipationBusy?: boolean;
  onToggleStaffParticipation?: (participate: boolean) => Promise<void>;
  onOpenTopics?: () => void;
  onLessonsLinksUpdated?: () => void | Promise<void>;
}

interface ContextState {
  x: number;
  y: number;
  message: ChatMessage;
}

export default function ChatWindow({
  chat,
  messages,
  chats,
  currentUserId,
  loading,
  sending,
  realtime,
  onSend,
  onSendMedia,
  onEdit,
  onDelete,
  onToggleReaction,
  onForward,
  onClearHistory,
  onLeave,
  onDestroyGroup,
  onParticipantsUpdated,
  onRejoin,
  requestConfirmation,
  canToggleStaffParticipation = false,
  staffParticipationBusy = false,
  onToggleStaffParticipation,
  onOpenTopics,
  onLessonsLinksUpdated,
}: ChatWindowProps) {
  const { t } = useTranslation();

  const messageSchema = useMemo(
    () =>
      z.object({
        message: z.string().trim().min(1, t('Communication.chat.validationRequired')).max(10000),
      }),
    [t],
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const prevLoadingRef = useRef(loading);
  const messageRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const messageBubbleRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const quickPanelRef = useRef<HTMLDivElement | null>(null);
  const quickPanelPlacementRef = useRef<QuickPanelPlacement | null>(null);
  const quickPanelPosRef = useRef<QuickPanelPosition | null>(null);
  const quickPanelScrollRafRef = useRef<number | null>(null);
  const quickPanelOpenedAtRef = useRef(0);
  const ctxOpenedAtRef = useRef(0);
  const quickPanelHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canUseHoverQuickPanel = useMediaQuery('(hover: hover)');

  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [forwardSource, setForwardSource] = useState<ChatMessage | null>(null);
  const [forwardOpen, setForwardOpen] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [ctx, setCtx] = useState<ContextState | null>(null);
  const [hoverMsgId, setHoverMsgId] = useState<number | null>(null);
  const [hoverMsgIsOwn, setHoverMsgIsOwn] = useState(false);
  const [quickPanelPos, setQuickPanelPos] = useState<QuickPanelPosition | null>(null);
  const [quickPanelReactionsOpen, setQuickPanelReactionsOpen] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [addParticipantsOpen, setAddParticipantsOpen] = useState(false);
  const [participantsSettingsOpen, setParticipantsSettingsOpen] = useState(false);

  const clearQuickPanelHover = useCallback(() => {
    quickPanelPlacementRef.current = null;
    quickPanelPosRef.current = null;
    setHoverMsgId(null);
    setHoverMsgIsOwn(false);
    setQuickPanelPos(null);
    setQuickPanelReactionsOpen(false);
  }, []);

  const cancelQuickPanelHide = useCallback(() => {
    if (quickPanelHideTimerRef.current !== null) {
      clearTimeout(quickPanelHideTimerRef.current);
      quickPanelHideTimerRef.current = null;
    }
  }, []);

  const scheduleQuickPanelHide = useCallback(() => {
    cancelQuickPanelHide();
    quickPanelHideTimerRef.current = setTimeout(() => {
      clearQuickPanelHover();
      quickPanelHideTimerRef.current = null;
    }, QUICK_PANEL_HIDE_DELAY_MS);
  }, [cancelQuickPanelHide, clearQuickPanelHover]);

  const showQuickPanelForMessage = useCallback(
    (msg: ChatMessage, isOwn: boolean) => {
      cancelQuickPanelHide();
      if (hoverMsgId !== msg.id) {
        quickPanelPlacementRef.current = null;
        setQuickPanelReactionsOpen(false);
      }
      setHoverMsgId(msg.id);
      setHoverMsgIsOwn(isOwn);
    },
    [hoverMsgId, cancelQuickPanelHide],
  );

  const toggleQuickPanelForMessage = useCallback(
    (msg: ChatMessage, isOwn: boolean) => {
      if (hoverMsgId === msg.id) {
        clearQuickPanelHover();
        return;
      }
      quickPanelPlacementRef.current = null;
      setQuickPanelReactionsOpen(false);
      quickPanelOpenedAtRef.current = Date.now();
      setHoverMsgId(msg.id);
      setHoverMsgIsOwn(isOwn);
    },
    [hoverMsgId, clearQuickPanelHover],
  );

  const applyQuickPanelPosition = useCallback((next: QuickPanelPosition) => {
    quickPanelPlacementRef.current = next.placement;
    if (quickPanelPositionsEqual(quickPanelPosRef.current, next)) {
      return;
    }
    quickPanelPosRef.current = next;
    setQuickPanelPos(next);
  }, []);

  const updateQuickPanelPosition = useCallback(
    (msgId: number, isOwn: boolean, measurePanel = true) => {
      const anchor = messageBubbleRefs.current[msgId];
      if (!anchor) {
        return;
      }
      const anchorRect = anchor.getBoundingClientRect();
      const panelHeight =
        measurePanel && quickPanelRef.current
          ? quickPanelRef.current.getBoundingClientRect().height
          : QUICK_PANEL_HEIGHT_ESTIMATE_PX;
      const next = computeQuickPanelPosition(
        anchorRect,
        isOwn,
        panelHeight,
        quickPanelPlacementRef.current,
      );
      applyQuickPanelPosition(next);
    },
    [applyQuickPanelPosition],
  );

  const hoveredMessage = useMemo(
    () => (hoverMsgId != null ? (messages.find((m) => m.id === hoverMsgId) ?? null) : null),
    [hoverMsgId, messages],
  );

  const hoveredMessageIsOwn =
    hoveredMessage != null
      ? Number(hoveredMessage.user_id) === Number(currentUserId)
      : hoverMsgIsOwn;

  useLayoutEffect(() => {
    if (hoverMsgId == null) {
      quickPanelPlacementRef.current = null;
      quickPanelPosRef.current = null;
      setQuickPanelPos(null);
      return;
    }
    updateQuickPanelPosition(hoverMsgId, hoverMsgIsOwn, false);
    if (!quickPanelRef.current) {
      const frame = requestAnimationFrame(() =>
        updateQuickPanelPosition(hoverMsgId, hoverMsgIsOwn, true),
      );
      return () => cancelAnimationFrame(frame);
    }
    updateQuickPanelPosition(hoverMsgId, hoverMsgIsOwn, true);
    return undefined;
  }, [hoverMsgId, hoverMsgIsOwn, updateQuickPanelPosition]);

  useLayoutEffect(() => {
    if (hoverMsgId == null) {
      return;
    }
    updateQuickPanelPosition(hoverMsgId, hoverMsgIsOwn, true);
  }, [quickPanelReactionsOpen, hoverMsgId, hoverMsgIsOwn, updateQuickPanelPosition]);

  useEffect(() => {
    if (hoverMsgId == null) {
      return;
    }
    const scheduleReposition = () => {
      if (quickPanelScrollRafRef.current !== null) {
        return;
      }
      quickPanelScrollRafRef.current = requestAnimationFrame(() => {
        quickPanelScrollRafRef.current = null;
        updateQuickPanelPosition(hoverMsgId, hoverMsgIsOwn, true);
      });
    };
    const scrollEl = scrollRef.current;
    scrollEl?.addEventListener('scroll', scheduleReposition, { passive: true });
    window.addEventListener('resize', scheduleReposition);
    return () => {
      scrollEl?.removeEventListener('scroll', scheduleReposition);
      window.removeEventListener('resize', scheduleReposition);
      if (quickPanelScrollRafRef.current !== null) {
        cancelAnimationFrame(quickPanelScrollRafRef.current);
        quickPanelScrollRafRef.current = null;
      }
    };
  }, [hoverMsgId, hoverMsgIsOwn, updateQuickPanelPosition]);

  useEffect(() => {
    if (canUseHoverQuickPanel || hoverMsgId == null) {
      return;
    }
    const onDocumentClick = (e: globalThis.MouseEvent) => {
      if (Date.now() - quickPanelOpenedAtRef.current < QUICK_PANEL_OUTSIDE_GUARD_MS) {
        return;
      }
      const target = e.target as Node;
      if (quickPanelRef.current?.contains(target)) {
        return;
      }
      if (messageBubbleRefs.current[hoverMsgId]?.contains(target)) {
        return;
      }
      clearQuickPanelHover();
    };
    const onScroll = () => clearQuickPanelHover();
    document.addEventListener('click', onDocumentClick);
    const scrollEl = scrollRef.current;
    scrollEl?.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('click', onDocumentClick);
      scrollEl?.removeEventListener('scroll', onScroll);
    };
  }, [canUseHoverQuickPanel, hoverMsgId, clearQuickPanelHover]);

  useEffect(() => {
    return () => {
      cancelQuickPanelHide();
    };
  }, [cancelQuickPanelHide]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<MessageFormValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: { message: '' },
  });

  const { ref: messageFieldRef, ...messageProps } = register('message');

  const messageValue = watch('message');

  const realtimeRef = useRef(realtime);
  realtimeRef.current = realtime;

  const closeCtx = useCallback(() => setCtx(null), []);

  const openMessageContextMenu = useCallback(
    (message: ChatMessage, isOwn: boolean) => {
      const anchor = messageBubbleRefs.current[message.id];
      if (!anchor) {
        return;
      }
      const { left, top } = computeContextMenuPosition(anchor.getBoundingClientRect(), isOwn);
      ctxOpenedAtRef.current = Date.now();
      clearQuickPanelHover();
      setCtx({ x: left, y: top, message });
    },
    [clearQuickPanelHover],
  );

  const tryCloseCtx = useCallback(() => {
    if (Date.now() - ctxOpenedAtRef.current < CTX_MENU_GUARD_MS) {
      return;
    }
    closeCtx();
  }, [closeCtx]);

  useEffect(() => {
    if (!headerMenuOpen) {
      return;
    }
    const close = () => setHeaderMenuOpen(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [headerMenuOpen]);

  useEffect(() => {
    if (!emojiPickerOpen) {
      return;
    }
    const close = () => setEmojiPickerOpen(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [emojiPickerOpen]);

  useEffect(() => {
    if (!ctx) {
      return;
    }
    const onDismiss = () => tryCloseCtx();
    const timer = window.setTimeout(() => {
      window.addEventListener('click', onDismiss);
      window.addEventListener('scroll', onDismiss, true);
    }, CTX_MENU_GUARD_MS);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', onDismiss);
      window.removeEventListener('scroll', onDismiss, true);
    };
  }, [ctx, tryCloseCtx]);

  const scrollFeedToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, []);

  const adjustComposerHeight = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) {
      return;
    }
    ta.style.height = 'auto';
    const sh = ta.scrollHeight;
    const h = Math.min(Math.max(sh, COMPOSER_MIN_PX), COMPOSER_MAX_PX);
    ta.style.height = `${h}px`;
    ta.style.overflowY = sh > COMPOSER_MAX_PX ? 'auto' : 'hidden';
  }, []);

  const mergeTextareaRef = useCallback(
    (el: HTMLTextAreaElement | null) => {
      messageFieldRef(el);
      textareaRef.current = el;
    },
    [messageFieldRef],
  );

  useLayoutEffect(() => {
    adjustComposerHeight();
  }, [messageValue, adjustComposerHeight, editingId, replyTo]);

  useEffect(() => {
    scrollFeedToBottom();
  }, [chat?.id, scrollFeedToBottom]);

  useEffect(() => {
    if (prevLoadingRef.current && !loading) {
      scrollFeedToBottom();
    }
    prevLoadingRef.current = loading;
  }, [loading, scrollFeedToBottom]);

  useEffect(() => {
    if (!chat?.id || Boolean(chat.left_at)) {
      return;
    }
    const channelName = `chat.${chat.id}`;
    const channel = echo.private(channelName);

    channel.listen('.message.sent', (payload: unknown) => {
      const data = payload as MessageSentBroadcastPayload;
      if (data?.message) {
        realtimeRef.current.onNewMessage(data.message);
      }
    });

    channel.listen('.message.updated', (payload: unknown) => {
      const data = payload as MessageUpdatedBroadcastPayload;
      if (data?.message) {
        realtimeRef.current.onMessageUpdated(data.message);
      }
    });

    channel.listen('.message.deleted', (payload: unknown) => {
      realtimeRef.current.onMessageDeleted(payload as MessageDeletedBroadcastPayload);
    });

    channel.listen('.reaction.toggled', (payload: unknown) => {
      realtimeRef.current.onReactionToggled(payload as ReactionToggledBroadcastPayload);
    });

    return () => {
      channel.stopListening('.message.sent');
      channel.stopListening('.message.updated');
      channel.stopListening('.message.deleted');
      channel.stopListening('.reaction.toggled');
    };
  }, [chat?.id, chat?.left_at]);

  const scrollToMessage = (id: number) => {
    messageRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const focusComposer = useCallback(() => {
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      adjustComposerHeight();
    });
  }, [adjustComposerHeight]);

  const beginReply = useCallback(
    (msg: ChatMessage) => {
      setEditingId(null);
      setReplyTo(msg);
      closeCtx();
      clearQuickPanelHover();
      focusComposer();
    },
    [closeCtx, clearQuickPanelHover, focusComposer],
  );

  const requestDeleteMessage = useCallback(
    (messageId: number, type: DeleteMessageType) => {
      const isForEveryone = type === 'for_everyone';
      requestConfirmation({
        title: t('Communication.chat.confirmDeleteMsgTitle'),
        message: isForEveryone
          ? t('Communication.chat.confirmDeleteMsgForAll')
          : t('Communication.chat.confirmDeleteMsgForMe'),
        destructive: true,
        confirmLabel: isForEveryone
          ? t('Communication.chat.confirmDeleteMsgForAllLabel')
          : t('Communication.chat.confirmDeleteMsgForMeLabel'),
        onConfirm: () => {
          void onDelete(messageId, type);
        },
      });
    },
    [onDelete, requestConfirmation, t],
  );

  const openContextMenu = (e: MouseEvent | TouchEvent, msg: ChatMessage) => {
    if (!chat || chat.left_at || chat.is_silent_observer) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const isOwn = Number(msg.user_id) === Number(currentUserId);
    openMessageContextMenu(msg, isOwn);
  };

  const insertEmojiAtCursor = useCallback(
    (emoji: string) => {
      const ta = textareaRef.current;
      const current = messageValue ?? '';
      if (!ta) {
        setValue('message', `${current}${emoji}`, { shouldValidate: true, shouldDirty: true });
        return;
      }
      const start = ta.selectionStart ?? current.length;
      const end = ta.selectionEnd ?? current.length;
      const next = current.slice(0, start) + emoji + current.slice(end);
      setValue('message', next, { shouldValidate: true, shouldDirty: true });
      requestAnimationFrame(() => {
        ta.focus();
        const pos = start + [...emoji].length;
        ta.setSelectionRange(pos, pos);
        adjustComposerHeight();
      });
    },
    [messageValue, setValue, adjustComposerHeight],
  );

  const submit = handleSubmit(async (values) => {
    try {
      if (editingId != null) {
        await onEdit(editingId, values.message);
        setEditingId(null);
        reset();
        scrollFeedToBottom();
        requestAnimationFrame(() => adjustComposerHeight());
        return;
      }
      await onSend(values.message, { parentId: replyTo?.id ?? null });
      setReplyTo(null);
      reset();
      scrollFeedToBottom();
      requestAnimationFrame(() => adjustComposerHeight());
    } catch {
      // send errors are surfaced by the parent mutation / notify
    }
  });

  const cancelEdit = () => {
    setEditingId(null);
    reset({ message: '' });
    requestAnimationFrame(() => adjustComposerHeight());
  };

  const startEdit = (msg: ChatMessage) => {
    setReplyTo(null);
    setEditingId(msg.id);
    setValue('message', msg.message, { shouldValidate: true });
    closeCtx();
    clearQuickPanelHover();
    requestAnimationFrame(() => adjustComposerHeight());
  };

  const handleClearHistory = () => {
    requestConfirmation({
      title: t('Communication.chat.confirmClearTitle'),
      message: t('Communication.chat.confirmClearMessage'),
      destructive: true,
      confirmLabel: t('Communication.chat.confirmClearLabel'),
      onConfirm: () => {
        setHeaderMenuOpen(false);
        void onClearHistory();
      },
    });
  };

  const handleLeave = () => {
    requestConfirmation({
      title: t('Communication.chat.confirmLeaveTitle'),
      message: t('Communication.chat.confirmLeaveMessage'),
      destructive: true,
      confirmLabel: t('Communication.chat.confirmLeaveLabel'),
      onConfirm: () => {
        setHeaderMenuOpen(false);
        void onLeave();
      },
    });
  };

  const handleDestroyGroup = () => {
    requestConfirmation({
      title: t('Communication.chat.confirmDestroyTitle'),
      message: t('Communication.chat.confirmDestroyMessage'),
      destructive: true,
      confirmLabel: t('Communication.chat.confirmDestroyLabel'),
      onConfirm: () => {
        setHeaderMenuOpen(false);
        void onDestroyGroup();
      },
    });
  };

  if (!chat) {
    return (
      <section className='flex min-h-[240px] flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface-elevated)] sm:min-h-[320px]'>
        <EmptyState
          title={t('Communication.chat.selectTitle')}
          description={t('Communication.chat.selectDescription')}
        />
      </section>
    );
  }

  const title = getChatTitle(chat, currentUserId);
  const viewOnlyArchive = Boolean(chat.left_at);
  const isSilentObserver = Boolean(chat.is_silent_observer);
  const isReadOnly = viewOnlyArchive || isSilentObserver;
  const canModerate =
    !isReadOnly &&
    (Boolean(chat.is_owner) || chat.member_role === 'admin' || chat.member_role === 'owner');
  const showOwnerModeration = canModerate;
  const supportsMediaUpload =
    !isReadOnly &&
    (chat.topic_type === 'video' || chat.topic_type === 'homework_personal') &&
    Boolean(onSendMedia);
  const mediaAccept =
    chat.topic_type === 'video'
      ? 'video/mp4,video/webm,video/quicktime,video/*'
      : '.pdf,.doc,.docx,image/*,video/*,.zip,.rar,.7z,.tar,.gz,.tgz,.tar.gz,application/pdf';
  const selfMuted =
    !viewOnlyArchive &&
    Boolean(chat.muted_until) &&
    new Date(chat.muted_until as string).getTime() > Date.now();
  const canInteractWithMessages = !viewOnlyArchive && !isReadOnly;

  const isMessageEdited = (msg: ChatMessage): boolean =>
    Boolean(msg.updated_at && msg.created_at && msg.updated_at !== msg.created_at);

  return (
    <section className='relative flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)]'>
      <header className='relative z-20 flex shrink-0 items-center gap-2 border-b border-[var(--color-border-subtle)] px-3 py-3 sm:gap-3 sm:px-5 sm:py-4'>
        <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-700 text-xs font-bold text-white sm:h-10 sm:w-10'>
          {getChatInitials(title)}
        </div>
        <div className='min-w-0 flex-1'>
          <h2 className='truncate text-sm font-bold sm:text-base'>{title}</h2>
          <p className='truncate text-[10px] uppercase tracking-widest text-[var(--color-text-muted)]'>
            {isSilentObserver
              ? t('Communication.chat.silentObserverHint')
              : chat.kind === 'topic'
                ? t('Communication.topics.title')
                : chat.is_group
                  ? t('Communication.chat.groupChat')
                  : t('Communication.chat.privateChat')}
          </p>
        </div>
        {onOpenTopics ? (
          <button
            type='button'
            onClick={onOpenTopics}
            className='rounded-xl border border-[var(--color-border)] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide text-blue-700 hover:bg-[var(--color-hover-surface)] dark:text-blue-200 lg:hidden'
          >
            {t('Communication.topics.open')}
          </button>
        ) : null}
        <div className='relative shrink-0'>
          <button
            type='button'
            onClick={(e) => {
              e.stopPropagation();
              setHeaderMenuOpen((v) => !v);
            }}
            className='rounded-xl p-2 text-[var(--color-text-muted)] hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]'
            aria-label={t('Communication.chat.menuAria')}
          >
            <MoreVertical size={22} />
          </button>
          {headerMenuOpen && (
            <div
              className='absolute right-0 top-full z-30 mt-1 w-60 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] py-1 shadow-xl'
              onClick={(e) => e.stopPropagation()}
            >
              {canToggleStaffParticipation && onToggleStaffParticipation && (
                <button
                  type='button'
                  disabled={staffParticipationBusy}
                  onClick={() => {
                    setHeaderMenuOpen(false);
                    void onToggleStaffParticipation(isSilentObserver);
                  }}
                  className='w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2 disabled:opacity-50'
                >
                  {isSilentObserver ? (
                    <>
                      <Eye size={16} className='text-emerald-500' />{' '}
                      {t('Communication.chat.staffParticipationJoin')}
                    </>
                  ) : (
                    <>
                      <EyeOff size={16} className='text-slate-500' />{' '}
                      {t('Communication.chat.staffParticipationViewMode')}
                    </>
                  )}
                </button>
              )}
              {canModerate && (
                <button
                  type='button'
                  onClick={() => {
                    setAddParticipantsOpen(true);
                    setHeaderMenuOpen(false);
                  }}
                  className='w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2'
                >
                  <UserPlus size={16} className='text-blue-600' />{' '}
                  {t('Communication.chat.addParticipants')}
                </button>
              )}
              <button
                type='button'
                onClick={() => {
                  setParticipantsSettingsOpen(true);
                  setHeaderMenuOpen(false);
                }}
                className='w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2'
              >
                <Users size={16} className='text-sky-300' /> {t('Communication.chat.participants')}
              </button>
              {canModerate && (
                <button
                  type='button'
                  onClick={() => handleDestroyGroup()}
                  className='w-full px-4 py-2.5 text-left text-sm text-red-300 hover:bg-slate-100 flex items-center gap-2'
                >
                  <Trash2 size={16} /> {t('Communication.chat.deleteForAll')}
                </button>
              )}
              {!isReadOnly && (
                <button
                  type='button'
                  onClick={() => handleClearHistory()}
                  className='w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2'
                >
                  <Trash2 size={16} className='text-amber-600' />{' '}
                  {t('Communication.chat.clearHistory')}
                </button>
              )}
              {!viewOnlyArchive && (
                <button
                  type='button'
                  onClick={() => handleLeave()}
                  className='w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2'
                >
                  <LogOut size={16} className='text-red-600' /> {t('Communication.chat.leaveChat')}
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      <div ref={scrollRef} className='flex-1 overflow-y-auto p-4 space-y-3 relative z-0'>
        {chat.topic_type === 'lessons' && chat.group_id ? (
          <LessonsTopicScheduleBanner
            groupId={chat.group_id}
            groupName={chat.group?.name}
            defaultLessonUrl={chat.group?.default_lesson_url}
            canManageLinks={chat.member_role === 'owner'}
            onLinksUpdated={onLessonsLinksUpdated}
          />
        ) : null}
        {loading ? (
          <div className='py-4'>
            <SkeletonWidgetList rows={6} />
          </div>
        ) : messages.length === 0 ? (
          <p className='text-center text-slate-500 text-sm py-12'>
            {viewOnlyArchive
              ? t('Communication.chat.noMessagesVisible')
              : t('Communication.chat.writeFirst')}
          </p>
        ) : (
          messages.map((msg) => {
            const isOwn = Number(msg.user_id) === Number(currentUserId);
            const reactions = msg.reactions ?? {};
            const myReactions = msg.my_reactions ?? [];
            const edited = isMessageEdited(msg);
            return (
              <div
                key={msg.id}
                className={`flex w-full ${isOwn ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`group flex flex-col max-w-[85%] sm:max-w-[70%] ${isOwn ? 'items-end' : 'items-start'}`}
                >
                  <div
                    ref={(el) => {
                      messageRefs.current[msg.id] = el;
                    }}
                    className='relative flex w-fit max-w-full min-w-[3.5rem] items-start'
                    onContextMenu={(e) => openContextMenu(e, msg)}
                    onPointerEnter={() => {
                      if (!canInteractWithMessages || !canUseHoverQuickPanel) {
                        return;
                      }
                      showQuickPanelForMessage(msg, isOwn);
                    }}
                    onPointerLeave={(e) => {
                      if (!canInteractWithMessages || !canUseHoverQuickPanel) {
                        return;
                      }
                      const related = e.relatedTarget;
                      if (
                        related instanceof Node &&
                        (quickPanelRef.current?.contains(related) ||
                          messageBubbleRefs.current[msg.id]?.contains(related))
                      ) {
                        return;
                      }
                      scheduleQuickPanelHide();
                    }}
                  >
                    <div className='relative min-w-0 flex-1'>
                      <div
                        ref={(el) => {
                          messageBubbleRefs.current[msg.id] = el;
                        }}
                        role={
                          canInteractWithMessages && !canUseHoverQuickPanel ? 'button' : undefined
                        }
                        tabIndex={canInteractWithMessages && !canUseHoverQuickPanel ? 0 : undefined}
                        onClick={(e) => {
                          if (!canInteractWithMessages || canUseHoverQuickPanel) {
                            return;
                          }
                          const target = e.target as HTMLElement;
                          if (target.closest('a, button, video')) {
                            return;
                          }
                          e.stopPropagation();
                          toggleQuickPanelForMessage(msg, isOwn);
                        }}
                        onKeyDown={(e) => {
                          if (
                            canUseHoverQuickPanel ||
                            !canInteractWithMessages ||
                            (e.key !== 'Enter' && e.key !== ' ')
                          ) {
                            return;
                          }
                          e.preventDefault();
                          toggleQuickPanelForMessage(msg, isOwn);
                        }}
                        className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed w-fit max-w-full ${isOwn ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-600/20 rounded-br-md' : 'bg-slate-100 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-bl-md'} ${canInteractWithMessages && !canUseHoverQuickPanel ? 'cursor-pointer' : ''}`}
                      >
                        {msg.forwarded_from_user && (
                          <p className='text-[11px] italic text-blue-200/80 mb-1 border-b border-slate-200 pb-1'>
                            {t('Communication.chat.forwardedFrom', {
                              name: msg.forwarded_from_user.name,
                            })}
                          </p>
                        )}
                        {msg.parent && (
                          <button
                            type='button'
                            onClick={() => scrollToMessage(msg.parent!.id)}
                            className={`mb-2 w-full text-left rounded-lg px-2 py-1.5 text-[11px] border ${
                              isOwn
                                ? 'bg-white/15 border-white/25 text-blue-50'
                                : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-900/50 dark:border-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <span className='font-bold block'>
                              {msg.parent.user?.name ?? t('common.user')}
                            </span>
                            <span className='opacity-90 line-clamp-2'>
                              {formatListPreview(msg.parent.message, 80)}
                            </span>
                          </button>
                        )}
                        {!isOwn && chat.is_group && msg.user?.name && (
                          <p className='text-[10px] font-bold text-blue-600 mb-1'>
                            {msg.user.name}
                          </p>
                        )}
                        {msg.type === 'video' && msg.file_url ? (
                          <div className='space-y-2'>
                            <video
                              controls
                              preload='metadata'
                              className='max-w-full rounded-xl bg-black/80'
                              src={msg.file_url}
                            >
                              <track kind='captions' />
                            </video>
                            {msg.message ? (
                              <p className='whitespace-pre-wrap break-words text-sm'>
                                {msg.message}
                              </p>
                            ) : null}
                          </div>
                        ) : msg.type === 'file' && msg.file_url ? (
                          <a
                            href={msg.file_url}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50'
                          >
                            <Paperclip size={14} />
                            {msg.file_name ?? msg.message}
                          </a>
                        ) : (
                          <p className='whitespace-pre-wrap break-words'>{msg.message}</p>
                        )}
                        <p
                          className={`text-[9px] mt-1 ${isOwn ? 'text-blue-200/70' : 'text-slate-500'}`}
                        >
                          {formatMessageTime(msg.created_at)}
                          {edited ? ` · ${t('Communication.chat.edited')}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  {Object.keys(reactions).length > 0 && (
                    <div
                      className={`flex flex-wrap gap-1 mt-1 w-full ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      {Object.entries(reactions).map(([emoji, count]) => {
                        const mine = myReactions.includes(emoji);
                        return (
                          <span
                            key={emoji}
                            className={`text-[11px] px-2 py-0.5 rounded-full border ${
                              mine
                                ? 'bg-blue-500/20 border-blue-500/50 text-blue-100'
                                : 'border-slate-200 text-slate-400 bg-slate-50 dark:border-slate-600 dark:bg-slate-800/60 dark:text-slate-300'
                            }`}
                          >
                            {emoji} {count}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {viewOnlyArchive ? (
        <div className={`shrink-0 p-4 ${COMPOSER_FAB_CLEARANCE} border-t border-slate-200`}>
          <button
            type='button'
            onClick={() => void onRejoin()}
            className='w-full py-3.5 rounded-2xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25'
          >
            <LogIn size={18} /> {t('Communication.chat.rejoin')}
          </button>
        </div>
      ) : isSilentObserver ? (
        <div
          className={`shrink-0 p-4 ${COMPOSER_FAB_CLEARANCE} border-t border-slate-200 space-y-3`}
        >
          <p className='text-center text-sm text-slate-500 font-medium'>
            {t('Communication.chat.silentObserverHint')}
          </p>
          {canToggleStaffParticipation && onToggleStaffParticipation ? (
            <button
              type='button'
              disabled={staffParticipationBusy}
              onClick={() => void onToggleStaffParticipation(true)}
              className='w-full py-3.5 rounded-2xl font-bold text-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25'
            >
              {staffParticipationBusy ? (
                <Loader2 size={18} className='animate-spin' />
              ) : (
                <Eye size={18} />
              )}
              {t('Communication.chat.staffParticipationJoin')}
            </button>
          ) : null}
        </div>
      ) : selfMuted ? (
        <div className={`shrink-0 p-4 ${COMPOSER_FAB_CLEARANCE} border-t border-slate-200`}>
          <p className='text-center text-sm text-amber-200/95 font-medium'>
            {t('Communication.chat.mutedByAdmin')}
          </p>
        </div>
      ) : (
        <form
          onSubmit={(e) => void submit(e)}
          className='shrink-0 border-t border-slate-200 p-4 space-y-2'
        >
          {canToggleStaffParticipation && onToggleStaffParticipation ? (
            <div className='flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/90 px-3 py-2 text-xs dark:border-blue-400/30 dark:bg-blue-500/10'>
              <span className='text-blue-800 dark:text-blue-200'>
                {t('Communication.chat.staffParticipationActiveHint')}
              </span>
              <button
                type='button'
                disabled={staffParticipationBusy}
                onClick={() => void onToggleStaffParticipation(false)}
                className='inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:text-blue-200 dark:hover:bg-blue-500/20'
              >
                {staffParticipationBusy ? (
                  <Loader2 size={14} className='animate-spin' />
                ) : (
                  <EyeOff size={14} />
                )}
                {t('Communication.chat.staffParticipationViewMode')}
              </button>
            </div>
          ) : null}
          {editingId != null && (
            <div className='flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs dark:bg-blue-950/40 dark:border-blue-500/30'>
              <span className='flex items-center gap-2 text-blue-800 dark:text-blue-200'>
                <Pencil size={14} /> {t('Communication.chat.editingMessage')}
              </span>
              <button
                type='button'
                onClick={cancelEdit}
                className='p-1 rounded-lg hover:bg-slate-100'
              >
                <X size={16} />
              </button>
            </div>
          )}
          {replyTo && !editingId && (
            <div className='flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs dark:bg-blue-950/40 dark:border-blue-500/30'>
              <span className='truncate text-blue-800 dark:text-blue-200'>
                <Reply size={14} className='inline mr-1 shrink-0' />
                {t('Communication.chat.replyTo')} <strong>{replyTo.user?.name}</strong> —{' '}
                {formatListPreview(replyTo.message, 60)}
              </span>
              <button
                type='button'
                onClick={() => setReplyTo(null)}
                className='p-1 rounded-lg hover:bg-slate-100 shrink-0'
              >
                <X size={16} />
              </button>
            </div>
          )}
          <div className={`flex min-w-0 items-end gap-2 ${COMPOSER_FAB_CLEARANCE}`}>
            {supportsMediaUpload ? (
              <>
                <input
                  ref={fileInputRef}
                  type='file'
                  accept={mediaAccept}
                  className='hidden'
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (!file || !onSendMedia) {
                      return;
                    }
                    void onSendMedia(file).catch(() => undefined);
                  }}
                />
                <button
                  type='button'
                  disabled={sending}
                  onClick={() => fileInputRef.current?.click()}
                  className='p-3 rounded-2xl text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition-colors shrink-0'
                  aria-label={t('Communication.chat.uploadMedia')}
                >
                  <Paperclip size={22} />
                </button>
              </>
            ) : null}
            <div className='relative shrink-0'>
              <button
                type='button'
                onClick={(e) => {
                  e.stopPropagation();
                  setEmojiPickerOpen((v) => !v);
                }}
                className='p-3 rounded-2xl text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition-colors'
                aria-label={t('Communication.chat.emojisAria')}
                aria-expanded={emojiPickerOpen}
              >
                <Smile size={22} />
              </button>
              {emojiPickerOpen && (
                <div
                  className='absolute bottom-full left-0 mb-2 p-3 rounded-2xl bg-white border border-slate-200 shadow-sm z-50 w-[min(100vw-2rem,280px)]'
                  onClick={(e) => e.stopPropagation()}
                >
                  <p className='text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2'>
                    {t('Communication.chat.pickEmoji')}
                  </p>
                  <div className='grid grid-cols-5 gap-2'>
                    {PICKER_EMOJIS.map((emo) => (
                      <button
                        key={emo}
                        type='button'
                        className='text-2xl p-3 rounded-xl hover:bg-slate-100 active:scale-95 transition-transform leading-none min-h-[52px] flex items-center justify-center'
                        title={emo}
                        onClick={() => insertEmojiAtCursor(emo)}
                      >
                        {emo}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className='flex-1 min-w-0'>
              <textarea
                {...messageProps}
                ref={mergeTextareaRef}
                rows={1}
                placeholder={
                  editingId
                    ? t('Communication.chat.editingPlaceholder')
                    : t('Communication.chat.messagePlaceholder')
                }
                className='w-full resize-none no-scrollbar px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm leading-relaxed text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-300'
                style={{ minHeight: COMPOSER_MIN_PX, height: COMPOSER_MIN_PX }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void submit();
                  }
                }}
              />
              {errors.message && (
                <p className='text-[10px] text-red-600 mt-1 px-1'>{errors.message.message}</p>
              )}
            </div>
            <button
              type='submit'
              disabled={sending}
              className='shrink-0 p-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 transition-colors shadow-lg shadow-blue-600/30'
              aria-label={t('Communication.chat.sendAria')}
            >
              {sending ? <Loader2 size={22} className='animate-spin' /> : <Send size={22} />}
            </button>
          </div>
        </form>
      )}

      {ctx && (
        <>
          <div className='fixed inset-0 z-[90] cursor-pointer' onClick={tryCloseCtx} aria-hidden />
          <div
            className='fixed z-[100] min-w-[200px] py-1 rounded-2xl bg-white border border-slate-200 shadow-sm dark:bg-slate-800 dark:border-slate-600'
            style={{
              left: ctx.x,
              top: ctx.y,
              width: CTX_MENU_WIDTH_PX,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type='button'
              className='w-full px-4 py-2.5 text-left text-sm hover:bg-slate-100 flex items-center gap-2'
              onClick={() => beginReply(ctx.message)}
            >
              <Reply size={16} /> {t('Communication.chat.reply')}
            </button>
            <button
              type='button'
              className='w-full px-4 py-2.5 text-left text-sm hover:bg-slate-100 flex items-center gap-2'
              onClick={() => {
                setForwardSource(ctx.message);
                setForwardOpen(true);
                closeCtx();
              }}
            >
              <Share2 size={16} /> {t('Communication.chat.forward')}
            </button>
            {ctx.message.user_id === currentUserId && (
              <button
                type='button'
                className='w-full px-4 py-2.5 text-left text-sm hover:bg-slate-100 flex items-center gap-2'
                onClick={() => startEdit(ctx.message)}
              >
                <Pencil size={16} /> {t('Communication.chat.edit')}
              </button>
            )}
            <button
              type='button'
              className='w-full px-4 py-2.5 text-left text-sm hover:bg-slate-100 flex items-center gap-2 text-slate-600'
              onClick={() => {
                const messageId = ctx.message.id;
                closeCtx();
                requestDeleteMessage(messageId, 'for_me');
              }}
            >
              <Trash2 size={16} /> {t('Communication.chat.deleteForMe')}
            </button>
            {ctx.message.user_id === currentUserId && (
              <button
                type='button'
                className='w-full px-4 py-2.5 text-left text-sm hover:bg-slate-100 flex items-center gap-2 text-red-300'
                onClick={() => {
                  const messageId = ctx.message.id;
                  closeCtx();
                  requestDeleteMessage(messageId, 'for_everyone');
                }}
              >
                <Trash2 size={16} /> {t('Communication.chat.deleteForEveryone')}
              </button>
            )}
          </div>
        </>
      )}

      {canInteractWithMessages &&
        hoveredMessage &&
        quickPanelPos &&
        createPortal(
          <div
            ref={quickPanelRef}
            className={`fixed z-[80] flex flex-col gap-1 pointer-events-auto ${hoveredMessageIsOwn ? 'items-end' : 'items-start'}`}
            style={{
              top: quickPanelPos.top,
              left: quickPanelPos.left,
              right: quickPanelPos.right,
              transform: quickPanelPos.placement === 'above' ? 'translateY(-100%)' : undefined,
              paddingBottom:
                quickPanelPos.placement === 'above' ? QUICK_PANEL_BRIDGE_PX : undefined,
              paddingTop: quickPanelPos.placement === 'below' ? QUICK_PANEL_BRIDGE_PX : undefined,
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerEnter={() => {
              if (canUseHoverQuickPanel) {
                cancelQuickPanelHide();
              }
            }}
            onPointerLeave={(e) => {
              if (!canUseHoverQuickPanel) {
                return;
              }
              const related = e.relatedTarget;
              const anchor = messageBubbleRefs.current[hoveredMessage.id];
              if (
                related instanceof Node &&
                (anchor?.contains(related) || quickPanelRef.current?.contains(related))
              ) {
                return;
              }
              scheduleQuickPanelHide();
            }}
          >
            <div className='flex flex-col gap-1'>
              <div className='flex gap-1 rounded-2xl bg-white px-1 py-1 shadow-lg border border-slate-200 dark:bg-slate-800 dark:border-slate-600'>
                <button
                  type='button'
                  title={t('Communication.chat.reply')}
                  className='inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation();
                    beginReply(hoveredMessage);
                  }}
                >
                  <Reply size={14} />
                  {t('Communication.chat.reply')}
                </button>
                {hoveredMessageIsOwn ? (
                  <>
                    <button
                      type='button'
                      title={t('Communication.chat.edit')}
                      className='inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        e.stopPropagation();
                        startEdit(hoveredMessage);
                      }}
                    >
                      <Pencil size={14} />
                      {t('Communication.chat.edit')}
                    </button>
                    <button
                      type='button'
                      title={t('Communication.chat.deleteForEveryone')}
                      className='inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/15'
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        e.stopPropagation();
                        requestDeleteMessage(hoveredMessage.id, 'for_everyone');
                      }}
                    >
                      <Trash2 size={14} />
                      {t('Communication.chat.delete')}
                    </button>
                  </>
                ) : (hoveredMessage.my_reactions ?? []).length > 0 ? (
                  <button
                    type='button'
                    title={t('Communication.chat.resetReaction')}
                    className='inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-red-50 dark:text-slate-200 dark:hover:bg-red-500/15'
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setQuickPanelReactionsOpen(false);
                      const activeEmoji = hoveredMessage.my_reactions?.[0];
                      if (activeEmoji) {
                        void onToggleReaction(hoveredMessage.id, activeEmoji);
                      }
                    }}
                  >
                    <span className='leading-none text-base'>
                      {hoveredMessage.my_reactions?.[0]}
                    </span>
                    <X size={14} className='text-red-600 shrink-0' strokeWidth={2.5} />
                  </button>
                ) : (
                  <button
                    type='button'
                    title={t('Communication.chat.pickEmoji')}
                    aria-expanded={quickPanelReactionsOpen}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700 ${quickPanelReactionsOpen ? 'bg-slate-100 dark:bg-slate-700' : ''}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setQuickPanelReactionsOpen((open) => !open);
                    }}
                  >
                    <Smile size={14} />
                    {t('Communication.chat.emojisAria')}
                  </button>
                )}
              </div>

              {!hoveredMessageIsOwn &&
              quickPanelReactionsOpen &&
              (hoveredMessage.my_reactions ?? []).length === 0 ? (
                <div className='flex gap-0.5 px-1 py-0.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 shadow-lg'>
                  {QUICK_REACTIONS.map((emo) => (
                    <button
                      key={emo}
                      type='button'
                      title={emo}
                      className='w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-base leading-none'
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setQuickPanelReactionsOpen(false);
                        clearQuickPanelHover();
                        void onToggleReaction(hoveredMessage.id, emo);
                      }}
                    >
                      {emo}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>,
          document.body,
        )}

      <AddParticipantsModal
        open={addParticipantsOpen}
        chatId={chat.id}
        isGroup={Boolean(chat.is_group)}
        existingParticipantIds={chat.users?.map((u) => u.id) ?? []}
        onClose={() => setAddParticipantsOpen(false)}
        onSuccess={(updated) => {
          onParticipantsUpdated(updated);
          setAddParticipantsOpen(false);
        }}
      />

      <ChatParticipantsModal
        open={participantsSettingsOpen}
        chat={chat}
        currentUserId={currentUserId}
        showOwnerModeration={showOwnerModeration}
        requestConfirmation={requestConfirmation}
        onClose={() => setParticipantsSettingsOpen(false)}
        onChatUpdated={onParticipantsUpdated}
      />

      <ForwardChatModal
        open={forwardOpen}
        currentChatId={chat.id}
        chats={chats}
        currentUserId={currentUserId}
        onClose={() => {
          setForwardOpen(false);
          setForwardSource(null);
        }}
        onSelectChat={async (targetChatId) => {
          if (forwardSource) {
            await onForward(targetChatId, forwardSource);
          }
          setForwardSource(null);
        }}
      />
    </section>
  );
}
