import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Search, Users } from 'lucide-react';
import { createChat, getFriends } from '@/api/chat';
import type { Chat, ChatUser } from '@/types/chat';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import { logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import { modalHeader, modalOverlay, modalPanel, muted, textPrimary } from '@/styles/theme';
import UserAvatar from '@/components/users/UserAvatar';

interface CreateChatModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (chat: Chat) => void;
}

export default function CreateChatModal({ open, onClose, onCreated }: CreateChatModalProps) {
  const { t } = useTranslation();
  const [friends, setFriends] = useState<ChatUser[]>([]);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Синхронно відстежуємо «модалка ще відкрита», щоб ігнорувати пізні відповіді getFriends після закриття. */
  const modalOpenRef = useRef(false);

  useModalBodyScrollbarCompensation(open);

  useEffect(() => {
    modalOpenRef.current = open;
    if (!open) {
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const loadFriends = useCallback(async (term?: string) => {
    setLoading(true);
    setError(null);
    try {
      const list = await getFriends(term?.trim() || undefined);
      if (!modalOpenRef.current) {
        return;
      }
      setFriends(list);
    } catch {
      if (!modalOpenRef.current) {
        return;
      }
      setError(ERROR_MESSAGES.chat.friendsLoadFailed);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    setSelectedIds([]);
    setTitle('');
    setSearch('');
    void loadFriends();
  }, [open, loadFriends]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const timer = window.setTimeout(() => {
      void loadFriends(search);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, open, loadFriends]);

  const sortedFriends = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return friends;
    }
    return [...friends].sort((a, b) => {
      const aMatch = a.name.toLowerCase().includes(term) || a.email.toLowerCase().includes(term);
      const bMatch = b.name.toLowerCase().includes(term) || b.email.toLowerCase().includes(term);
      if (aMatch === bMatch) {
        return a.name.localeCompare(b.name, 'uk');
      }
      return aMatch ? -1 : 1;
    });
  }, [friends, search]);

  const toggleUser = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((uid) => uid !== id) : [...prev, id],
    );
  };

  const handleSubmit = async () => {
    if (selectedIds.length === 0) {
      setError(t('Communication.modals.selectParticipant'));
      return;
    }
    setSubmitting(true);
    setError(null);

    let chat: Awaited<ReturnType<typeof createChat>> | null = null;
    try {
      chat = await createChat({
        user_ids: selectedIds,
        title: selectedIds.length > 1 && title.trim() ? title.trim() : undefined,
      });
    } catch {
      if (modalOpenRef.current) {
        setError(ERROR_MESSAGES.chat.createFailed);
      }
      return;
    } finally {
      setSubmitting(false);
    }

    if (chat == null || chat.id == null || Number.isNaN(Number(chat.id))) {
      if (modalOpenRef.current) {
        setError(t('Communication.modals.invalidChatResponse'));
      }
      return;
    }

    setError(null);
    modalOpenRef.current = false;
    try {
      onCreated(chat);
      onClose();
    } catch (e) {
      modalOpenRef.current = true;
      logError('Chat', ERROR_MESSAGES.chat.createFailed, e);
      setError(t('Communication.modals.createRefreshError'));
    }
  };

  if (!open) {
    return null;
  }

  return (
    <div className='fixed inset-0 z-[100] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        onClick={onClose}
        aria-label={t('common.close')}
      />
      <div className={`${modalPanel} max-w-lg overflow-hidden`}>
        <div className={`${modalHeader} px-6`}>
          <div className='flex items-center gap-3'>
            <div className='w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600'>
              <Users size={20} />
            </div>
            <div>
              <h2 className={`text-lg font-bold ${textPrimary}`}>
                {t('Communication.modals.createChatTitle')}
              </h2>
              <p className={`text-[10px] uppercase tracking-widest ${muted}`}>
                {t('Communication.modals.createChatSubtitle')}
              </p>
            </div>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='p-2 text-slate-400 hover:text-slate-900 rounded-xl hover:bg-slate-100'
          >
            <X size={20} />
          </button>
        </div>

        <div className='p-6 space-y-4 max-h-[60vh] overflow-y-auto'>
          <div className='relative'>
            <Search className='absolute left-4 top-1/2 -translate-y-1/2 text-slate-500' size={18} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Communication.modals.searchFriends')}
              className='w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-300'
            />
          </div>

          {selectedIds.length > 1 && (
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('Communication.modals.groupNamePlaceholder')}
              className='w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-300'
            />
          )}

          {error && (
            <p className='text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2'>
              {error}
            </p>
          )}

          {loading ? (
            <p className='text-center text-slate-500 text-sm py-8 animate-pulse'>
              {t('common.loading')}
            </p>
          ) : sortedFriends.length === 0 ? (
            <p className='text-center text-slate-500 text-sm py-8'>
              {t('Communication.modals.noFriendsHint')}
            </p>
          ) : (
            <ul className='space-y-2'>
              {sortedFriends.map((friend) => {
                const selected = selectedIds.includes(friend.id);
                return (
                  <li key={friend.id}>
                    <button
                      type='button'
                      onClick={() => toggleUser(friend.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl border transition-all text-left ${selected ? 'bg-blue-50 border-blue-600/40' : 'bg-slate-50 border-slate-100 hover:border-slate-200'}`}
                    >
                      <UserAvatar name={friend.name} avatarUrl={friend.avatar_url} size='md' />
                      <div className='min-w-0 flex-1'>
                        <p className='font-bold text-sm truncate'>{friend.name}</p>
                        <p className='text-[10px] text-slate-500 truncate'>{friend.email}</p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border-2 shrink-0 ${selected ? 'bg-blue-600 border-blue-500' : 'border-slate-600'}`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className='p-6 border-t border-slate-200 flex gap-3'>
          <button
            type='button'
            onClick={onClose}
            className='flex-1 py-3 rounded-2xl border border-slate-200 text-slate-400 font-bold text-sm hover:bg-slate-100'
          >
            {t('common.cancel')}
          </button>
          <button
            type='button'
            disabled={submitting || selectedIds.length === 0}
            onClick={() => void handleSubmit()}
            className='flex-1 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm disabled:opacity-40 hover:shadow-lg hover:shadow-blue-600/30 transition-shadow'
          >
            {submitting ? t('Communication.modals.creating') : t('common.create')}
          </button>
        </div>
      </div>
    </div>
  );
}
