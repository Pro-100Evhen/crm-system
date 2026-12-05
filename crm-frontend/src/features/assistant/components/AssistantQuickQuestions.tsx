import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/context/AuthContext';
import {
  ASSISTANT_SUGGESTION_ICONS,
  assistantSuggestionTranslationKey,
  getAssistantSuggestionKeys,
  type AssistantSuggestionKey,
} from '@/features/assistant/lib/assistantSuggestions';

interface AssistantQuickQuestionsProps {
  layout: 'sidebar' | 'collapsible';
  disabled?: boolean;
  onPick: (message: string) => void;
}

function QuickQuestionButton({
  suggestionKey,
  disabled,
  onClick,
  label,
}: {
  suggestionKey: AssistantSuggestionKey;
  disabled: boolean;
  onClick: (key: AssistantSuggestionKey) => void;
  label: string;
}) {
  const Icon = ASSISTANT_SUGGESTION_ICONS[suggestionKey];

  return (
    <button
      type='button'
      onClick={() => onClick(suggestionKey)}
      disabled={disabled}
      className='assistant-quick-btn w-full text-left text-[11px] leading-snug px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-800 disabled:opacity-50 flex items-start gap-2 dark:border-slate-600 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-200'
    >
      <Icon size={13} className='shrink-0 mt-0.5 text-indigo-500' />
      <span>{label}</span>
    </button>
  );
}

function QuickQuestionList({
  disabled,
  onPickKey,
  className,
  suggestionKeys,
  getLabel,
}: {
  disabled: boolean;
  onPickKey: (key: AssistantSuggestionKey) => void;
  className: string;
  suggestionKeys: readonly AssistantSuggestionKey[];
  getLabel: (key: AssistantSuggestionKey) => string;
}) {
  return (
    <div className={className}>
      {suggestionKeys.map((key) => (
        <QuickQuestionButton
          key={key}
          suggestionKey={key}
          disabled={disabled}
          onClick={onPickKey}
          label={getLabel(key)}
        />
      ))}
    </div>
  );
}

export default function AssistantQuickQuestions({
  layout,
  disabled = false,
  onPick,
}: AssistantQuickQuestionsProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const suggestionKeys = getAssistantSuggestionKeys(user);

  const getLabel = (key: AssistantSuggestionKey) => t(assistantSuggestionTranslationKey(user, key));

  const pickKey = (key: AssistantSuggestionKey) => {
    onPick(getLabel(key));
    if (layout === 'collapsible') {
      setOpen(false);
    }
  };

  if (layout === 'sidebar') {
    return (
      <aside
        className='flex flex-col w-[148px] shrink-0 border-r border-slate-100 bg-white min-h-0 dark:border-slate-700 dark:bg-slate-900'
        aria-label={t('Assistant.quickQuestions')}
      >
        <p className='text-[10px] font-semibold uppercase tracking-wide text-slate-400 px-3 pt-2.5 pb-1 shrink-0'>
          {t('Assistant.quickQuestions')}
        </p>
        <QuickQuestionList
          disabled={disabled}
          onPickKey={pickKey}
          suggestionKeys={suggestionKeys}
          getLabel={getLabel}
          className='flex-1 min-h-0 h-0 overflow-y-auto overscroll-contain p-2.5 pt-0 space-y-1.5 assistant-quick-scroll'
        />
      </aside>
    );
  }

  return (
    <div className='border-t border-slate-100 bg-white shrink-0 dark:border-slate-700 dark:bg-slate-900'>
      <button
        type='button'
        onClick={() => setOpen((value) => !value)}
        disabled={disabled}
        aria-expanded={open}
        aria-controls='assistant-quick-questions-panel'
        className='flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-slate-50 disabled:opacity-50 dark:hover:bg-slate-800/60'
      >
        <span className='min-w-0'>
          <span className='block text-[10px] font-semibold uppercase tracking-wide text-slate-400'>
            {t('Assistant.quickQuestions')}
          </span>
          <span className='block text-xs text-slate-600 truncate mt-0.5 dark:text-slate-300'>
            {open ? t('Assistant.quickQuestionsHide') : t('Assistant.quickQuestionsShow')}
          </span>
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-indigo-500' : ''
          }`}
        />
      </button>

      {open ? (
        <div id='assistant-quick-questions-panel'>
          <QuickQuestionList
            disabled={disabled}
            onPickKey={pickKey}
            suggestionKeys={suggestionKeys}
            getLabel={getLabel}
            className='assistant-quick-panel border-t border-slate-100 bg-slate-50/60 px-2.5 py-2 max-h-40 overflow-y-auto overscroll-contain space-y-1.5 assistant-quick-scroll dark:border-slate-700 dark:bg-slate-800/40'
          />
        </div>
      ) : null}
    </div>
  );
}
