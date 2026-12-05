import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';
import { enUS, uk } from 'date-fns/locale';
import { ChevronDown, Plus, Search, Users } from 'lucide-react';
import type { Chat } from '@/types/chat';
import UserAvatar from '@/components/users/UserAvatar';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  filterChatsForSidebar,
  getChatLastActivityAt,
  getChatOtherUser,
  type ChatListFilter,
} from '@/features/communication/lib/chatListUtils';
import { formatListPreview, getChatInitials, getChatTitle } from '@/utils/chatDisplay';
import { card, muted, textPrimary } from '@/styles/theme';

const FILTER_OPTIONS: ChatListFilter[] = ['all', 'unread', 'groups'];

function ChatListButton({
  chat,
  currentUserId,
  selectedChatId,
  onSelect,
}: {
  chat: Chat;
  currentUserId: number;
  selectedChatId: number | null;
  onSelect: (id: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('uk') ? uk : enUS;
  const title = getChatTitle(chat, currentUserId);
  const otherUser = getChatOtherUser(chat, currentUserId);
  const preview = chat.latest_message?.message
    ? formatListPreview(chat.latest_message.message)
    : t('Communication.sidebar.noMessages');
  const isActive = selectedChatId === chat.id;
  const unread = chat.unread_count ?? 0;
  const isLeft = Boolean(chat.left_at);
  const lastActivity = getChatLastActivityAt(chat);
  const timeLabel =
    lastActivity != null
      ? formatDistanceToNow(new Date(lastActivity), { addSuffix: false, locale })
      : null;

  return (
    <button
      key={chat.id}
      type='button'
      onClick={() => onSelect(chat.id)}
      className={`w-full rounded-xl border p-3 text-left transition-all ${
        isActive
          ? 'border-blue-300 bg-blue-50/80 shadow-sm dark:border-blue-400/40 dark:bg-blue-500/10'
          : 'border-transparent hover:border-[var(--color-border-subtle)] hover:bg-[var(--color-hover-surface)]'
      } ${isLeft ? 'opacity-80' : ''}`}
    >
      <div className='flex items-start gap-3'>
        {otherUser ? (
          <UserAvatar
            name={otherUser.name}
            avatarUrl={otherUser.avatar_url}
            size='md'
            presenceStatus={otherUser.presence_status}
            showPresence
          />
        ) : (
          <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white'>
            {chat.is_group ? <Users size={16} /> : getChatInitials(title)}
          </div>
        )}

        <div className='min-w-0 flex-1'>
          <div className='flex items-start justify-between gap-2'>
            <div className='min-w-0'>
              <p className={`truncate text-sm font-semibold ${textPrimary}`}>{title}</p>
              <p className='mt-0.5 truncate text-[11px] text-[var(--color-text-muted)]'>
                {chat.kind === 'class'
                  ? t('Communication.chat.classChat')
                  : chat.is_group
                    ? t('Communication.chat.groupChat')
                    : t('Communication.chat.privateChat')}
              </p>
            </div>
            <div className='flex shrink-0 flex-col items-end gap-1'>
              {timeLabel ? (
                <span className='text-[10px] text-[var(--color-text-muted)]'>{timeLabel}</span>
              ) : null}
              {unread > 0 && !isLeft ? (
                <span className='flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white'>
                  {unread > 99 ? '99+' : unread}
                </span>
              ) : null}
            </div>
          </div>
          <p className='mt-1.5 truncate text-xs text-[var(--color-text-muted)]'>{preview}</p>
          {isLeft ? (
            <p className='mt-1 text-[10px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400'>
              {t('Communication.sidebar.leftBadge')}
            </p>
          ) : null}
        </div>
      </div>
    </button>
  );
}

interface ChatSidebarProps {
  activeChats: Chat[];
  leftChats: Chat[];
  selectedChatId: number | null;
  currentUserId: number;
  loading: boolean;
  onSelectChat: (chatId: number) => void;
  onCreateDirectClick: () => void;
  onCreateGroupClick: () => void;
}

export default function ChatSidebar({
  activeChats,
  leftChats,
  selectedChatId,
  currentUserId,
  loading,
  onSelectChat,
  onCreateDirectClick,
  onCreateGroupClick,
}: ChatSidebarProps) {
  const { t } = useTranslation();
  const [leftOpen, setLeftOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ChatListFilter>('all');

  const filteredActiveChats = useMemo(
    () => filterChatsForSidebar(activeChats, filter, search, currentUserId),
    [activeChats, filter, search, currentUserId],
  );

  const filteredLeftChats = useMemo(
    () => filterChatsForSidebar(leftChats, filter, search, currentUserId),
    [leftChats, filter, search, currentUserId],
  );

  const unreadCount = activeChats.filter((chat) => (chat.unread_count ?? 0) > 0).length;

  return (
    <aside
      className={`${card} flex h-full min-h-0 w-full shrink-0 flex-col overflow-hidden md:w-80 lg:w-96`}
    >
      <div className='shrink-0 space-y-3 border-b border-[var(--color-border-subtle)] p-4'>
        <button
          type='button'
          onClick={onCreateGroupClick}
          className='inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
        >
          <Plus size={18} />
          {t('Communication.sidebar.createGroupChat')}
        </button>
        <button
          type='button'
          onClick={onCreateDirectClick}
          className='inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700'
        >
          <Plus size={18} />
          {t('Communication.sidebar.createChat')}
        </button>

        <div className='relative'>
          <Search
            size={16}
            className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]'
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('Communication.sidebar.searchPlaceholder')}
            className='w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-2.5 pl-9 pr-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-blue-400 focus:outline-none'
          />
        </div>

        <div className='flex flex-wrap gap-1.5'>
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option;
            const count =
              option === 'unread'
                ? unreadCount
                : option === 'groups'
                  ? activeChats.filter((chat) => chat.is_group).length
                  : activeChats.length;

            return (
              <button
                key={option}
                type='button'
                onClick={() => setFilter(option)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-200'
                    : 'border-[var(--color-border-subtle)] text-[var(--color-text-muted)] hover:bg-[var(--color-hover-surface)]'
                }`}
              >
                {t(`Communication.sidebar.filters.${option}`)}
                <span className='rounded-full bg-black/5 px-1.5 py-0.5 text-[10px] dark:bg-white/10'>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className='min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-2'>
        {loading ? (
          <div className='space-y-2 p-2' aria-busy='true'>
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className='flex items-center gap-3 rounded-xl p-2'>
                <Skeleton className='h-10 w-10 shrink-0 rounded-full' />
                <div className='flex-1 space-y-2'>
                  <Skeleton className='h-4 w-3/4' />
                  <Skeleton className='h-3 w-1/2' />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <p className={`px-2 py-2 text-[10px] font-bold uppercase tracking-[0.2em] ${muted}`}>
              {t('Communication.sidebar.activeChats')}
            </p>
            {filteredActiveChats.length === 0 ? (
              <p className={`px-4 py-10 text-center text-xs ${muted}`}>
                {search || filter !== 'all'
                  ? t('Communication.sidebar.noFilteredChats')
                  : t('Communication.sidebar.noActiveChats')}
              </p>
            ) : (
              filteredActiveChats.map((chat) => (
                <ChatListButton
                  key={chat.id}
                  chat={chat}
                  currentUserId={currentUserId}
                  selectedChatId={selectedChatId}
                  onSelect={onSelectChat}
                />
              ))
            )}

            <div className='mt-3 border-t border-[var(--color-border-subtle)] pt-2'>
              <button
                type='button'
                onClick={() => setLeftOpen((value) => !value)}
                className='flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors hover:bg-[var(--color-hover-surface)]'
              >
                <span className={`text-[10px] font-bold uppercase tracking-[0.2em] ${muted}`}>
                  {t('Communication.sidebar.leftChats')}
                  {leftChats.length > 0 ? (
                    <span className='ml-2 text-[var(--color-text-muted)]'>
                      ({leftChats.length})
                    </span>
                  ) : null}
                </span>
                <ChevronDown
                  size={16}
                  className={`text-[var(--color-text-muted)] transition-transform ${leftOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {leftOpen ? (
                filteredLeftChats.length === 0 ? (
                  <p className={`px-3 py-4 text-center text-[11px] ${muted}`}>
                    {t('Communication.sidebar.empty')}
                  </p>
                ) : (
                  filteredLeftChats.map((chat) => (
                    <ChatListButton
                      key={chat.id}
                      chat={chat}
                      currentUserId={currentUserId}
                      selectedChatId={selectedChatId}
                      onSelect={onSelectChat}
                    />
                  ))
                )
              ) : null}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
