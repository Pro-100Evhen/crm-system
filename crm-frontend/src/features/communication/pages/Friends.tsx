import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MessageCircle, Search, UserCheck, UserPlus, Users } from 'lucide-react';
import { SkeletonWidgetList } from '@/components/ui/Skeleton';
import {
  acceptFriendRequest,
  discoverFriends,
  getFriends,
  getPendingFriendRequests,
  sendFriendRequest,
} from '@/api/chat';
import type { ChatUser, PendingFriendRequest } from '@/types/chat';
import EmptyState from '@/components/EmptyState';
import UserAvatar from '@/components/users/UserAvatar';
import UserPresenceBadge from '@/components/users/UserPresenceBadge';
import { openPrivateChatWithUser } from '@/features/team/lib/openPrivateChat';
import { getApiErrorMessage, logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import { card, muted, textPrimary } from '@/styles/theme';
import { notify } from '@/utils/notify';

const searchSchema = z.object({
  search: z.string().max(120).optional(),
});

type SearchFormValues = z.infer<typeof searchSchema>;
type FriendsTab = 'friends' | 'requests' | 'discover';

function sortFriends(users: ChatUser[]): ChatUser[] {
  return [...users].sort((left, right) =>
    left.name.localeCompare(right.name, undefined, { sensitivity: 'base' }),
  );
}

function FriendCard({ person, action }: { person: ChatUser; action?: ReactNode }) {
  return (
    <li
      className={`${card} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between`}
    >
      <div className='flex min-w-0 items-center gap-3'>
        <UserAvatar
          name={person.name}
          avatarUrl={person.avatar_url}
          size='md'
          presenceStatus={person.presence_status}
          showPresence
        />
        <div className='min-w-0'>
          <p className={`truncate font-semibold ${textPrimary}`}>{person.name}</p>
          <p className={`truncate text-xs ${muted}`}>{person.email}</p>
          {person.presence_status ? (
            <div className='mt-1.5'>
              <UserPresenceBadge
                status={person.presence_status}
                note={person.presence_note}
                compact
              />
            </div>
          ) : null}
        </div>
      </div>
      {action ? <div className='flex shrink-0 flex-wrap gap-2'>{action}</div> : null}
    </li>
  );
}

export default function Friends() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [friends, setFriends] = useState<ChatUser[]>([]);
  const [pending, setPending] = useState<PendingFriendRequest[]>([]);
  const [discover, setDiscover] = useState<ChatUser[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [loadingDiscover, setLoadingDiscover] = useState(false);
  const [actionId, setActionId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FriendsTab>('friends');

  const { register, handleSubmit, watch } = useForm<SearchFormValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: { search: '' },
  });

  const searchTerm = watch('search');
  const sortedFriends = useMemo(() => sortFriends(friends), [friends]);

  const loadFriendsAndPending = useCallback(async () => {
    setLoadingFriends(true);
    try {
      const [friendsList, pendingList] = await Promise.all([
        getFriends(),
        getPendingFriendRequests(),
      ]);
      setFriends(friendsList);
      setPending(pendingList);
    } catch (error) {
      logError('Friends', ERROR_MESSAGES.chat.friendsLoadFailed, error);
    } finally {
      setLoadingFriends(false);
    }
  }, []);

  useEffect(() => {
    void loadFriendsAndPending();
  }, [loadFriendsAndPending]);

  const onSearch = handleSubmit(async (values) => {
    setLoadingDiscover(true);
    setFeedback(null);
    try {
      const users = await discoverFriends(values.search?.trim() || undefined);
      setDiscover(sortFriends(users));
    } catch {
      setFeedback(t('Communication.friends.searchError'));
    } finally {
      setLoadingDiscover(false);
    }
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void (async () => {
        setLoadingDiscover(true);
        try {
          const users = await discoverFriends(searchTerm?.trim() || undefined);
          setDiscover(sortFriends(users));
        } catch {
          setFeedback(t('Communication.friends.searchError'));
        } finally {
          setLoadingDiscover(false);
        }
      })();
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchTerm, t]);

  const handleAccept = async (userId: number) => {
    setActionId(userId);
    setFeedback(null);
    try {
      await acceptFriendRequest(userId);
      await loadFriendsAndPending();
      setDiscover((prev) => prev.filter((user) => user.id !== userId));
      setActiveTab('friends');
      notify(t('Communication.friends.accepted'), 'success', 2200);
    } catch {
      setFeedback(t('Communication.friends.acceptError'));
    } finally {
      setActionId(null);
    }
  };

  const handleSendRequest = async (friendId: number) => {
    setActionId(friendId);
    setFeedback(null);
    try {
      await sendFriendRequest(friendId);
      setDiscover((prev) => prev.filter((user) => user.id !== friendId));
      setFeedback(t('Communication.friends.requestSent'));
    } catch {
      setFeedback(t('Communication.friends.requestError'));
    } finally {
      setActionId(null);
    }
  };

  const handleMessage = async (friendId: number) => {
    setActionId(friendId);
    try {
      await openPrivateChatWithUser(friendId, navigate, '/communication/friends');
    } catch (error) {
      notify(getApiErrorMessage(error, t('TeamDirectory.messageError')), 'error');
    } finally {
      setActionId(null);
    }
  };

  const tabs: Array<{ id: FriendsTab; label: string; count?: number; icon: ReactNode }> = [
    {
      id: 'friends',
      label: t('Communication.friends.tabs.friends'),
      count: friends.length,
      icon: <Users size={15} />,
    },
    {
      id: 'requests',
      label: t('Communication.friends.tabs.requests'),
      count: pending.length,
      icon: <UserCheck size={15} />,
    },
    {
      id: 'discover',
      label: t('Communication.friends.tabs.discover'),
      icon: <UserPlus size={15} />,
    },
  ];

  return (
    <div className='mx-auto flex h-full max-w-5xl flex-col gap-5 overflow-y-auto pb-8'>
      <section className='grid gap-3 sm:grid-cols-3'>
        <div className={`${card} p-4`}>
          <p className={`text-[10px] font-bold uppercase tracking-[0.2em] ${muted}`}>
            {t('Communication.friends.stats.friends')}
          </p>
          <p className={`mt-1 text-2xl font-bold ${textPrimary}`}>{friends.length}</p>
        </div>
        <div className={`${card} p-4`}>
          <p className={`text-[10px] font-bold uppercase tracking-[0.2em] ${muted}`}>
            {t('Communication.friends.stats.requests')}
          </p>
          <p className='mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400'>
            {pending.length}
          </p>
        </div>
        <div className={`${card} p-4`}>
          <p className={`text-[10px] font-bold uppercase tracking-[0.2em] ${muted}`}>
            {t('Communication.friends.stats.discoverable')}
          </p>
          <p className={`mt-1 text-2xl font-bold ${textPrimary}`}>{discover.length}</p>
        </div>
      </section>

      <div className='flex flex-wrap gap-2'>
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type='button'
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-200'
                  : 'border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:bg-[var(--color-hover-surface)]'
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.count != null ? (
                <span className='rounded-full bg-black/5 px-1.5 py-0.5 text-[10px] dark:bg-white/10'>
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {feedback ? (
        <p className='rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs text-blue-700 dark:border-blue-400/30 dark:bg-blue-500/10 dark:text-blue-200'>
          {feedback}
        </p>
      ) : null}

      {activeTab === 'friends' ? (
        <section className='space-y-3'>
          {loadingFriends ? (
            <SkeletonWidgetList rows={4} />
          ) : sortedFriends.length === 0 ? (
            <EmptyState
              title={t('Communication.friends.emptyFriendsTitle')}
              description={t('Communication.friends.emptyFriendsDescription')}
            />
          ) : (
            <ul className='space-y-3'>
              {sortedFriends.map((friend) => (
                <FriendCard
                  key={friend.id}
                  person={friend}
                  action={
                    <button
                      type='button'
                      disabled={actionId === friend.id}
                      onClick={() => void handleMessage(friend.id)}
                      className='inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-50 dark:border-blue-400/30 dark:bg-blue-500/10 dark:text-blue-200 dark:hover:bg-blue-500/20'
                    >
                      <MessageCircle size={16} />
                      {t('Communication.friends.message')}
                    </button>
                  }
                />
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {activeTab === 'requests' ? (
        <section className='space-y-3'>
          {loadingFriends ? (
            <p className={`text-sm ${muted}`}>{t('common.loading')}</p>
          ) : pending.length === 0 ? (
            <EmptyState
              title={t('Communication.friends.noRequestsTitle')}
              description={t('Communication.friends.noRequestsDescription')}
            />
          ) : (
            <ul className='space-y-3'>
              {pending.map((item) => (
                <FriendCard
                  key={item.id}
                  person={item.user}
                  action={
                    <button
                      type='button'
                      disabled={actionId === item.user.id}
                      onClick={() => void handleAccept(item.user.id)}
                      className='rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50'
                    >
                      {actionId === item.user.id ? '…' : t('Communication.friends.accept')}
                    </button>
                  }
                />
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {activeTab === 'discover' ? (
        <section className='space-y-4'>
          <form onSubmit={(event) => void onSearch(event)} className='relative max-w-xl'>
            <Search
              size={18}
              className='pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]'
            />
            <input
              {...register('search')}
              placeholder={t('Communication.friends.searchPlaceholder')}
              className='w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-3 pl-11 pr-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-blue-400 focus:outline-none'
            />
          </form>

          {loadingDiscover ? (
            <SkeletonWidgetList rows={4} />
          ) : discover.length === 0 ? (
            <EmptyState
              title={t('Communication.friends.noSearchResultsTitle')}
              description={t('Communication.friends.noSearchResults')}
            />
          ) : (
            <ul className='space-y-3'>
              {discover.map((person) => (
                <FriendCard
                  key={person.id}
                  person={person}
                  action={
                    <button
                      type='button'
                      disabled={actionId === person.id}
                      onClick={() => void handleSendRequest(person.id)}
                      className='rounded-xl border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-hover-surface)] disabled:opacity-50'
                    >
                      {actionId === person.id ? '…' : t('Communication.friends.addFriend')}
                    </button>
                  }
                />
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
