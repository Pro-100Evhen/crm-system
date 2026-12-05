import { useCallback, useMemo, useState } from 'react';

import {
  buildCourseCategorySuggestions,
  buildCourseLevelSuggestions,
} from '@/features/admin/lib/courseFormOptions';
import { hideCourseFormSuggestion } from '@/features/admin/lib/courseFormSuggestionsStorage';
import type { AdminCourse } from '@/types/courses';

export function useCourseFormSuggestionOptions(courses: AdminCourse[] = []) {
  const [revision, setRevision] = useState(0);

  const refresh = useCallback(() => {
    setRevision((current) => current + 1);
  }, []);

  const categorySuggestions = useMemo(
    () => buildCourseCategorySuggestions(courses),
    // revision intentionally busts memo when suggestions are hidden in localStorage
    // eslint-disable-next-line react-hooks/exhaustive-deps -- revision is a cache-bust signal
    [courses, revision],
  );

  const levelSuggestions = useMemo(
    () => buildCourseLevelSuggestions(courses),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- revision is a cache-bust signal
    [courses, revision],
  );

  const removeCategorySuggestion = useCallback(
    (value: string) => {
      hideCourseFormSuggestion('category', value);
      refresh();
    },
    [refresh],
  );

  const removeLevelSuggestion = useCallback(
    (value: string) => {
      hideCourseFormSuggestion('level', value);
      refresh();
    },
    [refresh],
  );

  return {
    categorySuggestions,
    levelSuggestions,
    removeCategorySuggestion,
    removeLevelSuggestion,
    refreshSuggestionOptions: refresh,
  };
}
