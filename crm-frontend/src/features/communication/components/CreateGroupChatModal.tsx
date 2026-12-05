import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GraduationCap, Search, X } from 'lucide-react';
import { createClassChatForGroup, searchClassChatGroups } from '@/api/chat';
import type { Chat } from '@/types/chat';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import { ERROR_MESSAGES } from '@/errors/messages';
import { modalHeader, modalOverlay, modalPanel, muted, textPrimary } from '@/styles/theme';

interface CreateGroupChatModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (chat: Chat) => void;
}

export default function CreateGroupChatModal({
  open,
  onClose,
  onCreated,
}: CreateGroupChatModalProps) {
  const { t } = useTranslation();
  const [groups, setGroups] = useState<Awaited<ReturnType<typeof searchClassChatGroups>>>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const modalOpenRef = useRef(false);

  useModalBodyScrollbarCompensation(open);

  useEffect(() => {
    modalOpenRef.current = open;
    if (!open) {
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const loadGroups = useCallback(async (term?: string) => {
    setLoading(true);
    setError(null);
    try {
      const list = await searchClassChatGroups(term?.trim() || undefined);
      if (!modalOpenRef.current) {
        return;
      }
      setGroups(list);
    } catch {
      if (modalOpenRef.current) {
        setError(ERROR_MESSAGES.chat.createFailed);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    setSearch('');
    void loadGroups();
  }, [open, loadGroups]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const timer = window.setTimeout(() => {
      void loadGroups(search);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, open, loadGroups]);

  const handleSelect = async (groupId: number) => {
    setSubmitting(true);
    setError(null);
    try {
      const chat = await createClassChatForGroup(groupId);
      modalOpenRef.current = false;
      onCreated(chat);
      onClose();
    } catch {
      if (modalOpenRef.current) {
        setError(ERROR_MESSAGES.chat.createFailed);
      }
    } finally {
      setSubmitting(false);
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
            <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600'>
              <GraduationCap size={20} />
            </div>
            <div>
              <h2 className={`text-lg font-bold ${textPrimary}`}>
                {t('Communication.modals.createGroupChatTitle')}
              </h2>
              <p className={`text-[10px] uppercase tracking-widest ${muted}`}>
                {t('Communication.modals.createGroupChatSubtitle')}
              </p>
            </div>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900'
          >
            <X size={20} />
          </button>
        </div>

        <div className='max-h-[60vh] space-y-4 overflow-y-auto p-6'>
          <div className='relative'>
            <Search className='absolute left-4 top-1/2 -translate-y-1/2 text-slate-500' size={18} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Communication.modals.searchGroups')}
              className='w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-300 focus:outline-none'
            />
          </div>

          {error ? (
            <p className='rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600'>
              {error}
            </p>
          ) : null}

          {loading ? (
            <p className='animate-pulse py-8 text-center text-sm text-slate-500'>
              {t('common.loading')}
            </p>
          ) : groups.length === 0 ? (
            <p className='py-8 text-center text-sm text-slate-500'>
              {t('Communication.modals.noGroupsHint')}
            </p>
          ) : (
            <ul className='space-y-2'>
              {groups.map((group) => (
                <li key={group.id}>
                  <button
                    type='button'
                    disabled={submitting}
                    onClick={() => void handleSelect(group.id)}
                    className='flex w-full flex-col gap-1 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-left transition-all hover:border-slate-200 disabled:opacity-50'
                  >
                    <span className='truncate text-sm font-bold text-slate-900'>{group.name}</span>
                    {group.teacher ? (
                      <span className='text-[11px] text-slate-500'>
                        {t('Communication.modals.groupTeacher', { name: group.teacher.name })}
                      </span>
                    ) : null}
                    {group.has_class_chat ? (
                      <span className='text-[10px] font-semibold uppercase tracking-wide text-emerald-600'>
                        {t('Communication.modals.groupChatExists')}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
