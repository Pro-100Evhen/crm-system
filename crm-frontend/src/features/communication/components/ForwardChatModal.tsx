import { useTranslation } from 'react-i18next';
import type { Chat } from '@/types/chat';
import { X } from 'lucide-react';
import { getChatTitle } from '@/utils/chatDisplay';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import { modalHeader, modalOverlay, modalPanel, muted, textPrimary } from '@/styles/theme';

interface ForwardChatModalProps {
  open: boolean;
  currentChatId: number;
  chats: Chat[];
  currentUserId: number;
  onClose: () => void;
  onSelectChat: (chatId: number) => void;
}

export default function ForwardChatModal({
  open,
  currentChatId,
  chats,
  currentUserId,
  onClose,
  onSelectChat,
}: ForwardChatModalProps) {
  const { t } = useTranslation();
  useModalBodyScrollbarCompensation(open);

  if (!open) {
    return null;
  }

  const list = chats.filter((c) => c.id !== currentChatId);

  return (
    <div className='fixed inset-0 z-[120] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        onClick={onClose}
        aria-label={t('common.close')}
      />
      <div className={`${modalPanel} max-h-[70vh] max-w-md`}>
        <div className={`${modalHeader} px-5`}>
          <h2 className={`text-lg font-bold ${textPrimary}`}>
            {t('Communication.modals.forwardTitle')}
          </h2>
          <button
            type='button'
            onClick={onClose}
            className={`rounded-xl p-2 ${muted} hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-primary)]`}
          >
            <X size={20} />
          </button>
        </div>
        <ul className='overflow-y-auto p-3 space-y-1 flex-1'>
          {list.length === 0 ? (
            <p className={`text-center py-8 text-sm ${muted}`}>
              {t('Communication.modals.noOtherChats')}
            </p>
          ) : (
            list.map((chat) => (
              <li key={chat.id}>
                <button
                  type='button'
                  onClick={() => {
                    onSelectChat(chat.id);
                    onClose();
                  }}
                  className='w-full text-left px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100 hover:border-blue-200 hover:bg-blue-50 transition-colors'
                >
                  <span className='font-bold text-sm'>{getChatTitle(chat, currentUserId)}</span>
                  {chat.latest_message?.message && (
                    <p className='text-[11px] text-slate-500 truncate mt-0.5'>
                      {chat.latest_message.message}
                    </p>
                  )}
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
