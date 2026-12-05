import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Calendar, ChevronDown, Hash, Pencil, Plus, Trash2, Video } from 'lucide-react';
import type { Chat, ChatTopicType } from '@/types/chat';
import { createClassChatTopic, deleteClassChatTopic, updateClassChatTopic } from '@/api/chat';
import { card, muted, textPrimary } from '@/styles/theme';

interface ClassChatTopicsPanelProps {
  classChat: Chat;
  topics: Chat[];
  selectedTopicId: number | null;
  currentUserId: number;
  canManage: boolean;
  onSelectTopic: (topicId: number) => void;
  onTopicsChanged: (topics: Chat[]) => void;
  className?: string;
  requestConfirmation?: (request: {
    title: string;
    message: string;
    destructive?: boolean;
    confirmLabel?: string;
    onConfirm: () => void;
  }) => void;
}

function topicIcon(type?: ChatTopicType | null) {
  switch (type) {
    case 'lessons':
      return Calendar;
    case 'video':
      return Video;
    case 'homework_personal':
      return BookOpen;
    default:
      return Hash;
  }
}

function sortTopics(topics: Chat[]): Chat[] {
  return [...topics].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

export default function ClassChatTopicsPanel({
  classChat,
  topics,
  selectedTopicId,
  currentUserId,
  canManage,
  onSelectTopic,
  onTopicsChanged,
  className = '',
  requestConfirmation,
}: ClassChatTopicsPanelProps) {
  const { t } = useTranslation();
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [homeworkOpen, setHomeworkOpen] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [busyTopicId, setBusyTopicId] = useState<number | null>(null);

  const { sharedTopics, homeworkTopics } = useMemo(() => {
    const sorted = sortTopics(topics);
    return {
      sharedTopics: sorted.filter((topic) => topic.topic_type !== 'homework_personal'),
      homeworkTopics: sorted.filter((topic) => topic.topic_type === 'homework_personal'),
    };
  }, [topics]);

  const displayTitle = (topic: Chat): string => {
    if (topic.topic_type === 'homework_personal' && topic.student_id === currentUserId) {
      return t('Communication.topics.myHomework');
    }
    return topic.title ?? t('Communication.topics.untitled');
  };

  const handleCreate = async () => {
    const title = newTitle.trim();
    if (!title) {
      return;
    }
    setSubmitting(true);
    try {
      const topic = await createClassChatTopic(classChat.id, { title });
      onTopicsChanged(sortTopics([...topics, topic]));
      onSelectTopic(topic.id);
      setNewTitle('');
      setCreating(false);
    } finally {
      setSubmitting(false);
    }
  };

  const startRename = (topic: Chat) => {
    setEditingId(topic.id);
    setEditTitle(topic.title ?? '');
  };

  const saveRename = async (topicId: number) => {
    const title = editTitle.trim();
    if (!title) {
      return;
    }
    setBusyTopicId(topicId);
    try {
      const updated = await updateClassChatTopic(topicId, title);
      onTopicsChanged(
        topics.map((topic) => (topic.id === topicId ? { ...topic, ...updated } : topic)),
      );
      setEditingId(null);
      setEditTitle('');
    } finally {
      setBusyTopicId(null);
    }
  };

  const handleDelete = (topic: Chat) => {
    const runDelete = async () => {
      setBusyTopicId(topic.id);
      try {
        await deleteClassChatTopic(topic.id);
        const next = topics.filter((item) => item.id !== topic.id);
        onTopicsChanged(next);
        if (selectedTopicId === topic.id && next[0]) {
          onSelectTopic(next[0].id);
        }
      } finally {
        setBusyTopicId(null);
      }
    };

    if (requestConfirmation) {
      requestConfirmation({
        title: t('Communication.topics.deleteTitle'),
        message: t('Communication.topics.deleteMessage', { title: topic.title }),
        destructive: true,
        confirmLabel: t('common.delete'),
        onConfirm: () => {
          void runDelete();
        },
      });
      return;
    }

    void runDelete();
  };

  const renderTopicRow = (topic: Chat) => {
    const active = selectedTopicId === topic.id;
    const Icon = topicIcon(topic.topic_type);
    const isEditing = editingId === topic.id;
    const rowBusy = busyTopicId === topic.id;
    const isHomeworkTopic = topic.topic_type === 'homework_personal';
    const canDelete = canManage && !isHomeworkTopic;
    const canRename = canManage && !isHomeworkTopic;
    const showTopicActions = canRename || canDelete;

    if (isEditing) {
      return (
        <div
          key={topic.id}
          className='space-y-2 rounded-xl border border-blue-200 bg-blue-50/50 p-2'
        >
          <input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className='w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none'
          />
          <div className='flex gap-1'>
            <button
              type='button'
              disabled={rowBusy}
              onClick={() => void saveRename(topic.id)}
              className='flex-1 rounded-lg bg-blue-600 py-1.5 text-xs font-bold text-white disabled:opacity-50'
            >
              {t('common.save')}
            </button>
            <button
              type='button'
              onClick={() => {
                setEditingId(null);
                setEditTitle('');
              }}
              className='rounded-lg border border-[var(--color-border-subtle)] px-2 py-1.5 text-xs'
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div
        key={topic.id}
        className={`flex items-center gap-0.5 rounded-xl ${
          active ? 'bg-blue-50 dark:bg-blue-500/15' : ''
        }`}
      >
        <button
          type='button'
          onClick={() => onSelectTopic(topic.id)}
          className={`flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
            active
              ? 'font-semibold text-blue-700 dark:text-blue-200'
              : 'text-[var(--color-text-primary)] hover:bg-[var(--color-hover-surface)]'
          }`}
        >
          <Icon size={14} className='shrink-0 opacity-70' />
          <span className='truncate'>{displayTitle(topic)}</span>
          {(topic.unread_count ?? 0) > 0 ? (
            <span className='ml-auto shrink-0 rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white'>
              {topic.unread_count}
            </span>
          ) : null}
        </button>
        {showTopicActions ? (
          <div className='flex shrink-0 items-center gap-0.5 pe-1'>
            {canRename ? (
              <button
                type='button'
                disabled={rowBusy}
                onClick={() => startRename(topic)}
                className='rounded-lg p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-hover-surface)] hover:text-blue-600'
                aria-label={t('Communication.topics.rename')}
              >
                <Pencil size={12} />
              </button>
            ) : null}
            {canDelete ? (
              <button
                type='button'
                disabled={rowBusy}
                onClick={() => handleDelete(topic)}
                className='rounded-lg p-1 text-[var(--color-text-muted)] hover:bg-red-50 hover:text-red-600'
                aria-label={t('common.delete')}
              >
                <Trash2 size={12} />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <aside
      className={`${card} flex h-full max-h-full min-h-0 w-full shrink-0 flex-col overflow-hidden lg:w-60 ${className}`}
    >
      <div className='border-b border-[var(--color-border-subtle)] p-4'>
        <p className={`text-[10px] font-bold uppercase tracking-[0.2em] ${muted}`}>
          {t('Communication.topics.title')}
        </p>
        <p className={`mt-1 truncate text-sm font-semibold ${textPrimary}`}>
          {classChat.title ?? classChat.group?.name}
        </p>
      </div>

      <div className='flex-1 min-h-0 space-y-2 overflow-y-auto overscroll-contain p-2'>
        <div className='space-y-1'>{sharedTopics.map(renderTopicRow)}</div>

        {homeworkTopics.length > 0 ? (
          <div className='border-t border-[var(--color-border-subtle)] pt-2'>
            <button
              type='button'
              onClick={() => setHomeworkOpen((value) => !value)}
              className='mb-1 flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] font-bold uppercase tracking-wide text-[var(--color-text-muted)] hover:bg-[var(--color-hover-surface)]'
            >
              <span>{t('Communication.topics.homeworkSection')}</span>
              <span className='flex items-center gap-1'>
                <span className='rounded-full bg-black/5 px-1.5 py-0.5 text-[10px] dark:bg-white/10'>
                  {homeworkTopics.length}
                </span>
                <ChevronDown size={14} className={homeworkOpen ? 'rotate-180' : ''} />
              </span>
            </button>
            {homeworkOpen ? (
              <div className='max-h-[min(24rem,40vh)] space-y-1 overflow-y-auto overscroll-contain'>
                {homeworkTopics.map(renderTopicRow)}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {canManage ? (
        <div className='border-t border-[var(--color-border-subtle)] p-3'>
          {creating ? (
            <div className='space-y-2'>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={t('Communication.topics.newTopicPlaceholder')}
                className='w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm focus:border-blue-400 focus:outline-none'
              />
              <div className='flex gap-2'>
                <button
                  type='button'
                  disabled={submitting}
                  onClick={() => void handleCreate()}
                  className='flex-1 rounded-xl bg-blue-600 py-2 text-xs font-bold text-white disabled:opacity-50'
                >
                  {t('common.create')}
                </button>
                <button
                  type='button'
                  onClick={() => {
                    setCreating(false);
                    setNewTitle('');
                  }}
                  className='rounded-xl border border-[var(--color-border-subtle)] px-3 py-2 text-xs font-semibold'
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          ) : (
            <button
              type='button'
              onClick={() => setCreating(true)}
              className='inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--color-border)] py-2 text-xs font-semibold text-[var(--color-text-muted)] hover:bg-[var(--color-hover-surface)]'
            >
              <Plus size={14} />
              {t('Communication.topics.createTopic')}
            </button>
          )}
        </div>
      ) : null}
    </aside>
  );
}
