import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';
import { X, Users, UserX, Volume2, VolumeX } from 'lucide-react';
import axios from 'axios';
import {
  kickChatUser,
  muteChatUser,
  unmuteChatUser,
  updateClassChatMemberRole,
  getChatById,
} from '@/api/chat';
import type { Chat, ChatUser } from '@/types/chat';
import type { ConfirmationRequest } from './ConfirmationModal';
import { getApiErrorMessage, logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import { notify } from '@/utils/notify';
import UserPresenceBadge from '@/components/users/UserPresenceBadge';
import UserAvatar from '@/components/users/UserAvatar';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import { getModalRoot } from '@/utils/modalRoot';
import { modalHeader, modalOverlay, modalPanel, muted, textPrimary } from '@/styles/theme';

function isActiveMute(iso: string | null | undefined): boolean {
  if (!iso) {
    return false;
  }
  return new Date(iso).getTime() > Date.now();
}

interface ChatParticipantsModalProps {
  open: boolean;
  chat: Chat;
  currentUserId: number;
  showOwnerModeration: boolean;
  requestConfirmation: (request: ConfirmationRequest) => void;
  onClose: () => void;
  onChatUpdated: (chat: Chat) => void;
}

export default function ChatParticipantsModal({
  open,
  chat,
  currentUserId,
  showOwnerModeration,
  requestConfirmation,
  onClose,
  onChatUpdated,
}: ChatParticipantsModalProps) {
  const { t } = useTranslation();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [displayChat, setDisplayChat] = useState<Chat>(chat);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [kickProcessingUserId, setKickProcessingUserId] = useState<number | null>(null);
  const kickInFlightRef = useRef(false);

  const mutePresets = useMemo(
    () =>
      [
        { label: t('Communication.modals.mute15m'), minutes: 15 },
        { label: t('Communication.modals.mute1h'), minutes: 60 },
        { label: t('Communication.modals.mute24h'), minutes: 1440 },
      ] as const,
    [t],
  );

  useModalBodyScrollbarCompensation(open);

  useEffect(() => {
    if (!open) {
      return;
    }

    setDisplayChat(chat);

    if ((chat.users?.length ?? 0) > 0) {
      return;
    }

    let cancelled = false;
    setLoadingMembers(true);

    void getChatById(chat.id)
      .then((full) => {
        if (!cancelled) {
          setDisplayChat(full);
          onChatUpdated(full);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          logError('Chat', ERROR_MESSAGES.chat.loadChatsFailed, error);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingMembers(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, chat, onChatUpdated]);

  useEffect(() => {
    if (!open) {
      kickInFlightRef.current = false;
      setKickProcessingUserId(null);
    }
  }, [open]);

  if (!open) {
    return null;
  }

  const users: ChatUser[] = displayChat.users ?? [];

  const handleMute = async (userId: number, durationMinutes: number) => {
    setBusyId(userId);
    try {
      const updated = await muteChatUser(chat.id, {
        user_id: userId,
        duration_minutes: durationMinutes,
      });
      onChatUpdated(updated);
      notify(t('Communication.modals.muteSuccess'), 'success', 3000);
    } catch (e) {
      notify(getApiErrorMessage(e, t('Communication.modals.muteError')), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleUnmute = async (userId: number) => {
    setBusyId(userId);
    try {
      const updated = await unmuteChatUser(chat.id, userId);
      onChatUpdated(updated);
      notify(t('Communication.modals.unmuteSuccess'), 'success', 3000);
    } catch (e) {
      notify(getApiErrorMessage(e, t('Communication.modals.unmuteError')), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleToggle = async (user: ChatUser) => {
    const nextRole = user.role === 'admin' || user.is_chat_admin ? 'member' : 'admin';
    setBusyId(user.id);
    try {
      const updated = await updateClassChatMemberRole(chat.id, user.id, nextRole);
      onChatUpdated(updated);
      setDisplayChat(updated);
      notify(
        nextRole === 'admin'
          ? t('Communication.modals.makeAdmin')
          : t('Communication.modals.removeAdmin'),
        'success',
        2500,
      );
    } catch (e) {
      notify(getApiErrorMessage(e, ERROR_MESSAGES.chat.kickFailed), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const confirmKick = async (userId: number) => {
    if (kickInFlightRef.current) {
      return;
    }
    kickInFlightRef.current = true;
    setKickProcessingUserId(userId);
    try {
      const updated = await kickChatUser(chat.id, userId);
      const filteredUsers = (updated.users ?? chat.users ?? []).filter(
        (u) => Number(u.id) !== Number(userId),
      );
      const updatedChat: Chat = {
        ...chat,
        ...updated,
        users: filteredUsers,
      };
      setDisplayChat(updatedChat);
      onChatUpdated(updatedChat);
    } catch (e) {
      if (axios.isAxiosError(e)) {
        logError('Chat', ERROR_MESSAGES.chat.kickFailed, {
          status: e.response?.status,
          data: e.response?.data,
        });
        const data = e.response?.data as { message?: string; error?: string } | undefined;
        const fromBody =
          (typeof data?.message === 'string' && data.message) ||
          (typeof data?.error === 'string' && data.error) ||
          '';
        notify(fromBody || getApiErrorMessage(e, ERROR_MESSAGES.chat.kickFailed), 'error');
      } else {
        logError('Chat', ERROR_MESSAGES.chat.kickFailed, e);
        notify(getApiErrorMessage(e, ERROR_MESSAGES.chat.kickFailed), 'error');
      }
    } finally {
      kickInFlightRef.current = false;
      setKickProcessingUserId(null);
    }
  };

  const requestKick = (userId: number) => {
    requestConfirmation({
      title: t('Communication.modals.kickTitle'),
      message: t('Communication.modals.kickMessage'),
      destructive: true,
      confirmLabel: t('common.delete'),
      onConfirm: () => {
        void confirmKick(userId);
      },
    });
  };

  return createPortal(
    <div className='fixed inset-0 z-[100] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('common.close')}
        onClick={onClose}
      />
      <div className={`${modalPanel} max-h-[85vh] max-w-md`}>
        <div className={modalHeader}>
          <div className='flex items-center gap-2'>
            <Users className='text-blue-600 dark:text-blue-400' size={20} />
            <h3 className={`font-bold ${textPrimary}`}>
              {t('Communication.modals.participantsTitle')}
            </h3>
          </div>
          <button
            type='button'
            onClick={onClose}
            className={`rounded-xl p-2 ${muted} hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]`}
            aria-label={t('common.close')}
          >
            <X size={20} />
          </button>
        </div>
        <ul className='overflow-y-auto p-3 space-y-2'>
          {loadingMembers ? (
            <li className='px-4 py-8 text-center text-sm text-slate-500'>{t('common.loading')}</li>
          ) : users.length === 0 ? (
            <li className='px-4 py-8 text-center text-sm text-slate-500'>
              {t('Communication.modals.noParticipants')}
            </li>
          ) : (
            users.map((u) => {
              const muted = isActiveMute(u.muted_until);
              const isSelf = u.id === currentUserId;
              const showMods = showOwnerModeration && !isSelf;
              const rowBusy = busyId === u.id;
              const kickBusyThisRow = kickProcessingUserId === u.id;
              const kickGlobalLock = kickProcessingUserId !== null;

              return (
                <li
                  key={u.id}
                  className='flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3'
                >
                  <div className='flex items-start gap-3'>
                    <UserAvatar
                      name={u.name}
                      avatarUrl={u.avatar_url}
                      size='md'
                      presenceStatus={u.presence_status}
                      showPresence
                    />
                    <div className='flex min-w-0 flex-1 flex-col gap-1'>
                      <p className='font-semibold text-slate-900 text-sm leading-snug break-words'>
                        {u.name}
                      </p>
                      <p className='text-xs text-slate-500 leading-snug break-all'>{u.email}</p>
                      {u.presence_status ? (
                        <div className='mt-1'>
                          <UserPresenceBadge
                            status={u.presence_status}
                            note={u.presence_note}
                            compact
                          />
                        </div>
                      ) : null}
                      {muted && (
                        <p className='text-[10px] text-amber-600/90 uppercase tracking-wide'>
                          {t('Communication.modals.muted')}
                        </p>
                      )}
                      {u.is_chat_admin || u.role === 'admin' || u.role === 'owner' ? (
                        <p className='text-[10px] font-semibold uppercase tracking-wide text-blue-600'>
                          {u.role === 'owner' ? 'Owner' : 'Admin'}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {showMods && (
                    <div className='flex flex-wrap items-center gap-2 w-full pt-2 border-t border-slate-200'>
                      {u.role !== 'owner' ? (
                        <button
                          type='button'
                          disabled={rowBusy || kickBusyThisRow}
                          onClick={() => void handleRoleToggle(u)}
                          className='inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-blue-500/20 text-blue-700 hover:bg-blue-500/30 disabled:opacity-40 whitespace-nowrap'
                        >
                          {u.role === 'admin' || u.is_chat_admin
                            ? t('Communication.modals.removeAdmin')
                            : t('Communication.modals.makeAdmin')}
                        </button>
                      ) : null}
                      {muted ? (
                        <button
                          type='button'
                          disabled={rowBusy || kickBusyThisRow}
                          onClick={() => void handleUnmute(u.id)}
                          className='inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-40 whitespace-nowrap'
                        >
                          <Volume2 size={14} /> {t('Communication.modals.unmute')}
                        </button>
                      ) : (
                        <>
                          <span className='sr-only'>
                            {t('Communication.modals.muteDurationAria')}
                          </span>
                          {mutePresets.map((p) => (
                            <button
                              key={p.minutes}
                              type='button'
                              disabled={rowBusy || kickBusyThisRow}
                              onClick={() => void handleMute(u.id, p.minutes)}
                              className='inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 disabled:opacity-40 whitespace-nowrap'
                            >
                              <VolumeX size={14} /> {p.label}
                            </button>
                          ))}
                        </>
                      )}
                      <button
                        type='button'
                        disabled={rowBusy || kickGlobalLock}
                        onClick={() => requestKick(u.id)}
                        className='inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-500/20 text-red-300 hover:bg-red-500/30 disabled:opacity-40 whitespace-nowrap'
                      >
                        <UserX size={14} /> {t('Communication.modals.kickFromChat')}
                      </button>
                    </div>
                  )}
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>,
    getModalRoot(),
  );
}
