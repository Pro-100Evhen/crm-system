import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { defaultLessonStartEnd } from '@/features/schedule/lib/lessonFormDefaults';

describe('defaultLessonStartEnd', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 5, 14, 44, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });
  it('uses clicked calendar day in month view (midnight slot → 10:00)', () => {
    const slot = new Date(2026, 2, 15, 0, 0, 0);

    const { start_time, end_time } = defaultLessonStartEnd(slot);

    expect(start_time).toBe('2026-03-15T10:00');
    expect(end_time).toBe('2026-03-15T11:00');
  });

  it('rounds week/day slot time to nearest 30 minutes', () => {
    const slot = new Date(2026, 2, 15, 12, 17, 0);

    const { start_time } = defaultLessonStartEnd(slot);

    expect(start_time).toBe('2026-03-15T12:00');
  });

  it('falls back to current time when no slot is provided', () => {
    const { start_time } = defaultLessonStartEnd(null);

    expect(start_time).toBe('2026-06-05T15:00');
  });
});
