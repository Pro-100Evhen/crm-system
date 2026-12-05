import axios from 'axios';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { getApiErrorMessage, getValidationFieldErrors, logError } from '@/errors';

interface HandleSettingsFormErrorOptions<T extends FieldValues> {
  error: unknown;
  fallback: string;
  scope: string;
  fields: readonly Path<T>[];
  setError: UseFormSetError<T>;
  setApiError: (message: string) => void;
  notify: (message: string, type: 'error') => void;
}

export function handleSettingsFormError<T extends FieldValues>({
  error,
  fallback,
  scope,
  fields,
  setError,
  setApiError,
  notify,
}: HandleSettingsFormErrorOptions<T>): void {
  logError(scope, fallback, error);

  const fieldErrors = getValidationFieldErrors(error);
  fields.forEach((field) => {
    const message = fieldErrors[field as string];
    if (message) {
      setError(field, { message });
    }
  });

  const message = getApiErrorMessage(error, fallback);
  setApiError(message);

  if (!axios.isAxiosError(error) || error.response?.status !== 422) {
    notify(message, 'error');
  }
}
