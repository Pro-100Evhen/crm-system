import { useLocation } from 'react-router-dom';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Bot, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { ASSISTANT_COMPACT_MEDIA } from '@/features/assistant/constants';
import { useAssistantChat } from '@/features/assistant/hooks/useAssistantChat';
import AssistantPanel from '@/features/assistant/components/AssistantPanel';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import '@/features/assistant/components/assistant.css';

export default function AssistantWidget() {
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  const isCommunicationHub = location.pathname.startsWith('/communication');
  const [open, setOpen] = useState(false);
  const isCompact = useMediaQuery(ASSISTANT_COMPACT_MEDIA);
  const { messages, sendMessage, clearMessages, isSending } = useAssistantChat();

  if (isLoading || !isAuthenticated) {
    return null;
  }

  const fabSize = isCompact ? 20 : 22;
  const iconSize = isCompact ? 22 : 24;

  return createPortal(
    <>
      <div
        className={`assistant-widget-anchor fixed z-[100] flex flex-col items-end pointer-events-none ${
          open && isCompact ? 'assistant-widget-anchor--panel-open' : ''
        } ${isCommunicationHub ? 'assistant-widget-anchor--communication' : ''}`}
      >
        {!open ? (
          <div className='assistant-support-hint pointer-events-none hidden sm:flex flex-col items-end gap-1 mb-2'>
            <span className='assistant-fab-hint inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-700 bg-white border border-slate-200 shadow-lg dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200'>
              <span className='w-2 h-2 rounded-full bg-emerald-500 animate-pulse' />
              {t('Assistant.fabLabel')}
            </span>
            <span className='text-[11px] text-slate-500 pr-1 max-w-[200px] text-right leading-snug'>
              {t('Assistant.fabHint')}
            </span>
          </div>
        ) : null}

        <button
          type='button'
          onClick={() => setOpen((prev) => !prev)}
          className={`assistant-fab pointer-events-auto relative flex items-center justify-center rounded-full transition-colors active:scale-95 ${
            isCompact ? 'assistant-fab--compact w-12 h-12' : 'w-14 h-14'
          } ${
            open
              ? 'assistant-fab--open bg-slate-800 hover:bg-slate-900 text-white shadow-xl'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white'
          }`}
          aria-label={open ? t('Assistant.close') : t('Assistant.open')}
          aria-expanded={open}
          aria-haspopup='dialog'
        >
          {!open && isCompact ? (
            <span className='assistant-fab-mobile-badge' aria-hidden='true' />
          ) : null}
          {open ? <X size={fabSize} /> : <Bot size={iconSize} />}
        </button>
      </div>

      <AssistantPanel
        open={open}
        onClose={() => setOpen(false)}
        messages={messages}
        onSend={sendMessage}
        onClear={clearMessages}
        isSending={isSending}
      />
    </>,
    document.body,
  );
}
