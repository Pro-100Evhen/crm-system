import { describe, expect, it } from 'vitest';

import { courseCanDelete } from '@/features/admin/lib/courseDelete';
import type { AdminCourse } from '@/types/courses';

function course(overrides: Partial<AdminCourse> = {}): AdminCourse {
  return {
    id: 1,
    name: 'English B2',
    category: 'Languages',
    level: 'B2',
    ...overrides,
  };
}

describe('courseCanDelete', () => {
  it('uses can_delete from API when group courses are not loaded', () => {
    expect(courseCanDelete(course({ can_delete: true }))).toBe(true);
    expect(courseCanDelete(course({ can_delete: false }))).toBe(false);
  });

  it('prefers group_courses data over stale can_delete flag', () => {
    expect(
      courseCanDelete(
        course({
          can_delete: false,
          group_courses: [
            {
              id: 1,
              group_id: 10,
              course_id: 1,
              completion_status: 'in_progress',
              is_ready_for_archive: false,
              has_cancelled_lessons: false,
              archived_at: null,
              lessons_count: 0,
            },
          ],
        }),
      ),
    ).toBe(true);
  });

  it('allows delete when there are no group courses', () => {
    expect(courseCanDelete(course({ group_courses: [] }))).toBe(true);
  });

  it('allows delete when active group bindings have no lessons', () => {
    expect(
      courseCanDelete(
        course({
          group_courses: [
            {
              id: 1,
              group_id: 10,
              course_id: 1,
              completion_status: 'in_progress',
              is_ready_for_archive: false,
              has_cancelled_lessons: false,
              archived_at: null,
              lessons_count: 0,
            },
          ],
        }),
      ),
    ).toBe(true);
  });

  it('blocks delete for active group courses with lessons', () => {
    expect(
      courseCanDelete(
        course({
          group_courses: [
            {
              id: 1,
              group_id: 10,
              course_id: 1,
              completion_status: 'in_progress',
              is_ready_for_archive: false,
              has_cancelled_lessons: false,
              archived_at: null,
              lessons_count: 2,
            },
            {
              id: 2,
              group_id: 11,
              course_id: 1,
              completion_status: 'archived',
              is_ready_for_archive: false,
              has_cancelled_lessons: false,
              archived_at: '2026-01-01T00:00:00.000Z',
              lessons_count: 5,
            },
          ],
        }),
      ),
    ).toBe(false);
  });

  it('allows delete when only archived bindings have lessons', () => {
    expect(
      courseCanDelete(
        course({
          group_courses: [
            {
              id: 2,
              group_id: 11,
              course_id: 1,
              completion_status: 'archived',
              is_ready_for_archive: false,
              has_cancelled_lessons: false,
              archived_at: '2026-01-01T00:00:00.000Z',
              lessons_count: 5,
            },
          ],
        }),
      ),
    ).toBe(true);
  });

  it('allows delete when active binding has only cancelled lessons', () => {
    expect(
      courseCanDelete(
        course({
          group_courses: [
            {
              id: 1,
              group_id: 10,
              course_id: 1,
              completion_status: 'has_cancelled_lessons',
              is_ready_for_archive: false,
              has_cancelled_lessons: true,
              archived_at: null,
              lessons_count: 3,
            },
          ],
        }),
      ),
    ).toBe(true);
  });
});
