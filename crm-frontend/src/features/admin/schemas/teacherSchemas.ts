import type { TFunction } from 'i18next';
import { z } from 'zod';

import { SETTINGS_VALIDATION } from './settingsValidation';

export function createTeacherSchema(t: TFunction) {
  return z.object({
    name: z.string().min(3, t(SETTINGS_VALIDATION.nameShort)),
    email: z.string().email(t(SETTINGS_VALIDATION.emailInvalid)),
    password: z.string().min(8, t(SETTINGS_VALIDATION.passwordMin)),
    specialization: z.string().trim().optional(),
    weekly_load: z
      .number()
      .min(0, t('TeachersTab.validation.loadMin'))
      .max(60, t('TeachersTab.validation.loadMax')),
  });
}

export type CreateTeacherValues = z.infer<ReturnType<typeof createTeacherSchema>>;
