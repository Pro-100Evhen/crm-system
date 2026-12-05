import type {
  CreateUserValues,
  EditStaffUserValues,
  ForcedPasswordValues,
  PasswordValues,
  ProfileValues,
} from './profileSchemas';

export const SETTINGS_VALIDATION = {
  nameShort: 'Settings.validation.nameShort',
  emailInvalid: 'Settings.validation.emailInvalid',
  currentPasswordRequired: 'Settings.validation.currentPasswordRequired',
  passwordMin: 'Settings.validation.passwordMin',
  passwordMismatch: 'Settings.validation.passwordMismatch',
} as const;

export const PROFILE_API_ERROR_FIELDS = [
  'name',
  'email',
  'phone',
  'presence_status',
  'presence_note',
  'specialization',
  'weekly_load',
] as const satisfies ReadonlyArray<keyof ProfileValues>;

export const PASSWORD_API_ERROR_FIELDS = [
  'current_password',
  'password',
  'password_confirmation',
] as const satisfies ReadonlyArray<keyof PasswordValues>;

export const FORCED_PASSWORD_API_ERROR_FIELDS = [
  'password',
  'password_confirmation',
] as const satisfies ReadonlyArray<keyof ForcedPasswordValues>;

export const STAFF_USER_API_ERROR_FIELDS = [
  'name',
  'email',
  'password',
  'role',
  'specialization',
  'weekly_load',
] as const satisfies ReadonlyArray<keyof CreateUserValues>;

export const EDIT_STAFF_USER_API_ERROR_FIELDS = [
  'name',
  'email',
  'status',
  'specialization',
  'weekly_load',
] as const satisfies ReadonlyArray<keyof EditStaffUserValues>;
