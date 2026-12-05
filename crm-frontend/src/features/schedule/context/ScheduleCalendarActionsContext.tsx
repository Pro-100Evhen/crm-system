import { createContext, useContext } from 'react';
import type { Lesson } from '@/types/schedule';

export type ScheduleCalendarActions = {
  showOverlappingLessons: (slotDate: Date, lessons: Lesson[]) => void;
};

export const ScheduleCalendarActionsContext = createContext<ScheduleCalendarActions | null>(null);

export function useScheduleCalendarActions(): ScheduleCalendarActions {
  const ctx = useContext(ScheduleCalendarActionsContext);
  if (!ctx) {
    throw new Error(
      'useScheduleCalendarActions must be used within ScheduleCalendarActionsContext',
    );
  }
  return ctx;
}
