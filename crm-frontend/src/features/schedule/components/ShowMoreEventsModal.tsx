import { format } from 'date-fns';
import { uk } from 'date-fns/locale';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import type { Lesson } from '@/types/schedule';
import {
  formatLessonRange,
  lessonStatusLabel,
  lessonNumberWithPrefix,
  lessonTitle,
} from '@/utils/scheduleDisplay';
import { getLessonCalendarChipStyle } from '@/utils/scheduleCalendar';
import LessonNumberBadge from './LessonNumberBadge';
import { getModalRoot } from '@/utils/modalRoot';
import { modalHeader, modalOverlay, modalPanel, muted, textPrimary } from '@/styles/theme';

interface ShowMoreEventsModalProps {
  open: boolean;
  date: Date | null;
  lessons: Lesson[];
  onSelect: (lesson: Lesson) => void;
  onClose: () => void;
}

export default function ShowMoreEventsModal({
  open,
  date,
  lessons,
  onSelect,
  onClose,
}: ShowMoreEventsModalProps) {
  if (!open || !date) {
    return null;
  }

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button type='button' className={modalOverlay} aria-label='Закрити' onClick={onClose} />
      <div
        className={`${modalPanel} max-h-[80vh] max-w-md shadow-sm`}
        role='dialog'
        aria-modal='true'
      >
        <div className={`${modalHeader} shrink-0`}>
          <div>
            <h3 className={`font-bold ${textPrimary}`}>Заняття за день</h3>
            <p className={`mt-0.5 text-xs ${muted}`}>
              {format(date, 'd MMMM yyyy', { locale: uk })}
            </p>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='rounded-xl p-2 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)]'
          >
            <X size={20} />
          </button>
        </div>
        <ul className='schedule-modal-scroll min-h-0 flex-1 space-y-2 overflow-y-auto p-3'>
          {lessons.map((lesson) => {
            const chipStyle = getLessonCalendarChipStyle(lesson);

            return (
              <li key={lesson.id}>
                <button
                  type='button'
                  onClick={() => {
                    onSelect(lesson);
                    onClose();
                  }}
                  className='w-full rounded-xl border p-4 text-left shadow-sm transition-transform hover:scale-[1.01]'
                  style={{
                    backgroundColor: chipStyle.backgroundColor,
                    borderColor: chipStyle.borderColor,
                    opacity: chipStyle.opacity,
                    color: '#ffffff',
                  }}
                >
                  <div className='flex min-w-0 items-center gap-2'>
                    <LessonNumberBadge lesson={lesson} size='sm' />
                    <p className='truncate text-sm font-semibold'>{lessonTitle(lesson)}</p>
                  </div>
                  {lessonNumberWithPrefix(lesson) ? (
                    <p className='mt-1 text-[11px] font-medium opacity-90'>
                      {lessonNumberWithPrefix(lesson)}
                    </p>
                  ) : null}
                  <p className='mt-1 text-xs opacity-90'>
                    {formatLessonRange(lesson.start_time, lesson.end_time)}
                  </p>
                  <span className='mt-2 inline-block rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide'>
                    {lessonStatusLabel(lesson, 'admin')}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    getModalRoot(),
  );
}
