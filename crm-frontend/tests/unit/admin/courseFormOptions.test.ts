import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildCourseCategorySuggestions,
  buildCourseLevelSuggestions,
} from '@/features/admin/lib/courseFormOptions';
import {
  hideCourseFormSuggestion,
  rememberCourseFormSuggestions,
} from '@/features/admin/lib/courseFormSuggestionsStorage';
import type { AdminCourse } from '@/types/courses';

const sampleCourses: AdminCourse[] = [
  {
    id: 1,
    name: 'Python',
    category: 'Програмування',
    level: 'Beginner',
    code: 'PY-101',
  },
  {
    id: 2,
    name: 'English A1',
    category: 'Мови',
    level: 'A1',
    code: 'ENG-A1',
  },
];

describe('admin/courseFormOptions', () => {
  beforeEach(() => {
    const store: Record<string, string> = {};
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
    });
  });
  it('uses only existing course values without preset categories', () => {
    const suggestions = buildCourseCategorySuggestions(sampleCourses);

    expect(suggestions).toContain('Мови');
    expect(suggestions).toContain('Програмування');
    expect(suggestions).not.toContain('Гуманітарні');
    expect(new Set(suggestions).size).toBe(suggestions.length);
  });

  it('uses only existing course values without preset levels', () => {
    const suggestions = buildCourseLevelSuggestions(sampleCourses);

    expect(suggestions).toContain('A1');
    expect(suggestions).toContain('Beginner');
    expect(suggestions).not.toContain('B2');
    expect(new Set(suggestions).size).toBe(suggestions.length);
  });

  it('remembers and hides custom suggestions', () => {
    rememberCourseFormSuggestions('Дизайн', 'Pro');
    hideCourseFormSuggestion('category', 'Дизайн');

    const suggestions = buildCourseCategorySuggestions([]);

    expect(suggestions).not.toContain('Дизайн');
    expect(buildCourseLevelSuggestions([])).toContain('Pro');
  });
});
