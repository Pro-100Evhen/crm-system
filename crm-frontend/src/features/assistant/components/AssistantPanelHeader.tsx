import { type MouseEvent as ReactMouseEvent } from 'react';
import { Bot, GripHorizontal, RotateCcw, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface AssistantPanelHeaderProps {
  isCompactLayout: boolean;
  hasMessages: boolean;
  onResetSize: () => void;
  onClear: () => void;
  onClose: () => void;
  onStartResize: (event: ReactMouseEvent<HTMLButtonElement>) => void;
}

export default function AssistantPanelHeader({
  isCompactLayout,
  hasMessages,
  onResetSize,
  onClear,
  onClose,
  onStartResize,
}: AssistantPanelHeaderProps) {
  const { t } = useTranslation();

  return (
    <>
      {!isCompactLayout ? (
        <button
          type='button'
          onMouseDown={onStartResize}
          className='assistant-resize-handle absolute top-0 left-0 z-10 flex items-center justify-center w-8 h-8 rounded-br-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/90 transition-colors'
          aria-label={t('Assistant.resizeHandle')}
          title={t('Assistant.resizeHint')}
        >
          <GripHorizontal size={16} className='rotate-45' />
        </button>
      ) : null}

      <header
        className={`assistant-header-gradient relative shrink-0 px-4 py-3.5 text-white ${
          isCompactLayout ? 'pl-4' : 'pl-11'
        }`}
      >
        <div className='flex items-start justify-between gap-2'>
          <div className='flex items-center gap-3 min-w-0'>
            <div className='w-10 h-10 rounded-xl bg-white/20 border border-white/25 flex items-center justify-center shrink-0 shadow-sm'>
              <Bot size={20} className='text-white' />
            </div>
            <div className='min-w-0'>
              <div className='flex items-center gap-2 flex-wrap'>
                <h2 id='assistant-panel-title' className='text-sm font-bold truncate'>
                  {t('Assistant.title')}
                </h2>
                <span className='inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-emerald-400/20 text-emerald-50 border border-emerald-300/30'>
                  <span className='w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse' />
                  {t('Assistant.onlineBadge')}
                </span>
              </div>
              <p className='text-xs text-indigo-100/90 truncate mt-0.5'>
                {t('Assistant.subtitle')}
              </p>
            </div>
          </div>

          <div className='flex items-center gap-0.5 shrink-0'>
            {!isCompactLayout ? (
              <button
                type='button'
                onClick={onResetSize}
                className='p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors'
                aria-label={t('Assistant.resetSize')}
                title={t('Assistant.resetSize')}
              >
                <RotateCcw size={16} />
              </button>
            ) : null}
            {hasMessages ? (
              <button
                type='button'
                onClick={onClear}
                className='p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors'
                aria-label={t('Assistant.clear')}
                title={t('Assistant.clear')}
              >
                <Trash2 size={16} />
              </button>
            ) : null}
            <button
              type='button'
              onClick={onClose}
              className='p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors'
              aria-label={t('Assistant.close')}
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <p className='mt-2 text-[11px] leading-snug text-indigo-100/80 border-t border-white/10 pt-2'>
          {t('Assistant.supportHint')}
        </p>
      </header>
    </>
  );
}
