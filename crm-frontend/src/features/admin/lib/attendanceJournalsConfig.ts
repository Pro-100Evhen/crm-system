import type { TFunction } from 'i18next';

import type { AttendanceJournalsLabels } from '@/features/admin/lib/attendancePageLabels';
import type { Lesson } from '@/types/schedule';

export interface AttendanceJournalTableColumn {
  key: string;
  label: (t: TFunction) => string;
}

export const ATTENDANCE_JOURNAL_TABLE_COLUMNS: AttendanceJournalTableColumn[] = [
  { key: 'date', label: (t) => t('Schedule.journal.lessonDate', 'Дата') },
  { key: 'group', label: (t) => t('common.group', 'Група') },
  { key: 'course', label: (t) => t('common.course', 'Курс') },
  { key: 'teacher', label: (t) => t('common.teacher', 'Викладач') },
  { key: 'status', label: (t) => t('common.status', 'Статус') },
  { key: 'journal', label: (t) => t('Attendance.journals.fillStatus', 'Журнал') },
  { key: 'actions', label: () => '' },
];

export interface JournalFillState {
  filled: number;
  expected: number;
  isComplete: boolean;
}

export function getJournalFillState(lesson: Lesson): JournalFillState {
  const journal = lesson.attendance_journal;
  const filled = journal?.filled ?? lesson.attendance_records?.length ?? 0;
  const expected = journal?.expected ?? 0;
  const isComplete = journal?.is_complete ?? (expected > 0 && filled >= expected);

  return { filled, expected, isComplete };
}

export function buildJournalFillLabel(
  state: JournalFillState,
  labels: AttendanceJournalsLabels,
  t: TFunction,
): string {
  if (state.expected === 0) {
    return labels.notFilled;
  }

  if (state.isComplete) {
    return t('Attendance.journals.filled', {
      filled: state.filled,
      expected: state.expected,
      defaultValue: `${state.filled} / ${state.expected}`,
    });
  }

  if (state.filled === 0) {
    return labels.notFilled;
  }

  return `${labels.partial} (${state.filled}/${state.expected})`;
}

export function getJournalFillClass(state: JournalFillState): string {
  if (state.isComplete) {
    return 'text-emerald-600';
  }

  if (state.filled === 0) {
    return 'text-rose-600';
  }

  return 'text-amber-600';
}
