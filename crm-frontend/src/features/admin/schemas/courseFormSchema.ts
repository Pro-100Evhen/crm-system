import type { TFunction } from 'i18next';
import { z } from 'zod';

import { DEFAULT_COURSE_COLOR } from '@/features/admin/config/coursesPageConfig';

export function createCourseFormSchema(t: TFunction) {
  return z.object({
    name: z.string().trim().min(1, t('CoursesTab.form.validation.nameRequired')),
    category: z.string().trim().min(1, t('CoursesTab.form.validation.categoryRequired')),
    level: z.string().trim().min(1, t('CoursesTab.form.validation.levelRequired')),
    code: z.string().trim().max(64, t('CoursesTab.form.validation.codeMax')),
    description: z.string().trim().max(5000, t('CoursesTab.form.validation.descriptionMax')),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, t('CoursesTab.form.validation.colorRequired')),
    teacher_id: z.number().int().positive().nullable(),
  });
}

export type CourseFormValues = z.infer<ReturnType<typeof createCourseFormSchema>>;

export const emptyCourseFormValues: CourseFormValues = {
  name: '',
  category: '',
  level: '',
  code: '',
  description: '',
  color: DEFAULT_COURSE_COLOR,
  teacher_id: null,
};
