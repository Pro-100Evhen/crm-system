import type { TFunction } from 'i18next';
import { z } from 'zod';

export function createGroupFormSchema(t: TFunction) {
  return z
    .object({
      name: z.string().trim().min(1, t('GroupsTab.form.validation.nameRequired')),
      teacher_id: z.number().int().positive(t('GroupsTab.form.validation.teacherRequired')),
      max_students: z
        .number()
        .int()
        .min(1, t('GroupsTab.form.validation.maxStudentsMin'))
        .max(100, t('GroupsTab.form.validation.maxStudentsMax')),
      status: z.enum(['pending', 'active']),
      student_ids: z.array(z.number().int().positive()),
    })
    .superRefine((values, ctx) => {
      if (values.status === 'active' && values.student_ids.length < values.max_students) {
        ctx.addIssue({
          code: 'custom',
          path: ['status'],
          message: t('GroupsTab.form.validation.activeRequiresFullRoster'),
        });
      }

      if (values.student_ids.length > values.max_students) {
        ctx.addIssue({
          code: 'custom',
          path: ['student_ids'],
          message: t('GroupsTab.form.validation.tooManyStudents'),
        });
      }
    });
}

export type GroupFormValues = z.infer<ReturnType<typeof createGroupFormSchema>>;

export const emptyGroupFormValues: GroupFormValues = {
  name: '',
  teacher_id: 0,
  max_students: 20,
  status: 'pending',
  student_ids: [],
};
