import { useEffect, useRef, useState } from 'react';
import type { AssistantMessage } from '@/types/assistant';
import AssistantChatForm from '@/features/assistant/components/AssistantChatForm';
import AssistantMessageList from '@/features/assistant/components/AssistantMessageList';
import AssistantPanelHeader from '@/features/assistant/components/AssistantPanelHeader';
import AssistantQuickQuestions from '@/features/assistant/components/AssistantQuickQuestions';
import { useAssistantPanelResize } from '@/features/assistant/hooks/useAssistantPanelResize';
import '@/features/assistant/components/assistant.css';

interface AssistantPanelProps {
  open: boolean;
  onClose: () => void;
  messages: AssistantMessage[];
  onSend: (message: string) => Promise<void>;
  onClear: () => void;
  isSending: boolean;
}

export default function AssistantPanel({
  open,
  onClose,
  messages,
  onSend,
  onClear,
  isSending,
}: AssistantPanelProps) {
  const { dimensions, isCompactLayout, isResizing, startResize, resetSize, showSidebar } =
    useAssistantPanelResize();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [inputResetKey, setInputResetKey] = useState(0);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isSending, open]);

  const handleQuickPick = (text: string) => {
    void onSend(text);
    setInputResetKey((key) => key + 1);
  };

  if (!open) return null;

  return (
    <div
      className={`assistant-panel fixed z-[100] flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xl dark:border-[var(--color-border)] dark:bg-[var(--color-surface-elevated)] dark:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.55)] ${
        isCompactLayout ? 'assistant-panel--compact' : 'bottom-24 right-4 sm:right-6'
      } ${isResizing ? 'select-none' : ''}`}
      style={isCompactLayout ? undefined : { width: dimensions.width, height: dimensions.height }}
      role='dialog'
      aria-modal='false'
      aria-labelledby='assistant-panel-title'
    >
      <AssistantPanelHeader
        isCompactLayout={isCompactLayout}
        hasMessages={messages.length > 0}
        onResetSize={resetSize}
        onClear={onClear}
        onClose={onClose}
        onStartResize={startResize}
      />

      <div className='flex flex-1 min-h-0'>
        {showSidebar ? (
          <AssistantQuickQuestions layout='sidebar' disabled={isSending} onPick={handleQuickPick} />
        ) : null}

        <div className='flex flex-1 flex-col min-w-0 min-h-0'>
          <AssistantMessageList ref={scrollRef} messages={messages} isSending={isSending} />

          {!showSidebar ? (
            <AssistantQuickQuestions
              layout='collapsible'
              disabled={isSending}
              onPick={handleQuickPick}
            />
          ) : null}

          <AssistantChatForm
            open={open}
            isSending={isSending}
            inputResetKey={inputResetKey}
            onSend={onSend}
          />
        </div>
      </div>
    </div>
  );
}
