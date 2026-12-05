import type { TFunction } from 'i18next';
import { z } from 'zod';

import { SETTINGS_VALIDATION } from '@/features/admin/schemas/settingsValidation';

export function createStudentProfileSchema(t: TFunction) {
  return z.object({
    email: z.string().email(t(SETTINGS_VALIDATION.emailInvalid)),
    phone: z.string().max(50).optional().or(z.literal('')),
  });
}

export type StudentProfileValues = z.infer<ReturnType<typeof createStudentProfileSchema>>;

export const STUDENT_PROFILE_API_ERROR_FIELDS = ['email', 'phone'] as const satisfies ReadonlyArray<
  keyof StudentProfileValues
>;
