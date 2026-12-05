import type { Lesson } from '@/types/schedule';
import { getLessonNumberBadgeStyle, lessonNumberLabel } from '@/utils/scheduleDisplay';

interface LessonNumberBadgeProps {
  lesson: Lesson;
  className?: string;
  size?: 'sm' | 'md';
}

export default function LessonNumberBadge({
  lesson,
  className = '',
  size = 'md',
}: LessonNumberBadgeProps) {
  const number = lessonNumberLabel(lesson);

  if (!number) {
    return null;
  }

  const sizeClass = size === 'sm' ? 'lesson-number-badge--sm' : 'lesson-number-badge--md';
  const badgeStyle = getLessonNumberBadgeStyle(lesson);

  return (
    <span
      className={`lesson-number-badge ${sizeClass} ${className}`.trim()}
      style={badgeStyle}
      aria-label={`Урок ${number}`}
    >
      {number}
    </span>
  );
}
