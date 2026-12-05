import axios from 'axios';

import { getApiErrorMessage } from './parseApiError';

export const PASSWORD_RESET_REQUIRED_MESSAGE = 'Потрібно змінити пароль перед продовженням роботи.';

const PASSWORD_RESET_MESSAGE_MARKERS = ['змінити пароль', 'change your password'] as const;

export function isPasswordResetRequiredMessage(message: string): boolean {
  const normalized = message.trim().toLowerCase();

  if (normalized === PASSWORD_RESET_REQUIRED_MESSAGE.toLowerCase()) {
    return true;
  }

  return PASSWORD_RESET_MESSAGE_MARKERS.some((marker) => normalized.includes(marker));
}

export function isPasswordResetRequiredError(error: unknown): boolean {
  if (!axios.isAxiosError(error) || error.response?.status !== 403) {
    return false;
  }

  return isPasswordResetRequiredMessage(getApiErrorMessage(error, ''));
}
