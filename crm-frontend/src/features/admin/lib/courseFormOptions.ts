import { readCourseFormSuggestionsStorage } from '@/features/admin/lib/courseFormSuggestionsStorage';
import type { AdminCourse } from '@/types/courses';

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'uk'),
  );
}

export function buildCourseCategorySuggestions(courses: AdminCourse[] = []): string[] {
  const stored = readCourseFormSuggestionsStorage();
  const hidden = new Set(stored.hiddenCategories);

  return uniqueSorted([...courses.map((course) => course.category), ...stored.categories]).filter(
    (value) => !hidden.has(value),
  );
}

export function buildCourseLevelSuggestions(courses: AdminCourse[] = []): string[] {
  const stored = readCourseFormSuggestionsStorage();
  const hidden = new Set(stored.hiddenLevels);

  return uniqueSorted([...courses.map((course) => course.level), ...stored.levels]).filter(
    (value) => !hidden.has(value),
  );
}
