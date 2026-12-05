import { formatDateToDatetimeLocal } from '@/utils/scheduleDisplay';

export function defaultLessonStartEnd(slot?: Date | null): {
  start_time: string;
  end_time: string;
} {
  const base = slot ?? new Date();
  const start = new Date(base);

  const clickedDayCell =
    slot != null && start.getHours() === 0 && start.getMinutes() === 0 && start.getSeconds() === 0;

  if (clickedDayCell) {
    start.setHours(10, 0, 0, 0);
  } else {
    const minutes = start.getMinutes();
    start.setMinutes(minutes >= 30 ? 30 : 0, 0, 0);
    if (minutes > 30) {
      start.setHours(start.getHours() + 1);
      start.setMinutes(0, 0, 0);
    }
  }

  const end = new Date(start);
  end.setMinutes(end.getMinutes() + 60);

  return {
    start_time: formatDateToDatetimeLocal(start),
    end_time: formatDateToDatetimeLocal(end),
  };
}
