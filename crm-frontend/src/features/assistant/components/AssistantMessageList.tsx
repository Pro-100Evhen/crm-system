import { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { AssistantMessage } from '@/types/assistant';

function AssistantTypingIndicator({ label }: { label: string }) {
  return (
    <div className='flex justify-start assistant-message'>
      <div className='inline-flex items-center gap-2 rounded-2xl rounded-bl-md bg-white border border-slate-200 px-3 py-2.5 text-sm text-slate-500 shadow-sm'>
        <span className='inline-flex items-center gap-1' aria-hidden='true'>
          <span className='assistant-typing-dot w-1.5 h-1.5 rounded-full bg-indigo-400' />
          <span className='assistant-typing-dot w-1.5 h-1.5 rounded-full bg-indigo-400' />
          <span className='assistant-typing-dot w-1.5 h-1.5 rounded-full bg-indigo-400' />
        </span>
        <span>{label}</span>
      </div>
    </div>
  );
}

interface AssistantMessageListProps {
  messages: AssistantMessage[];
  isSending: boolean;
}

const AssistantMessageList = forwardRef<HTMLDivElement, AssistantMessageListProps>(
  function AssistantMessageList({ messages, isSending }, ref) {
    const { t } = useTranslation();

    return (
      <div ref={ref} className='flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/80 min-h-0'>
        {messages.length === 0 ? (
          <div className='assistant-message'>
            <div className='rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2.5 text-sm text-indigo-900 leading-relaxed'>
              {t('Assistant.welcome')}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`assistant-message flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-md shadow-md shadow-indigo-600/20'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-md shadow-sm'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}

        {isSending ? <AssistantTypingIndicator label={t('Assistant.thinking')} /> : null}
      </div>
    );
  },
);

export default AssistantMessageList;
