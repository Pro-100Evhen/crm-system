import { describe, expect, it } from 'vitest';

import {
  filterCoursesByStatus,
  isCourseInactive,
  isCourseWithoutGroups,
} from '@/features/admin/lib/coursesList';
import type { AdminCourse } from '@/types/courses';

function course(partial: Partial<AdminCourse> = {}): AdminCourse {
  return {
    id: 1,
    name: 'English',
    category: 'Мови',
    level: 'A1',
    group_courses: [],
    ...partial,
  };
}

describe('coursesList', () => {
  it('marks course inactive when only archived group courses remain', () => {
    const item = course({
      group_courses: [
        {
          id: 10,
          group_id: 2,
          course_id: 1,
          completion_status: 'archived',
          is_ready_for_archive: false,
          has_cancelled_lessons: false,
          archived_at: '2026-01-01T00:00:00Z',
        },
      ],
    });

    expect(isCourseInactive(item)).toBe(true);
    expect(filterCoursesByStatus([item], 'inactive')).toHaveLength(1);
  });

  it('marks course without groups when no bindings exist', () => {
    const item = course();

    expect(isCourseWithoutGroups(item)).toBe(true);
    expect(filterCoursesByStatus([item], 'withoutGroup')).toHaveLength(1);
  });
});
