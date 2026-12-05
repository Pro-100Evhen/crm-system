import type { TFunction } from 'i18next';
import { z } from 'zod';

import { SETTINGS_VALIDATION } from './settingsValidation';

const optionalNumber = z.preprocess((value) => {
  if (value === '' || value === null || value === undefined) {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isNaN(parsed) ? undefined : parsed;
}, z.number().int().min(0).max(168).optional());

export function createProfileSchema(t: TFunction) {
  return z.object({
    name: z.string().min(2, t(SETTINGS_VALIDATION.nameShort)),
    email: z.string().email(t(SETTINGS_VALIDATION.emailInvalid)),
    phone: z.string().max(50).optional().or(z.literal('')),
    presence_status: z.enum(['available', 'away', 'vacation', 'commuting', 'dnd', 'in_meeting']),
    presence_note: z.string().max(120).optional().or(z.literal('')),
    specialization: z.string().max(255).optional().or(z.literal('')),
    weekly_load: optionalNumber,
  });
}

function createPasswordFieldsSchema(t: TFunction) {
  return z.object({
    password: z.string().min(8, t(SETTINGS_VALIDATION.passwordMin)),
    password_confirmation: z.string(),
  });
}

function withPasswordConfirmationRefine<T extends z.ZodTypeAny>(schema: T, t: TFunction) {
  return schema.refine(
    (data: z.infer<T>) =>
      (data as { password: string; password_confirmation: string }).password ===
      (data as { password: string; password_confirmation: string }).password_confirmation,
    {
      message: t(SETTINGS_VALIDATION.passwordMismatch),
      path: ['password_confirmation'],
    },
  );
}

export function createPasswordSchema(t: TFunction) {
  return withPasswordConfirmationRefine(
    createPasswordFieldsSchema(t).extend({
      current_password: z.string().min(1, t(SETTINGS_VALIDATION.currentPasswordRequired)),
    }),
    t,
  );
}

export function createForcedPasswordSchema(t: TFunction) {
  return withPasswordConfirmationRefine(createPasswordFieldsSchema(t), t);
}

export function createStaffUserSchema(t: TFunction) {
  return z.object({
    name: z.string().min(3, t(SETTINGS_VALIDATION.nameShort)),
    email: z.string().email(t(SETTINGS_VALIDATION.emailInvalid)),
    password: z.string().min(8, t(SETTINGS_VALIDATION.passwordMin)),
    role: z.enum(['admin', 'teacher', 'manager', 'student']),
    specialization: z.string().max(255).optional(),
    weekly_load: z.number().int().min(0).max(168).optional(),
  });
}

export function createEditStaffUserSchema(t: TFunction) {
  return z.object({
    name: z.string().min(2, t(SETTINGS_VALIDATION.nameShort)),
    email: z.string().email(t(SETTINGS_VALIDATION.emailInvalid)),
    status: z.enum(['active', 'inactive']),
    specialization: z.string().max(255).optional(),
    weekly_load: z.number().int().min(0).max(168).optional(),
  });
}

export type EditStaffUserValues = z.infer<ReturnType<typeof createEditStaffUserSchema>>;

export type ProfileValues = z.infer<ReturnType<typeof createProfileSchema>>;
export type PasswordValues = z.infer<ReturnType<typeof createPasswordSchema>>;
export type ForcedPasswordValues = z.infer<ReturnType<typeof createForcedPasswordSchema>>;
export type CreateUserValues = z.infer<ReturnType<typeof createStaffUserSchema>>;
