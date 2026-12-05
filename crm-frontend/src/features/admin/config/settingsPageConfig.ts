import type { ProfileValues } from '@/features/admin/schemas/profileSchemas';

export interface SettingsPasswordFieldConfig {
  name: 'current_password' | 'password' | 'password_confirmation';
  id: string;
  labelKey: 'Settings.currentPassword' | 'Settings.newPassword' | 'Settings.confirmPassword';
  autoComplete: 'current-password' | 'new-password';
}

export const SETTINGS_PASSWORD_FIELDS: SettingsPasswordFieldConfig[] = [
  {
    name: 'current_password',
    id: 'settings-current-password',
    labelKey: 'Settings.currentPassword',
    autoComplete: 'current-password',
  },
  {
    name: 'password',
    id: 'settings-new-password',
    labelKey: 'Settings.newPassword',
    autoComplete: 'new-password',
  },
  {
    name: 'password_confirmation',
    id: 'settings-confirm-password',
    labelKey: 'Settings.confirmPassword',
    autoComplete: 'new-password',
  },
];

export interface SettingsProfileFieldConfig {
  name: keyof ProfileValues;
  labelKey: string;
  placeholderKey: string;
  type?: 'text' | 'email' | 'tel' | 'number';
}

export const SETTINGS_PROFILE_BASE_FIELDS: SettingsProfileFieldConfig[] = [
  {
    name: 'name',
    labelKey: 'Settings.nameLabel',
    placeholderKey: 'Settings.namePlaceholder',
  },
  {
    name: 'email',
    labelKey: 'Settings.emailLabel',
    placeholderKey: 'Settings.emailPlaceholder',
    type: 'email',
  },
  {
    name: 'phone',
    labelKey: 'Settings.phoneLabel',
    placeholderKey: 'Settings.phonePlaceholder',
    type: 'tel',
  },
];

export const SETTINGS_PROFILE_TEACHER_FIELDS: SettingsProfileFieldConfig[] = [
  {
    name: 'specialization',
    labelKey: 'Settings.specializationLabel',
    placeholderKey: 'Settings.specializationPlaceholder',
  },
  {
    name: 'weekly_load',
    labelKey: 'Settings.weeklyLoadLabel',
    placeholderKey: 'Settings.weeklyLoadPlaceholder',
    type: 'number',
  },
];
