import { describe, expect, it } from 'vitest';
import {
  EMPTY_SCHEDULE_SEARCH,
  hasActiveScheduleSearch,
  lessonMatchesSearchFilters,
  buildHourOptions,
} from '@/utils/scheduleLessonFilters';
import type { Lesson } from '@/types/schedule';

const sampleLesson: Lesson = {
  id: 1,
  group_id: 1,
  course_id: 1,
  teacher_id: 1,
  start_time: '2026-03-15T14:00:00.000Z',
  end_time: '2026-03-15T15:00:00.000Z',
  status: 'scheduled',
  cancelled: false,
};

describe('schedule/scheduleLessonFilters', () => {
  it('hasActiveScheduleSearch detects empty filters', () => {
    expect(hasActiveScheduleSearch(EMPTY_SCHEDULE_SEARCH)).toBe(false);
    expect(hasActiveScheduleSearch({ ...EMPTY_SCHEDULE_SEARCH, month: '2026-03' })).toBe(true);
  });

  it('lessonMatchesSearchFilters filters by month', () => {
    expect(
      lessonMatchesSearchFilters(sampleLesson, { ...EMPTY_SCHEDULE_SEARCH, month: '2026-03' }),
    ).toBe(true);
    expect(
      lessonMatchesSearchFilters(sampleLesson, { ...EMPTY_SCHEDULE_SEARCH, month: '2026-04' }),
    ).toBe(false);
  });

  it('lessonMatchesSearchFilters filters by hour in local timezone', () => {
    const hour = new Date(sampleLesson.start_time).getHours();
    expect(lessonMatchesSearchFilters(sampleLesson, { ...EMPTY_SCHEDULE_SEARCH, hour })).toBe(true);
    expect(
      lessonMatchesSearchFilters(sampleLesson, {
        ...EMPTY_SCHEDULE_SEARCH,
        hour: (hour + 1) % 24,
      }),
    ).toBe(false);
  });

  it('buildHourOptions returns 24 entries', () => {
    expect(buildHourOptions()).toHaveLength(24);
    expect(buildHourOptions()[0].label).toBe('00:00');
  });
});
